"use server";
import { sessionUser } from "@/lib/auth";
import { trustedStartedAt } from "@/lib/exam-clock";

import { createClient } from "@/lib/supabase/server";
import { managedVersionToPreset, type ManagedTestVersion } from "@/lib/admin-tests";
import { boardPassageWordLimit, limitPassageToWords, repeatPassageRounds, repeatPassageToExactWordCount } from "@/lib/typing-curriculum";
import { getInputSystemPassage, getScoringText, normalizeTypingInput } from "@/lib/typing-language";
import { calculateTypingScore, sanitizeSelectedCategories, scoringProfileWithSelectedCategories, type HalfErrorCategory } from "@/lib/typing-test";
import { calculateConfiguredRssbMarks, calculateSpeedBandMarks } from "@/lib/typing-results";

type AttemptPayload = { testId: string; versionId: string; startedAt: string; typedText: string; elapsedSeconds: number; backspaces: number; selectedCategories?: HalfErrorCategory[]; passageWordCount?: number | null; passageRounds?: number | null; examCategorySlug?: string | null; liveExamSectionId?: string | null };

export async function recordManagedAttempt(payload: AttemptPayload) {
  const supabase = await createClient();
  // Speed fix, reported live: submitting a test on the deployed site took
  // multiple seconds of background processing (doesn't block the results
  // screen -- see configurable-typing-exam.tsx's finalScore fallback --
  // but the corrected/verified score, and any "locked" outcome, waited on
  // it). Measured on the deployed site: one submission's network request
  // took ~6.9s. Root cause: this function made up to five Supabase round
  // trips in strict sequence -- getUser(), then the tests+test_versions
  // pair, then assert_student_access_allowed, then (practice mode only)
  // assert_practice_test_allowed, then the insert -- when the first three
  // don't actually depend on each other's result (RLS reads the request's
  // JWT directly, not the JS-level getUser() return value, so it's safe
  // to run alongside the row lookups) and the two RPC checks are
  // independent boolean gates, not a pipeline. Collapsing both groups into
  // Promise.all cuts the sequential round-trip count from five to three
  // without changing what's checked or in what order failures are
  // reported.
  const [{ data: { user } }, { data: test }, { data: v }] = await Promise.all([
    sessionUser(supabase).then((user) => ({ data: { user } })),
    supabase.from("tests").select("id,slug,current_version_id,status,visibility,is_live,live_starts_at,live_ends_at,results_publish_at,results_delay_minutes").eq("id", payload.testId).maybeSingle(),
    supabase.from("test_versions").select("*").eq("id", payload.versionId).maybeSingle(),
  ]);
  if (!user || !Number.isFinite(payload.elapsedSeconds) || payload.elapsedSeconds < 0 || payload.typedText.length > 100000) return null;
  if (!test || test.status !== "published" || test.visibility !== "public" || test.current_version_id !== v?.id || v.test_id !== test.id) return null;
  // Live Exam Center: an attempt taken inside a live exam section is checked against that section (a published exam
  // whose section uses this very test and is open now on the server clock); it does not use up a free attempt.
  const liveSection = payload.liveExamSectionId ? await openLiveExamTypingSection(supabase, payload.liveExamSectionId, test.id, payload.startedAt) : null;
  if (payload.liveExamSectionId && !liveSection) return { status: "closed" as const };
  // Defense-in-depth backstop for the free-practice-test and free-exam-test
  // caps -- the real gates are PracticeNavigator and /tests/[slug] refusing
  // to even render the workspace once blocked, these only matter against a
  // direct call to this action. A live scheduled exam is unaffected by the
  // exam cap, same as the pre-render gate.
  const [{ error: accessError }, practiceLimitResult, examLimitResult] = await Promise.all([
    supabase.rpc("assert_student_access_allowed", { p_module: v.mode === "stenography" ? "stenography" : "typing" }),
    v.mode === "practice" && !liveSection ? supabase.rpc("assert_practice_test_allowed") : Promise.resolve(null),
    v.mode === "exam" && !test.is_live && !liveSection ? supabase.rpc("assert_exam_test_allowed") : Promise.resolve(null),
  ]);
  if (accessError) return { status: "locked" as const };
  if (v.mode === "practice" && !liveSection && practiceLimitResult?.error) return { status: "locked" as const };
  if (v.mode === "exam" && !test.is_live && !liveSection && examLimitResult?.error) return { status: "locked" as const };
  // An "anytime" live test (results_delay_minutes set) has no fixed
  // start/end window -- it's attemptable whenever a student opens it, so
  // the scheduled-window check below only ever applies to the original
  // "everyone attempts in one shared window" live-test shape.
  // A "One day" live test (delay AND window) is checked against its window too.
  if (test.is_live && (test.results_delay_minutes == null || test.live_starts_at || test.live_ends_at)) {
    const now = Date.now(); const starts = new Date(test.live_starts_at ?? "").getTime(); const ends = new Date(test.live_ends_at ?? "").getTime();
    if (!Number.isFinite(starts) || !Number.isFinite(ends) || now < starts || now > ends) return { status: "closed" as const };
  }
  const version: ManagedTestVersion = { id: v.id, testId: v.test_id, versionNumber: v.version_number, title: v.title, description: v.description ?? "", slug: test.slug, language: v.language, inputSystemId: v.input_system_id, mode: v.mode, durationSeconds: v.duration_seconds, passage: v.passage, requiredWpm: Number(v.required_wpm), requiredAccuracy: Number(v.required_accuracy), backspaceMode: v.backspace_mode, wordMethod: v.word_method, highlightMode: v.highlight_mode, visibility: v.visibility, audioPath: (v.configuration as Record<string, unknown> | null)?.audio_path as string | null ?? null, examCategory: (v.configuration as Record<string, unknown> | null)?.exam_category as string | null ?? null };
  // A shared Rajasthan LDC exercise viewed through a different category's
  // page must be scored against THAT category's own rules, not Rajasthan
  // LDC's -- this is what actually determines Pass/Fail and Qualified/
  // Not-Qualified, so the client's claimed examCategorySlug has to reach
  // this authoritative recomputation too, not just the initial display.
  // Safe against tampering: managedVersionToPreset() only ever honors it
  // when version.examCategory (read from the trusted DB row above, not
  // from payload) is actually "rajasthan-ldc" -- a payload claiming
  // otherwise for a non-Rajasthan-LDC test is silently ignored.
  const preset = managedVersionToPreset(version, payload.examCategorySlug ?? undefined);
  const inputSystem = preset.inputSystems[0];
  const normalized = normalizeTypingInput(payload.typedText, inputSystem);
  // The client already folds the student's dictation-phase category
  // selection into its own scoring profile before computing a score to
  // display -- but this server-side recomputation is what actually gets
  // saved and is what overrides the client's number for managed tests
  // (see the recordManagedAttempt call site), so it has to fold in the
  // exact same selection or the student's choice would have no real
  // effect. Only ever applied for versions that actually have dictation
  // audio configured -- a stray/absent selectedCategories field never
  // affects a plain (non-audio) managed test's scoring.
  const scoringProfile = version.audioPath
    ? scoringProfileWithSelectedCategories(preset.scoringProfile, sanitizeSelectedCategories(payload.selectedCategories))
    : preset.scoringProfile;
  // getScoringText matches exactly what the client already used to compute
  // its own (displayed, then overridden) score -- same reasoning as
  // configurable-typing-exam.tsx's finalScore: for Kruti Dev, compare
  // through krutiDevToUnicode() rather than raw legacy bytes, since Kruti
  // Dev has genuine typist shortcuts (one key standing in for two or more
  // ordinary keystrokes) that only a full decode reliably resolves as
  // equal on both sides.
  // Word-count customization is only ever legitimate for a plain
  // (non-live) Practice test, outside Stenography -- independently
  // re-derived here from the trusted server-side version/test rows, not
  // the client's own claim, exactly matching managedTestSettingsLocks'
  // unlocked case. This is what stops a tampered payload.passageWordCount
  // from silently shrinking/repeating an Exam/Learn/live/Stenography
  // test's real passage before scoring it.
  // 21 Nov 2026: Exam tests too (e.g. RRB NTPC's 300-word passage) -- the student sets the passage's word count;
  // live tests and Learn / Stenography stay fixed.
  const wordCountCustomizable = (version.mode === "practice" || version.mode === "exam") && !test.is_live && preset.category !== "stenography";
  const resolvedPassage = getInputSystemPassage(inputSystem, version.passage);
  const requestedWordCount = payload.passageWordCount;
  // A board with a fixed passage length (RSMSSB LDC 400 Hindi / 500 English words): only that many words are marked,
  // whatever the stored passage's length or the student's word-count choice, and the passage never starts again.
  const boardWordLimit = boardPassageWordLimit(preset);
  const limitedPassage = boardWordLimit ? limitPassageToWords(resolvedPassage, boardWordLimit)
    : wordCountCustomizable && typeof requestedWordCount === "number" && Number.isInteger(requestedWordCount) && requestedWordCount >= 150 && requestedWordCount <= 700
    ? repeatPassageToExactWordCount(resolvedPassage, requestedWordCount)
    : resolvedPassage;
  // Finished the passage before time: it starts again from the beginning (RRB NTPC's real rule), so the typed text
  // is checked against the passage repeated that many times. Not for live tests, Stenography or a fixed-length board.
  const passageRounds = !boardWordLimit && !test.is_live && preset.category !== "stenography" && typeof payload.passageRounds === "number" && Number.isInteger(payload.passageRounds) ? Math.min(Math.max(payload.passageRounds, 1), 20) : 1;
  const effectivePassage = repeatPassageRounds(limitedPassage, passageRounds);
  // preset.durationSeconds/preset.wordMethod (not raw version.*) so a
  // shared Rajasthan LDC exercise is capped/word-counted per the viewing
  // category's own rules -- preset already reflects that override (or
  // falls back to version's own values when there's no override to apply).
  const score = calculateTypingScore({ typedText: getScoringText(normalized.comparisonText, inputSystem), passage: getScoringText(effectivePassage, inputSystem), elapsedSeconds: Math.min(payload.elapsedSeconds, preset.durationSeconds), wordMethod: preset.wordMethod, scoringProfile, includeUntypedWords: true });
  // typedText/examCategorySlug/passageWordCount: previously this only ever
  // stored the AGGREGATE score, never what the student actually typed --
  // there was no way for an admin (or the student, after leaving the
  // client-side results screen) to ever see the real passage-vs-typed
  // comparison again, only the numbers. Storing these lets an admin
  // detail view rebuild the exact same preset/passage/AdvancedTypingResults
  // breakdown a student saw right after submitting, on demand later.
  // RSMSSB has no negative marking, so its real Net WPM (correctWords/time)
  // and real qualification (correctWords x marksPerCorrectWord >=
  // minimumPassingMarks) are neither the generic penalty-based netWpm above
  // nor a plain WPM-vs-requiredWpm check -- requiredWpm/requiredAccuracy on
  // this test's own version row is the pace for FULL marks (e.g. Hindi's 40
  // WPM), not the pace to merely pass (~14.4 WPM), the same distinction
  // fixed on the student's own results screen (see
  // requiredWpmForMarksMethod's doc comment). Every admin dashboard that
  // reads this stored row (the per-test leaderboard, a student's Track
  // page, the student's own Results page) was comparing netWpm against
  // required_wpm and silently mis-judging Pass/Fail for Rajasthan LDC/DEO.
  // Storing these three fields alongside the generic ones -- never
  // replacing them, so every other exam and every already-recorded attempt
  // (frozen at submission, per this project's convention) is unaffected --
  // lets each of those dashboards prefer the real figures when present.
  const marksResult = preset.marksMethod ? calculateConfiguredRssbMarks(score, preset.marksMethod) : null;
  // Delhi Police HCM's banded scheme stores the same three fields: its "actual
  // speed" is the generic netWpm, its qualification the qualifying-speed check.
  const speedMarksResult = !marksResult && preset.speedMarksMethod ? calculateSpeedBandMarks(score, preset.speedMarksMethod) : null;
  const marksNetWpm = marksResult ? Math.round(score.correctWords / Math.max(score.elapsedSeconds / 60, 1 / 60)) : speedMarksResult ? speedMarksResult.actualWpm : null;
  // Real reported bug: an attempt's list-view "Errors" tile (this file's
  // fullErrors/halfErrors, read verbatim by /student/results and the admin
  // per-test results table) is frozen forever, per this project's own
  // convention -- but the attempt-review pages (admin and student) used to
  // reconstruct their own `score` by re-running calculateTypingScore()
  // against the frozen snapshot passage/typedText with WHATEVER scoring
  // logic is live *at view time*. Those two numbers only ever agreed by
  // coincidence: any later change to analyzeTyping/managedVersionToPreset
  // (which this project has repeatedly made -- new half-error categories,
  // RSSB marks-method fixes, category-flag changes) silently made every
  // already-submitted attempt's detailed breakdown disagree with its own
  // list-page total, exactly the "half error and full calculation is not
  // correct in total" report. Storing the complete, already-computed score
  // (plus the exact resolved passage/typed text it was computed against)
  // lets both review pages use this frozen object directly instead of ever
  // recomputing it -- the list tiles and the detailed breakdown can no
  // longer drift apart, for English or Hindi, typing or stenography.
  const result = { grossWpm: score.grossWpm, netWpm: score.netWpm, accuracy: score.accuracy, elapsedSeconds: score.elapsedSeconds, fullErrors: score.analysis.fullErrors, halfErrors: score.analysis.halfErrors, combinedPenalty: score.analysis.totalPenalty, typedCharacters: score.totalCharacters, backspaces: Math.max(0, Math.floor(payload.backspaces)), typedText: payload.typedText, examCategorySlug: payload.examCategorySlug ?? null, passageWordCount: wordCountCustomizable ? (payload.passageWordCount ?? null) : null, passageRounds, selectedCategories: version.audioPath ? sanitizeSelectedCategories(payload.selectedCategories) : null, marksNetWpm, marksQualified: marksResult ? marksResult.qualified : speedMarksResult ? speedMarksResult.qualified : null, marksObtained: marksResult ? marksResult.marksObtained : speedMarksResult ? speedMarksResult.marksObtained : null, score, resolvedPassage: effectivePassage, comparisonText: normalized.comparisonText };
  // A live exam part keeps the student's own start time when it falls inside the part (a Final Submit resend comes
  // after the part, where "now minus the time taken" would no longer be inside it).
  const startedAtIso = liveSection?.startedInPart ? new Date(payload.startedAt).toISOString() : trustedStartedAt(payload.startedAt, payload.elapsedSeconds);
  const row = { test_id: test.id, test_version_id: v.id, student_id: user.id, started_at: startedAtIso, snapshot: v, result, is_live_attempt: Boolean(test.is_live) };
  if (liveSection) {
    // The attempt is saved, then linked to its exam section, which reads its marks (RSMSSB: correct words, max 25).
    const { data: saved, error: saveError } = await supabase.from("test_attempts").insert(row).select("id").single();
    if (saveError || !saved) return null;
    const { error: linkError } = await supabase.rpc("record_live_exam_section", { p_section_id: liveSection.id, p_attempt_id: saved.id });
    if (linkError && !/already submitted/i.test(linkError.message)) return null;
    return { status: "scored" as const, score };
  }
  const { error } = await supabase.from("test_attempts").insert(row);
  // Anytime mode's per-student unlock time is submitted_at + delay, not a
  // shared resultsPublishAt -- and the DB row can't be re-read to fetch its
  // real submitted_at right after insert (the same RLS policy that hides an
  // unlocked live result from anyone else also hides it from the very
  // request that just created it, until the delay elapses). A coarse
  // (whole-minute) delay makes the tiny gap between "now, in this request"
  // and the DB's own `default now()` stamp irrelevant, so this just uses
  // the current time directly instead.
  if (error) return error.code === "23505" && test.is_live ? { status: "already-submitted" as const, resultsPublishAt: test.results_publish_at, resultsDelayMinutes: test.results_delay_minutes } : null;
  return test.is_live ? { status: "submitted" as const, resultsPublishAt: test.results_publish_at, resultsDelayMinutes: test.results_delay_minutes, submittedAt: test.results_delay_minutes != null ? new Date().toISOString() : null } : { status: "scored" as const, score };
}

// A live exam section a typing attempt may be saved with: the section uses this test, its exam is published, and the
// section is open now (until two minutes after it ends, for the submit to arrive). Returns the section id, or null.
async function openLiveExamTypingSection(supabase: Awaited<ReturnType<typeof createClient>>, sectionId: string, testId: string, startedAt: string) {
  const { data: section } = await supabase.from("live_exam_sections").select("id,exam_id,kind,test_id").eq("id", sectionId).maybeSingle();
  if (!section || section.kind !== "typing" || section.test_id !== testId) return null;
  const { data: timeline } = await supabase.rpc("live_exam_timeline_for_student", { p_exam_id: section.exam_id });
  const rows = (timeline ?? []) as { section_id: string; starts_at: string; ends_at: string }[];
  const slot = rows.find((row) => row.section_id === sectionId);
  if (!slot) return null;
  const now = Date.now(), starts = Date.parse(slot.starts_at), ends = Date.parse(slot.ends_at), started = Date.parse(startedAt);
  const startedInPart = Number.isFinite(started) && started >= starts - 60000 && started <= ends;
  // During the part (and 2 minutes after it), or — Final Submit — an answer started during the part, until 15 minutes
  // after the exam's last part (record_live_exam_section checks the same).
  const examEnd = Math.max(...rows.map((row) => Date.parse(row.ends_at)));
  const open = now >= starts && (now <= ends + 120000 || (startedInPart && now <= examEnd + 15 * 60000));
  return open ? { id: section.id as string, startedInPart } : null;
}

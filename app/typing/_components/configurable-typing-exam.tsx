"use client";

import { ExamGuard, type ExamQuestion } from "./exam-guard";
import { printBrandedTestPage } from "@/lib/branded-print";
import { useEffect, useMemo, useRef, useState } from "react";
import { recordManagedAttempt } from "@/app/tests/actions";
import { recordPracticeAttempt, type PracticeAttemptPayload } from "@/app/typing/practice-attempt-actions";
import { calculateConfiguredRssbMarks } from "@/lib/typing-results";
import { clearLiveExamDraft, clearPendingAttempt, isStaleServerActionError, readPendingAttempt, saveLiveExamDraft, savePendingAttempt } from "@/lib/pending-attempts";
import { calculateTypingScore, DEFAULT_TYPING_SETTINGS, isAllowedTypingEdit, scoringProfileWithSelectedCategories, ALL_HALF_ERROR_CATEGORIES, PRACTICE_DURATION_MINUTES, type BackspaceMode, type HalfErrorCategory, type TypingSettings } from "@/lib/typing-test";
import { NameWatermark } from "./name-watermark";
import { boardPassageWordLimit, countTypedWords, limitPassageToWords, repeatPassageRounds, repeatPassageToExactWordCount, type ExamPreset } from "@/lib/typing-curriculum";
import { wordLengthStatsFromText } from "@/lib/word-length-stats";
import { WordLengthTag } from "./word-length-tag";
import { getInputSystemPassage, getScoringText, normalizeTypingInput, segmentGraphemes, type InputSystem } from "@/lib/typing-language";
import { TypingBrandHeader } from "./typing-brand";
import { AdvancedTypingResults } from "./advanced-typing-results";
import { DictationGate } from "./dictation-gate";
import { COURIER_FONT_STACK, changeTypingFontSize, defaultTypingFontPreferences, typingFontFamily, MAX_TYPING_FONT_SIZE, MIN_TYPING_FONT_SIZE, type TypingFontPreferences } from "@/lib/typing-font-preferences";
import { UniversalTypingSettings } from "./universal-typing-settings";
import { playKeyboardClickSound } from "@/lib/keyboard-click-sound";
import { useTypingPlatformSettings } from "./typing-platform-provider";
import { fontContextFor, managedTestSettingsLocks, resolveAttemptSettings, type AttemptVariant } from "@/lib/typing-platform-settings";
import { EXAM_CATEGORIES } from "@/lib/exam-categories";
import { BackButton } from "../../_components/back-button";
import { ExamClock } from "@/lib/exam-clock";
import { liveSecondsLeft } from "@/lib/live-exam";

// Used by the Live Exam Center: the section to save the attempt with, when the section ends on the server clock
// (serverOffset = server time − this PC's time), and what to do once the attempt is saved.
// lastPart: no part follows, so the "submitted" screen must not tell the student to wait for one.
export type LiveExamTyping = { sectionId: string; endsAt: number; serverOffset: number; onSaved: (result: unknown) => void; lastPart?: boolean };

// Formal serif face used only for the exam-mode ("Simulation") pre-start
// screen -- an "admit card" look, distinct from the plain sans-serif UI used
// everywhere else in the app (practice/learn keep the original ExamStart
// layout entirely, see the mode === "exam" branch below).
// A local serif stack, not next/font/google (see app/layout.tsx: a Google Fonts download failing during the build took the site down).
const EXAM_SERIF_STYLE = { "--font-exam-serif": '"Noto Serif", Georgia, "Times New Roman", serif' } as Record<string, string>;

function InputSystemOptions({ systems, value, onChange }: { systems: InputSystem[]; value: string; onChange: (id: string) => void }) { return <fieldset className="mt-6"><legend className="mb-2 text-sm font-black text-slate-900">Language and input system</legend><div className="grid gap-2 sm:grid-cols-2">{systems.map((system) => <button key={system.id} type="button" aria-pressed={value === system.id} onClick={() => onChange(system.id)} className={`rounded-xl border p-3 text-left text-sm font-bold ${value === system.id ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-slate-50 text-slate-800"}`}><span aria-hidden>{value === system.id ? "●" : "○"}</span> {system.label}<small className="mt-1 block font-normal opacity-80">{system.keyboardLayout}</small></button>)}</div></fieldset>; }

type ExamMode = "practice" | "exam";
export type PracticeNavigation={currentIndex:number;total:number;items:{title:string;href:string;label:string}[];previousHref:string|null;nextHref:string|null};
const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
const backspaceLabel = (mode: BackspaceMode) => mode === "full" ? "Full backspace" : mode === "word" ? "One-word backspace" : "Backspace disabled";
// Devanagari has no case, so capitalization is never a meaningful category
// for Hindi -- matches managedVersionToPreset()'s existing
// capitalizationErrors: language === "English" default exactly.
// The dictation gate's initial checklist selection: the admin's configured
// defaults when this test has been set up for it (preset.dictationCategories),
// falling back to "everything on" (this app's original behavior, before
// admin-configurability existed) for any test that hasn't. Either way,
// capitalization/halant are still excluded for the language they don't
// apply to -- an admin-configured default can only narrow the language-
// appropriate set further, never reintroduce a category that makes no
// sense for this test's language.
const defaultCategoriesFor = (preset: ExamPreset): HalfErrorCategory[] => {
  const languageAppropriate = ALL_HALF_ERROR_CATEGORIES.filter((category) => preset.language === "English" ? category !== "halant" : category !== "capitalization");
  if (!preset.dictationCategories) return languageAppropriate;
  return languageAppropriate.filter((category) => preset.dictationCategories!.defaults.includes(category));
};
// Tailwind class discovery for the result legend: bg-green-500 bg-red-500 bg-orange-500 bg-blue-500 bg-purple-500

export function ConfigurableTypingExam({ preset, mode, customPreset = false, matterPreset = false, directWorkspace = false, managedTest, practiceNavigation, backHref, adminPreview = false, liveExam }: { liveExam?: LiveExamTyping; preset: ExamPreset; mode: ExamMode; customPreset?: boolean; matterPreset?: boolean; directWorkspace?: boolean; managedTest?: {testId:string;versionId:string;mode:"learn"|"practice"|"exam"|"stenography";isLive?:boolean;resultsPublishAt?:string|null;resultsDelayMinutes?:number|null}; practiceNavigation?:PracticeNavigation; backHref?: string; adminPreview?: boolean }) {
  const { preferences, loaded, updatePreferences } = useTypingPlatformSettings();
  const officialSettings = useMemo<TypingSettings>(() => ({ ...DEFAULT_TYPING_SETTINGS, backspaceMode: preset.backspaceMode, wordMethod: preset.wordMethod }), [preset.backspaceMode, preset.wordMethod]);
  const [started, setStarted] = useState(directWorkspace || Boolean(liveExam));
  const [finished, setFinished] = useState(false);
  const [typedText, setTypedText] = useState("");
  const [timeLeft, setTimeLeft] = useState(() => (liveExam ? liveSecondsLeft(liveExam.endsAt, liveExam.serverOffset, preset.durationSeconds) : preset.durationSeconds));
  const [endTimestamp, setEndTimestamp] = useState<number | null>(null);
  const [timerStarted, setTimerStarted] = useState(false);
  const [backspaces, setBackspaces] = useState(0);
  // Real requested feature: a student sometimes has a genuine reason to
  // deviate from an official/managed test's locked rules (e.g. practicing
  // a passage without the real exam's harsh "no correction at all"
  // restriction) -- rather than guessing whether every category's rule is
  // exactly right, give them one explicit, visible unlock that covers
  // every official-rule control at once (Highlight, Backspace, and Word
  // calculation), choosing to use it "when necessary", defaulting to
  // locked (today's exact behavior) and only ever available before typing
  // starts. Word calculation's on-screen number can briefly desync from
  // what a managed test's server-side rescore ultimately saves
  // (recordManagedAttempt in app/tests/actions.ts always rescores using
  // the test's own real wordMethod regardless of what the client's
  // settings panel shows) -- the warning shown alongside the toggle covers
  // that, same as it already did for Backspace.
  // A live test follows its official rules for every student: "Unlock official rules for this attempt"
  // (duration, highlight, backspace, word calculation) does nothing there and is not offered.
  const isLiveTest = Boolean(managedTest?.isLive) || Boolean(liveExam);
  const [requestedUnlock, setManualUnlock] = useState(false);
  const manualUnlock = requestedUnlock && !isLiveTest;
  // Stenography dictation phase (only ever reachable when preset.audioUrl is
  // set -- every other test takes the exact same path as before this
  // feature existed). dictationReady flips true the moment Start Typing is
  // clicked, which is also what starts the timer (see beginTiming below) --
  // a fixed transcription-time window, like the real exam, not tied to the
  // student's first keystroke the way plain typing tests are.
  const [dictationReady, setDictationReady] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<HalfErrorCategory[]>(() => defaultCategoriesFor(preset));
  const startedAt = useRef<string | null>(null); const recordedAttempt = useRef(false);
  // The countdown (lib/exam-clock.ts): a wrong or jumping PC clock can no longer end the test early.
  const clock = useRef<ExamClock | null>(null); const confirmingEnd = useRef(false);
  const clockRemaining = (fallback: number) => (clock.current ? clock.current.remainingSeconds() : fallback);
  const startClock = (seconds: number) => { clock.current?.stop(); clock.current = new ExamClock(seconds * 1000); setEndTimestamp(Date.now() + seconds * 1000); };
  const stopClock = () => { clock.current?.stop(); clock.current = null; };
  useEffect(() => () => stopClock(), []);
  useEffect(() => { if (finished) stopClock(); }, [finished]);
  const directSettingsInitialized = useRef(false);
  const [verifiedScore, setVerifiedScore] = useState<ReturnType<typeof calculateTypingScore> | null>(null);
  const [liveSubmission, setLiveSubmission] = useState<"idle"|"saving"|"submitted"|"already-submitted"|"closed"|"failed">("idle");
  const [liveSubmittedAt, setLiveSubmittedAt] = useState<string | null>(null);
  const [settings, setSettings] = useState<TypingSettings>(() => (liveExam && preset.highlightMode ? { ...officialSettings, highlightMode: preset.highlightMode as TypingSettings["highlightMode"] } : officialSettings));
  const [autoScroll, setAutoScroll] = useState(() => (liveExam && preset.autoScroll !== undefined ? preset.autoScroll : true));
  const [showScrollbar, setShowScrollbar] = useState(preferences.showScrollbar);
  const [paused, setPaused] = useState(false);
  // On-page questions and warnings (see exam-guard.tsx): never the browser's own OK/Cancel box.
  const [examQuestion, setExamQuestion] = useState<ExamQuestion | null>(null);
  const [examNotice, setExamNotice] = useState<string | null>(null);
  // No longer switchable by the student -- the "Official Preset / Custom
  // Simulation" toggle was removed from ExamStart, so this stays fixed at
  // its initial value for the lifetime of an attempt: "official" locks
  // exam-mode rules to the researched pattern (always, now), "custom"
  // keeps practice mode's existing settings-follow-student-preferences
  // behavior, both unchanged from before.
  const [attemptVariant] = useState<AttemptVariant>(mode === "practice" || customPreset ? "custom" : "official");
  const managedSettingsLockMap = managedTestSettingsLocks(managedTest?.mode, managedTest?.isLive);
  const managedRulesLocked = Object.keys(managedSettingsLockMap).length > 0;
  const resolvedAttemptVariant: AttemptVariant = managedTest ? (managedRulesLocked ? "official" : "custom") : customPreset ? "official" : attemptVariant;
  // A practice-mode managed test (managedRulesLocked is false only for that
  // case -- see managedTestSettingsLocks) never forces the admin's duration
  // on the student, same as it already never forces backspace/highlight/word
  // method for that mode. Every other managed test (exam/learn/stenography,
  // or any live test) is unchanged: Boolean(managedTest) alone used to force
  // it for ALL managed tests including practice, which is the bug this fixes
  // -- the duration field already rendered "unlocked" for practice tests,
  // but the timer ran on the admin's fixed value regardless.
  // Real reported request: "Unlock official rules for this attempt"
  // already frees Highlight/Backspace/Word calculation (see
  // highlightLocked/backspaceLocked/wordMethodLocked below) but left
  // Duration forced to the preset's fixed value regardless -- the
  // admin wants unlock to mean ALL official rules, duration included.
  // manualUnlock only ever matters once it's actually possible to
  // toggle it (started && !timerStarted -- see onManualUnlockChange
  // below), so this can't let a running attempt's timer change.
  // A live exam section runs to its own end time on the exam server's clock (a late joiner gets only the time left).
  const [liveExamSeconds] = useState(() => (liveExam ? liveSecondsLeft(liveExam.endsAt, liveExam.serverOffset, preset.durationSeconds) : null));
  const activeDurationSeconds = liveExamSeconds ?? ((attemptVariant === "official" || matterPreset || (Boolean(managedTest) && managedRulesLocked)) && !manualUnlock ? preset.durationSeconds : preferences.durationMinutes * 60);
  const [inputSystemId, setInputSystemId] = useState(preset.inputSystems[0].id);
  const [fontCheck, setFontCheck] = useState<{ id: string; available: boolean } | null>(null);
  const inputSystem = preset.inputSystems.find((system) => system.id === inputSystemId) ?? preset.inputSystems[0];
  const fontContext = fontContextFor(inputSystem.inputEncoding, inputSystem.script);
  const fontPreferences = preferences.fonts[fontContext];
  const fontAvailable = inputSystem.requiredFontAsset
    ? fontCheck?.id === inputSystem.id ? fontCheck.available : null
    : true;
  const passage = useMemo(() => getInputSystemPassage(inputSystem, preset.passage), [inputSystem, preset.passage]);
  const normalizedInput = useMemo(() => normalizeTypingInput(typedText, inputSystem), [inputSystem, typedText]);
  // Student-adjustable passage length (150-700 words), offered in every
  // typing section except Stenography (preset.category === "stenography")
  // -- a dictation passage is paired to a fixed audio recording and must
  // never be resampled. wordCountEditable mirrors the same rulesLocked
  // passed to ExamWorkspace below (whether this test allows customizing it
  // at all); effectivePassage is deliberately NOT re-gated on timerStarted
  // -- once typing begins it must stay exactly what the student has been
  // typing against, not silently revert to the natural passage the instant
  // the (separate, UI-only) passageWordCountLocked flag flips true.
  const rulesLocked = attemptVariant === "official" || managedRulesLocked || (customPreset && !managedTest);
  // Real reported bug: AIIMS CRE LDC (and 23 of the other 24 exam
  // categories) never actually researched/confirmed what highlighting the
  // real exam uses -- examCategoryTypingRules() silently defaulted
  // highlightMode to "character" for any category that didn't specify one,
  // and that manufactured default then got locked exactly like a genuine
  // researched rule, with no way to tell the two apart downstream. When a
  // category's highlight rule was never actually confirmed, the student is
  // free to set it themselves instead of being stuck with an invented
  // default. Re-derives from EXAM_CATEGORIES directly (not
  // preset.highlightMode, which may still hold an old manufactured
  // "character" from before this fix, for an admin-uploaded exercise saved
  // under the old logic).
  const categoryHighlightConfirmed = preset.examCategorySlug
    ? Boolean(EXAM_CATEGORIES.find((category) => category.slug === preset.examCategorySlug)?.highlightMode)
    : Boolean(preset.highlightMode);
  // Real requested feature: a student sometimes has a genuine reason to
  // deviate from an official/managed test's locked rules (e.g. practicing
  // without the real exam's harsh "no correction at all" restriction) --
  // rather than the platform guessing whether every category's locked rule
  // is exactly right for them, one explicit unlock toggle lets them
  // override every official-rule control themselves "when necessary"
  // (Highlight, Backspace, and Word calculation alike), defaulting to
  // locked, only available before typing starts. Word calculation's
  // on-screen number can briefly desync from what a managed test's
  // server-side rescore ultimately saves (recordManagedAttempt always
  // rescores with the test's real wordMethod regardless of this local
  // override) -- the same tradeoff already accepted for Backspace, which is
  // why the warning shown alongside the toggle tells the student to lock
  // back up before relying on the on-screen result.
  const highlightLocked = rulesLocked && (categoryHighlightConfirmed || isLiveTest) && !manualUnlock;
  const backspaceLocked = rulesLocked && !manualUnlock;
  const wordMethodLocked = rulesLocked && !manualUnlock;
  // The exam's own Auto Scroll rule, when it has one, is locked with the other rules.
  const scrollLocked = rulesLocked && preset.autoScroll !== undefined && !manualUnlock;
  const lockedScroll = (value: boolean) => (scrollLocked ? Boolean(preset.autoScroll) : value);
  const showPassageWordCount = preset.category !== "stenography";
  // 21 Nov 2026 (owner's request): the student sets the passage's word count in Exam tests too -- e.g. RRB NTPC
  // gives a 300-word passage. Live tests and Learn tests keep the admin's passage.
  // A board with a fixed passage length (RSMSSB LDC: 400 Hindi / 500 English words, DEO 1250) marks only that many
  // words: the passage is exactly that long, the word count cannot be changed, and typing stops after the last word.
  const boardWordLimit = showPassageWordCount ? boardPassageWordLimit(preset) : undefined;
  const wordCountEditable = !boardWordLimit && showPassageWordCount && !isLiveTest && managedTest?.mode !== "learn" && (!rulesLocked || mode === "exam" || managedTest?.mode === "exam" || managedTest?.mode === "practice");
  const passageWordCountLocked = !wordCountEditable || timerStarted;
  const naturalWordCount = useMemo(() => passage.trim().split(/\s+/u).length, [passage]);
  // 23 Nov 2026 (owner's request): a board with its own passage length (RRB NTPC: 300 words) opens every test at that
  // length, whatever was saved for other tests; the student can still change it for this test. Reset goes back to it.
  const categoryDefaultWords = preset.examCategorySlug ? EXAM_CATEGORIES.find((category) => category.slug === preset.examCategorySlug)?.defaultPassageWords : undefined;
  const [sessionWordCount, setSessionWordCount] = useState<number | null | undefined>(undefined);
  const chosenWordCount = categoryDefaultWords ? (sessionWordCount === undefined ? categoryDefaultWords : sessionWordCount) : preferences.passageWordCount;
  const limitedPassage = useMemo(() => boardWordLimit ? limitPassageToWords(passage, boardWordLimit) : wordCountEditable && chosenWordCount ? repeatPassageToExactWordCount(passage, chosenWordCount) : passage, [boardWordLimit, wordCountEditable, chosenWordCount, passage]);
  // Finished the whole passage before time: it starts again from the beginning and the student keeps typing (RRB
  // NTPC's real rule) -- the passage is shown and checked repeated that many times. Not for live tests or Stenography.
  const [passageRounds, setPassageRounds] = useState(1);
  const repeatWhenFinished = !boardWordLimit && showPassageWordCount && !isLiveTest;
  const effectivePassage = useMemo(() => repeatPassageRounds(limitedPassage, passageRounds), [limitedPassage, passageRounds]);
  const limitNoticeShown = useRef(false);
  const setTypedAndRepeat = (value: string) => {
    // Fixed-length board: no word after the passage's last word is taken (spaces and corrections still are).
    if (boardWordLimit && countTypedWords(value) > boardWordLimit) {
      if (!limitNoticeShown.current) { limitNoticeShown.current = true; setExamNotice(`This exam has ${boardWordLimit} words. You have typed all ${boardWordLimit} words; only these are marked. You can still correct them, or submit.`); }
      return;
    }
    setTypedText(value);
    if (repeatWhenFinished && passageRounds < 20 && value.length >= effectivePassage.length) {
      setPassageRounds((rounds) => rounds + 1);
      setExamNotice("Passage finished before time. It starts again from the beginning: press Space and keep typing until the time ends.");
    }
  };
  const changePassageWordCount = (value: number | null) => {
    if (categoryDefaultWords) setSessionWordCount(value === null ? undefined : value);
    else updatePreferences({ passageWordCount: value });
  };

  useEffect(() => {
    if (!inputSystem.requiredFontAsset) return;
    let active = true;
    fetch(inputSystem.requiredFontAsset, { method: "HEAD", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return false;
        await document.fonts.load(`16px ${inputSystem.fontStack}`);
        return document.fonts.check(`16px ${inputSystem.fontStack}`);
      })
      .then((available) => { if (active) setFontCheck({ id: inputSystem.id, available }); })
      .catch(() => { if (active) setFontCheck({ id: inputSystem.id, available: false }); });
    return () => { active = false; };
  }, [inputSystem]);
  useEffect(() => { if (!loaded || started || !preferences.inputSystemId || !preset.inputSystems.some((system) => system.id === preferences.inputSystemId)) return; const timer = window.setTimeout(() => setInputSystemId(preferences.inputSystemId), 0); return () => window.clearTimeout(timer); }, [loaded, preferences.inputSystemId, preset.inputSystems, started]);
  useEffect(() => {
    if (!directWorkspace || !loaded || directSettingsInitialized.current) return;
    directSettingsInitialized.current = true;
    const resolved = resolveAttemptSettings(preferences, officialSettings, resolvedAttemptVariant);
    if (highlightLocked) resolved.highlightMode = preset.highlightMode as TypingSettings["highlightMode"];
    if (manualUnlock) resolved.backspaceMode = preferences.backspaceMode;
    if (manualUnlock) resolved.wordMethod = preferences.wordMethod;
    // timeLeft's own useState always initializes to preset.durationSeconds
    // (activeDurationSeconds isn't computed yet at that point in the
    // component), which is correct for a locked test but wrong for an
    // unlocked practice one -- directWorkspace (the practice-hub entry
    // point every student actually uses) skips start() entirely, so
    // nothing else ever corrects it. activeDurationSeconds is already the
    // right value either way, so just adopt it here, once.
    const timer = window.setTimeout(() => { setSettings(resolved); setAutoScroll(lockedScroll(resolved.autoScroll)); setShowScrollbar(preferences.showScrollbar); setTimeLeft(activeDurationSeconds); }, 0);
    return () => window.clearTimeout(timer);
  }, [activeDurationSeconds, directWorkspace, highlightLocked, loaded, manualUnlock, officialSettings, preferences, preset.highlightMode, resolvedAttemptVariant]); // eslint-disable-line react-hooks/exhaustive-deps -- lockedScroll reads the same rules

  useEffect(() => {
    if (!started || finished || paused || !endTimestamp) return;
    // At 0 the end is confirmed with the server first; if it says time is left, keep counting.
    const sync = () => { const next = clockRemaining(0); setTimeLeft(next); if (next || confirmingEnd.current) return; const running = clock.current; if (!running) { setFinished(true); return; } confirmingEnd.current = true; void running.confirmEnded().then(done => { confirmingEnd.current = false; if (done && clock.current === running) setFinished(true); }); };
    const initial = window.setTimeout(sync, 0);
    const interval = window.setInterval(sync, 500);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); window.removeEventListener("focus", sync); document.removeEventListener("visibilitychange", sync); };
  }, [endTimestamp, finished, paused, started]);
  useEffect(() => { if (!timerStarted || finished) return; const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; }; window.addEventListener("beforeunload", warn); return () => window.removeEventListener("beforeunload", warn); }, [finished, timerStarted]);
  useEffect(() => { sessionStorage.setItem("practice-attempt-active", String(timerStarted && !finished)); return () => sessionStorage.setItem("practice-attempt-active", "false"); }, [finished, timerStarted]);

  const start = () => { if (inputSystem.requiredFontAsset && fontAvailable !== true) return; const resolved = resolveAttemptSettings(preferences, officialSettings, resolvedAttemptVariant); if (highlightLocked) resolved.highlightMode = preset.highlightMode as TypingSettings["highlightMode"]; if (manualUnlock) resolved.backspaceMode = preferences.backspaceMode; if (manualUnlock) resolved.wordMethod = preferences.wordMethod; setSettings(resolved); setAutoScroll(lockedScroll(resolved.autoScroll)); setPaused(false); setTypedText(""); setPassageRounds(1); setBackspaces(0); setTimeLeft(activeDurationSeconds); stopClock(); setEndTimestamp(null); setTimerStarted(false); setFinished(false); setVerifiedScore(null); setLiveSubmission("idle"); setSaveState("idle"); recordedAttempt.current=false; startedAt.current=null; setDictationReady(false); setSelectedCategories(defaultCategoriesFor(preset)); setStarted(true); };
  const beginTiming = () => { if (timerStarted) return; setTimerStarted(true); startClock(activeDurationSeconds); startedAt.current = new Date().toISOString(); };
  // In a live exam the clock starts with the section, not with the first key.
  useEffect(() => { if (!liveExam) return; const timer = window.setTimeout(beginTiming, 0); return () => window.clearTimeout(timer); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, when the section opens
  // Duration is only actually changeable through this same set of
  // conditions that stop activeDurationSeconds from being forced (now
  // including manualUnlock, so "Unlock official rules for this attempt"
  // covers duration too, not just Highlight/Backspace/Word calculation)
  // -- plus once the timer has genuinely started, since changing it
  // mid-attempt would desync the running countdown; that part is never
  // overridable by manualUnlock. This is what lets a practice student
  // (who reaches the workspace directly via directWorkspace and never
  // sees ExamStart's own duration picker) still change it, from the
  // in-workspace Settings popup, before they start typing.
  const durationLocked = ((attemptVariant === "official" || matterPreset || (Boolean(managedTest) && managedRulesLocked)) && !manualUnlock) || timerStarted;
  const changeDuration = (minutes: number) => { updatePreferences({ durationMinutes: minutes }); if (!timerStarted) setTimeLeft(minutes * 60); };
  // The student can submit at any point, at whatever length -- the only
  // thing blocked outright is a genuinely empty attempt, which would score
  // as a meaningless 0/0 result and likely just be a misclick.
  const submit = () => { if (!typedText.trim()) { setExamNotice("Please write at least one word before submitting."); return; } setExamQuestion({ message: "Submit this test now? You cannot continue typing after submission.", confirmLabel: "Yes, submit", onConfirm: () => { setTimeLeft(clockRemaining(timeLeft)); setFinished(true); } }); };
  // Real exams have no pause, and pausing gave that student extra time over everyone who started
  // the same live/exam test together. Pause stays for practice only.
  const pauseAllowed = mode === "practice";
  const togglePause = () => { if (!timerStarted || !pauseAllowed) return; if (paused) { startClock(timeLeft); setPaused(false); } else { setTimeLeft(clockRemaining(timeLeft)); stopClock(); setEndTimestamp(null); setPaused(true); } };
  const navigatePracticeTest=(href:string)=>{if(timerStarted&&!finished){setExamQuestion({message:"Changing tests will discard the active attempt. Continue?",confirmLabel:"Change test",onConfirm:()=>{window.location.href=href;}});return;}window.location.href=href;};
  useEffect(() => { const shortcut=(event:KeyboardEvent)=>{if(event.altKey&&event.key==="ArrowLeft"&&practiceNavigation?.previousHref){event.preventDefault();navigatePracticeTest(practiceNavigation.previousHref);}if(event.altKey&&event.key==="ArrowRight"&&practiceNavigation?.nextHref){event.preventDefault();navigatePracticeTest(practiceNavigation.nextHref);}if(event.key==="Escape"&&started&&!finished&&!paused){event.preventDefault();togglePause();}if(event.ctrlKey&&event.key==="Enter"){event.preventDefault();if(!started)start();else if(!finished&&(!preset.audioUrl||dictationReady))submit();}};window.addEventListener("keydown",shortcut);return()=>window.removeEventListener("keydown",shortcut); });
  // Folding the student's dictation-phase category selection into the
  // scoring profile is only meaningful for audio (dictation) tests -- for
  // every other test scoredPreset is the exact same object reference as
  // preset, so nothing downstream that reads preset.scoringProfile behaves
  // any differently than before this feature existed.
  const effectiveScoringProfile = useMemo(() => preset.audioUrl ? scoringProfileWithSelectedCategories(preset.scoringProfile, selectedCategories) : preset.scoringProfile, [preset.audioUrl, preset.scoringProfile, selectedCategories]);
  const scoredPreset = useMemo(() => preset.audioUrl ? { ...preset, scoringProfile: effectiveScoringProfile } : preset, [preset, effectiveScoringProfile]);
  const finalScore = useMemo(() => finished ? calculateTypingScore({ typedText: getScoringText(normalizedInput.comparisonText, inputSystem), passage: getScoringText(effectivePassage, inputSystem), elapsedSeconds: activeDurationSeconds - timeLeft, wordMethod: settings.wordMethod, scoringProfile: effectiveScoringProfile, includeUntypedWords: true }) : null, [activeDurationSeconds, effectiveScoringProfile, finished, inputSystem, normalizedInput.comparisonText, effectivePassage, settings.wordMethod, timeLeft]);
  // examCategorySlug: preset was already built server-side via the
  // corrected managedVersionToPreset(version, viewAs) (see
  // app/tests/[slug]/page.tsx), so preset.examCategorySlug already
  // reflects the category the student is actually viewing this shared
  // Rajasthan LDC exercise as -- threading it through here is what lets
  // recordManagedAttempt's own authoritative rescoring apply that same
  // category's rules instead of silently falling back to Rajasthan LDC's.
  // Saving is retried on a network failure and the attempt is kept in the
  // browser until the server confirms it; the result screen says plainly
  // when it was not saved (it used to look saved either way).
  const [saveState,setSaveState]=useState<"idle"|"saving"|"saved"|"failed"|"stale"|"locked">("idle");
  const lastJob=useRef<SaveJob|null>(null);
  // Admin-managed tests save to test_attempts; built-in tests (Official Pattern,
  // stenography sample, own matters) to practice_attempts -- both go through
  // the same keep-retry-warn path, so no attempt is ever silently lost.
  const pendingKey=managedTest?managedTest.testId:`practice:${preset.id}`;
  const sendJob=(job:SaveJob)=>job.kind==="managed"?recordManagedAttempt(job.payload):recordPracticeAttempt(job.payload);
  const saveAttempt=async(job:SaveJob)=>{
   lastJob.current=job;savePendingAttempt(pendingKey,job);setSaveState("saving");
   for(let attempt=0;attempt<3;attempt++){
    try{
     const result=await sendJob(job);
     if(result){clearPendingAttempt(pendingKey);setSaveState(result.status==="locked"?"locked":"saved");return result}
     setSaveState("failed");return null
    }catch(error){if(isStaleServerActionError(error)){setSaveState("stale");return null}await new Promise(resolve=>setTimeout(resolve,1500*(attempt+1)))}
   }
   setSaveState("failed");return null
  };
  const applySaveResult=(result:Awaited<ReturnType<typeof sendJob>>)=>{if(result?.status==="scored"&&"score" in result&&result.score)setVerifiedScore(result.score);if(managedTest?.isLive){setLiveSubmission(result?.status==="submitted"||result?.status==="already-submitted"||result?.status==="closed"?result.status:"failed");if(result&&result.status==="submitted"&&"submittedAt" in result)setLiveSubmittedAt(result.submittedAt??null);}};
  useEffect(()=>{if(!finished||!finalScore||!managedTest||!startedAt.current||recordedAttempt.current)return;recordedAttempt.current=true;void saveAttempt({kind:"managed",payload:{testId:managedTest.testId,versionId:managedTest.versionId,startedAt:startedAt.current,typedText,elapsedSeconds:finalScore.elapsedSeconds,backspaces,selectedCategories,passageWordCount:wordCountEditable?chosenWordCount:null,passageRounds,examCategorySlug:preset.examCategorySlug,liveExamSectionId:liveExam?.sectionId}}).then(result=>{applySaveResult(result);if(result&&liveExam)clearLiveExamDraft(liveExam.sectionId);liveExam?.onSaved(result);});},[backspaces,finalScore,finished,managedTest,preset.examCategorySlug,selectedCategories,typedText,wordCountEditable,preferences.passageWordCount]); // eslint-disable-line react-hooks/exhaustive-deps
  // Live exam: a running copy of the answer, about once a second, for the exam's Final Submit (see lib/pending-attempts.ts).
  useEffect(()=>{if(!liveExam||!managedTest||adminPreview||finished||!startedAt.current||!typedText.trim())return;const timer=window.setTimeout(()=>{if(!startedAt.current)return;saveLiveExamDraft(liveExam.sectionId,{kind:"managed",payload:{testId:managedTest.testId,versionId:managedTest.versionId,startedAt:startedAt.current,typedText,elapsedSeconds:Math.max(0,activeDurationSeconds-clockRemaining(timeLeft)),backspaces,selectedCategories,passageWordCount:null,examCategorySlug:preset.examCategorySlug,liveExamSectionId:liveExam.sectionId}});},1000);return()=>window.clearTimeout(timer);},[typedText,finished]); // eslint-disable-line react-hooks/exhaustive-deps -- the copy follows the typed text
  useEffect(()=>{if(!finished||!finalScore||managedTest||adminPreview||!startedAt.current||recordedAttempt.current)return;recordedAttempt.current=true;const marks=scoredPreset.marksMethod?calculateConfiguredRssbMarks(finalScore,scoredPreset.marksMethod):null;void saveAttempt({kind:"practice",payload:{presetId:preset.id,title:preset.title,mode,preset:scoredPreset,inputSystemId,startedAt:startedAt.current,typedText,comparisonText:normalizedInput.comparisonText,passage:effectivePassage,elapsedSeconds:finalScore.elapsedSeconds,backspaces,score:finalScore,marksObtained:marks?.marksObtained??null,marksQualified:marks?.qualified??null,marksNetWpm:marks?Math.round(finalScore.correctWords/Math.max(finalScore.elapsedSeconds/60,1/60)):null,examCategorySlug:preset.examCategorySlug??null}});},[finished,finalScore,managedTest,adminPreview]); // eslint-disable-line react-hooks/exhaustive-deps
  // An attempt kept from an earlier visit (not saved then) is sent again when this test opens.
  const [recoveredAttempt,setRecoveredAttempt]=useState(false);
  useEffect(()=>{if(adminPreview)return;const pending=readPendingAttempt<SaveJob>(pendingKey);if(!pending||(pending.kind==="managed"&&pending.payload.versionId!==managedTest?.versionId))return;void sendJob(pending).then(result=>{if(result){clearPendingAttempt(pendingKey);setRecoveredAttempt(true)}}).catch(()=>{});},[pendingKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const saveSettings = (next: TypingSettings) => { setSettings(next); updatePreferences(attemptVariant === "custom" ? { backspaceMode: next.backspaceMode, highlightMode: next.highlightMode, wordMethod: next.wordMethod } : { highlightMode: next.highlightMode }); };
  const changeScroll = (value: boolean) => { if (scrollLocked) return; setAutoScroll(value); updatePreferences({ autoScroll: value }); };
  const changeScrollbar = (value: boolean) => { setShowScrollbar(value); updatePreferences({ showScrollbar: value }); };
  const changeFontPreferences = (next: TypingFontPreferences) => updatePreferences({ fonts: { ...preferences.fonts, [fontContext]: next } });

  const changeInputSystem = (id: string) => { if (id === inputSystemId) return; if (typedText) { setExamQuestion({ message: "Changing the language or input system will restart this attempt and clear the typed text. Continue?", confirmLabel: "Restart", onConfirm: () => applyInputSystem(id) }); return; } applyInputSystem(id); };
  const applyInputSystem = (id: string) => { setInputSystemId(id); updatePreferences({ inputSystemId: id }); if (typedText) { setTypedText(""); setBackspaces(0); setTimeLeft(activeDurationSeconds); stopClock(); setEndTimestamp(null); setTimerStarted(false); startedAt.current=null; } };
  if (!started) return <>{recoveredAttempt&&<p role="status" className="sticky top-0 z-50 bg-green-700 px-4 py-2 text-center text-sm font-bold text-white">Your previous attempt of this test, which had not been saved, has now been saved to your results.</p>}<ExamStart preset={preset} mode={mode} inputSystem={inputSystem} inputSystemId={inputSystemId} onInputSystemChange={(id) => { setInputSystemId(id); updatePreferences({ inputSystemId: id }); }} fontAvailable={fontAvailable} attemptVariant={attemptVariant} customPreset={customPreset} durationSeconds={activeDurationSeconds} durationLocked={durationLocked} onDurationChange={changeDuration} onStart={start} backHref={backHref}/></>;
  if (started && preset.audioUrl && !dictationReady) return <DictationGate live={isLiveTest} preset={preset} url={preset.audioUrl} selectedCategories={selectedCategories} onCategoriesChange={setSelectedCategories} onStartTyping={() => { beginTiming(); setDictationReady(true); }} durationSeconds={activeDurationSeconds} durationLocked={durationLocked} onDurationChange={changeDuration} backHref={backHref} adminPreview={adminPreview} practiceNavigation={practiceNavigation} onNavigateTest={navigatePracticeTest}/>;
  if (finished && liveExam) return <main className="grid min-h-[60vh] place-items-center p-6"><section className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-lg"><p className="text-4xl">{saveState==="saved"?"✓":"…"}</p><h2 className="mt-2 text-2xl font-black text-slate-900">{saveState==="saved"?"This part is submitted":saveState==="failed"||saveState==="stale"?"Could not submit yet":"Submitting…"}</h2><p className="mt-2 text-slate-600">{saveState==="failed"||saveState==="stale"?"Check your internet. Your answer is kept on this computer and is sent again when this page opens.":liveExam.lastPart?"This was the last part. Your result appears on this page after the exam ends.":"Wait for the next part. It starts by itself."}</p>{(saveState==="failed")&&<button type="button" onClick={()=>{if(lastJob.current)void saveAttempt(lastJob.current).then(result=>{applySaveResult(result);liveExam.onSaved(result);})}} className="mt-4 rounded-xl bg-[#0b2e59] px-5 py-3 font-black text-white">Try again</button>}</section></main>;
  if (finished && finalScore && managedTest?.isLive) return <LiveSubmissionReceipt status={liveSubmission} resultsPublishAt={managedTest.resultsPublishAt} resultsDelayMinutes={managedTest.resultsDelayMinutes} submittedAt={liveSubmittedAt}/>;
  // "Return to Tests" used to always point at /typing/exams (Exam
  // Simulators) no matter what kind of test was actually taken -- wrong
  // for the far more common Practice/Learn/Stenography paths. Route it
  // back to wherever this attempt actually came from.
  const returnHref = managedTest
    ? managedTest.mode === "practice" ? `/typing/practice/${inputSystem.language === "Hindi" ? "hindi" : "english"}`
    : managedTest.mode === "learn" ? `/typing/learn/${inputSystem.language === "Hindi" ? "hindi" : "english"}`
    : managedTest.mode === "stenography" ? "/typing/practice/stenography"
    : managedTest.mode === "exam" && preset.examCategorySlug ? `/typing/exams/category/${preset.examCategorySlug}/${inputSystem.language === "Hindi" ? "hindi" : "english"}`
    : "/typing/exams"
    : "/typing/exams";
  const returnLabel = managedTest
    ? managedTest.mode === "practice" ? "Return to Practice Tests"
    : managedTest.mode === "learn" ? "Return to Learn Typing"
    : managedTest.mode === "stenography" ? "Return to Stenography"
    : managedTest.mode === "exam" && preset.examCategorySlug ? "Return to Exercises"
    : "Return to Tests"
    : "Return to Tests";
  if (finished && finalScore) return <>{saveState!=="idle"&&saveState!=="saved"&&<SaveStatusBanner adminPreview={adminPreview} state={saveState} onRetry={()=>{if(lastJob.current)void saveAttempt(lastJob.current).then(applySaveResult)}}/>}<AdvancedTypingResults preset={scoredPreset} score={verifiedScore ?? finalScore} backspaces={backspaces} onRestart={start} inputSystem={inputSystem} passage={effectivePassage} typedText={normalizedInput.comparisonText} returnHref={returnHref} returnLabel={returnLabel} mode={mode}/></>;
  return <><ExamGuard active={timerStarted && !finished} question={examQuestion} onAnswer={yes => { const pending = examQuestion; setExamQuestion(null); if (yes) pending?.onConfirm(); }} notice={examNotice} onNotice={setExamNotice}/><ExamWorkspace spaceHints={mode === "practice" && !liveExam} hideBack={Boolean(liveExam)} preset={scoredPreset} passage={effectivePassage} roundPassage={limitedPassage} inputSystem={inputSystem} fontAvailable={fontAvailable} fontPreferences={fontPreferences} setFontPreferences={changeFontPreferences} encodingMismatch={normalizedInput.encodingMismatch} rulesLocked={rulesLocked} highlightLocked={highlightLocked} backspaceLocked={backspaceLocked} wordMethodLocked={wordMethodLocked} manualUnlock={manualUnlock} onManualUnlockChange={!timerStarted && !isLiveTest ? setManualUnlock : undefined} typedText={typedText} setTypedText={setTypedAndRepeat} onFirstTypingInput={beginTiming} timerStarted={timerStarted} onInputSystemChange={attemptVariant === "custom" && !managedRulesLocked && !(customPreset && !managedTest) ? changeInputSystem : undefined} timeLeft={timeLeft} paused={paused} onPauseToggle={pauseAllowed ? togglePause : undefined} settings={settings} setSettings={saveSettings} autoScroll={autoScroll} setAutoScroll={changeScroll} showScrollbar={showScrollbar} setShowScrollbar={changeScrollbar} keyboardSound={preferences.keyboardSound} onKeyboardSoundChange={(value) => updatePreferences({ keyboardSound: value })} setBackspaces={setBackspaces} onSubmit={submit} practiceNavigation={practiceNavigation} onNavigateTest={navigatePracticeTest} durationMinutes={activeDurationSeconds / 60} durationLocked={durationLocked} onDurationChange={changeDuration} showPassageWordCount={showPassageWordCount} passageWordCount={passageWordCountLocked && !wordCountEditable ? naturalWordCount : (chosenWordCount ?? naturalWordCount)} passageWordCountLocked={passageWordCountLocked} onPassageWordCountChange={changePassageWordCount} backHref={backHref} adminPreview={adminPreview} scrollLocked={scrollLocked}/></>;
}

// Real requested feature: an "anytime" live test has no shared release
// time -- each student's own result unlocks a fixed delay after THEIR OWN
// submission, not one calendar moment for everyone. resultsDelayMinutes
// (from the test) distinguishes the two messages; submittedAt (this
// student's own attempt, computed at submission time -- see
// recordManagedAttempt) is what the countdown is measured from.
function LiveSubmissionReceipt({status,resultsPublishAt,resultsDelayMinutes,submittedAt}:{status:"idle"|"saving"|"submitted"|"already-submitted"|"closed"|"failed";resultsPublishAt?:string|null;resultsDelayMinutes?:number|null;submittedAt?:string|null}) {
  const anytime = resultsDelayMinutes != null;
  const unlockAt = anytime && submittedAt ? new Date(new Date(submittedAt).getTime() + resultsDelayMinutes! * 60000).toLocaleString() : null;
  const release = resultsPublishAt ? new Date(resultsPublishAt).toLocaleString() : "the scheduled publication time";
  const message = status==="saving"||status==="idle" ? "Securely saving your submission…"
    : status==="submitted" ? (anytime ? `Submission received. Your result will unlock ${unlockAt ? `at ${unlockAt}` : `${resultsDelayMinutes} minutes from now`}.` : `Submission received. Your result will unlock on ${release}.`)
    : status==="already-submitted" ? (anytime ? `Your live-test attempt was already submitted. Results unlock ${resultsDelayMinutes} minutes after you submit.` : `Your live-test attempt was already submitted. Results unlock on ${release}.`)
    : status==="closed" ? "The live-test window has closed, so this submission was not accepted."
    : "We could not confirm the submission. Please contact support.";
  return <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4"><section className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-xl"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-3xl" aria-hidden>{status==="submitted"||status==="already-submitted"?"✓":"⏳"}</span><h1 className="mt-5 text-3xl font-black text-slate-900">Live test submission</h1><p className="mt-4 leading-7 text-slate-600">{message}</p><p className="mt-3 text-sm font-bold text-blue-700">{anytime?"Your score is hidden until it unlocks -- no one else's timing affects yours.":"Scores are hidden from everyone until the scheduled release."}</p><a href="/live-test" className="mt-6 inline-block rounded-xl bg-blue-700 px-6 py-3 font-black text-white">Live test centre</a></section></main>;
}

function ExamStart({ preset, mode, inputSystem, inputSystemId, onInputSystemChange, fontAvailable, attemptVariant, customPreset, durationSeconds, durationLocked, onDurationChange, onStart, backHref }: { preset: ExamPreset; mode: ExamMode; inputSystem: InputSystem; inputSystemId: string; onInputSystemChange: (id: string) => void; fontAvailable: boolean | null; attemptVariant: AttemptVariant; customPreset: boolean; durationSeconds: number; durationLocked: boolean; onDurationChange: (value: number) => void; onStart: () => void; backHref?: string }) {
  const specs = [["Duration", formatTime(durationSeconds)], ["Language", inputSystem.language], ["Font", inputSystem.fontLabel], ["Layout", inputSystem.keyboardLayout], ["Required speed", `${preset.speedRequirement} WPM`], ["Required accuracy", preset.accuracyRequirement === 0 ? "No separate requirement" : `${preset.accuracyRequirement}%`], ["Backspace", backspaceLabel(preset.backspaceMode)]];
  const presetWordLength = wordLengthStatsFromText(preset.passage);
  const blocked = Boolean(inputSystem.requiredFontAsset) && fontAvailable !== true;
  const lockNote = customPreset ? "Uploaded exam rules are locked; visual and accessibility settings stay editable." : attemptVariant === "official" ? "Exam rules lock when you begin; visual and accessibility settings stay editable." : "Rule changes use your universal defaults and clearly mark this as a custom simulation.";
  const lockLabel = customPreset ? "Locked Custom Preset" : attemptVariant === "official" ? "Official preset lock" : "Custom Simulation";
  const fontWarning = fontAvailable === null ? "Checking the licensed Kruti Dev 010 font…" : <>Kruti Dev 010 is unavailable. The project owner must provide the licensed font at <code>{inputSystem.requiredFontAsset}</code>. This legacy passage will not be shown with a fallback font.</>;

  // Practice mode keeps the original plain layout, byte-for-byte -- this
  // redesign is deliberately scoped to mode === "exam" only (see below), so
  // Practice/Learn/Word-Efficiency (which all share ExamStart) are
  // completely unaffected.
  if (mode !== "exam") return <main className="min-h-screen bg-slate-100"><TypingBrandHeader backHref={backHref} backLabel="Back"/><section className="mx-auto max-w-5xl px-4 py-10"><div className="mt-6 rounded-3xl bg-white p-6 shadow-xl sm:p-10"><span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-blue-700">Practice mode</span><h1 className="mt-5 text-4xl font-black text-slate-900">{preset.title}</h1><WordLengthTag stats={presetWordLength} /><p className="mt-2 text-slate-600">{preset.subtitle}. This is a practice experience and not an official examination portal.</p>{preset.inputSystems.length > 1 && <InputSystemOptions systems={preset.inputSystems} value={inputSystemId} onChange={onInputSystemChange}/>}{!durationLocked && <label className="mt-6 block max-w-xs text-sm font-bold">Duration<select value={durationSeconds / 60} onChange={(event) => onDurationChange(Number(event.target.value))} className="input mt-2">{(PRACTICE_DURATION_MINUTES.includes(durationSeconds / 60) ? PRACTICE_DURATION_MINUTES : [...PRACTICE_DURATION_MINUTES, durationSeconds / 60].sort((a, b) => a - b)).map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}</select></label>}<div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{specs.map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-black text-slate-900">{value}</p></div>)}</div>{blocked && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 font-bold text-red-800">{fontWarning}</p>}<div className="mt-7 rounded-xl bg-blue-50 p-5 text-sm text-blue-900"><strong>{lockLabel}:</strong> {lockNote}</div><button type="button" disabled={blocked} onClick={onStart} className="mt-8 w-full rounded-xl bg-green-600 py-4 text-lg font-black text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-400">Start Practice</button></div></section></main>;

  // Exam mode: a formal "admit card" / official-notice look -- the user
  // explicitly asked for this to feel like a real government job exam
  // rather than a plain generic card. The disclaimer that this is an
  // independent, unaffiliated practice simulation is kept (made MORE
  // prominent, as its own ribbon) precisely because the visual design now
  // leans authoritative -- looking official must never be mistaken for
  // being official.
  return <main className="min-h-screen bg-[#eee9db]" style={EXAM_SERIF_STYLE}>
    <TypingBrandHeader backHref={backHref} backLabel="Back"/>
    <section className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <p className="mb-5 rounded-md border border-amber-400 bg-amber-50 px-4 py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-amber-900 sm:text-xs">
        Independent practice simulation by Samradhi Classes — not affiliated with, endorsed by, or an official product of any recruitment or examination authority.
      </p>
      <div className="overflow-hidden rounded-sm border-[3px] border-double border-slate-800 bg-[#fffdf7] shadow-2xl">
        <div className="border-b-[3px] border-double border-slate-800 bg-gradient-to-b from-slate-900 to-slate-800 px-6 py-7 text-center text-white sm:px-10">
          <span aria-hidden className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-400 text-lg font-black tracking-tight text-amber-400">SC</span>
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-amber-300">Samradhi Classes · Practice Simulator</p>
          <h1 style={{ fontFamily: "var(--font-exam-serif)" }} className="mt-3 text-2xl font-black uppercase tracking-wide sm:text-4xl">{preset.title}</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">{preset.subtitle}</p>
          <WordLengthTag stats={presetWordLength} />
        </div>
        <div className="px-6 py-8 sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-3 text-xs">
            <span className="font-bold uppercase tracking-widest text-slate-500">Simulation Code</span>
            <span className="font-mono font-black tracking-wider text-slate-800">{preset.id.toUpperCase()}</span>
          </div>
          {preset.patternSourced !== undefined && <p className={`mt-3 text-xs font-bold ${preset.patternSourced ? "text-emerald-700" : "text-amber-700"}`}>{preset.patternSourced ? "✓ Pattern researched from this board's published exam-pattern / typing-test guidance." : "⚠ No confirmed official pattern was found for this exact post — the figures below are a reasoned baseline. Verify against the current notification."}</p>}
          {preset.inputSystems.length > 1 && <InputSystemOptions systems={preset.inputSystems} value={inputSystemId} onChange={onInputSystemChange}/>}
          {!durationLocked && <label className="mt-6 block max-w-xs text-sm font-bold text-slate-800">Duration<select value={durationSeconds / 60} onChange={(event) => onDurationChange(Number(event.target.value))} className="input mt-2">{(PRACTICE_DURATION_MINUTES.includes(durationSeconds / 60) ? PRACTICE_DURATION_MINUTES : [...PRACTICE_DURATION_MINUTES, durationSeconds / 60].sort((a, b) => a - b)).map((minutes) => <option key={minutes} value={minutes}>{minutes} min</option>)}</select></label>}

          <h2 style={{ fontFamily: "var(--font-exam-serif)" }} className="mt-8 border-b-2 border-slate-800 pb-1.5 text-sm font-black uppercase tracking-widest text-slate-800">Particulars of Simulation</h2>
          <dl className="grid grid-cols-2 sm:grid-cols-4">
            {specs.map(([label, value], index) => <div key={label} className={`border-b border-slate-300 px-1 py-3 sm:px-2 ${index % 4 !== 0 ? "sm:border-l" : ""} ${index % 2 !== 0 ? "border-l" : ""}`}><dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-0.5 font-black tabular-nums text-slate-900">{value}</dd></div>)}
          </dl>

          {blocked && <p role="alert" className="mt-6 rounded border border-red-300 bg-red-50 p-4 font-bold text-red-800">{fontWarning}</p>}

          <div className="mt-8 rounded border border-slate-300 bg-slate-50 p-5">
            <h2 style={{ fontFamily: "var(--font-exam-serif)" }} className="text-sm font-black uppercase tracking-widest text-slate-800">Instructions to Candidate</h2>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-6 text-slate-700">
              <li>The timer begins the moment you type your first keystroke in the workspace — not when this page loads, and not the instant you click Begin Simulation.</li>
              <li>Do not refresh, close, or navigate away from this window once the simulation has started.</li>
              {preset.instructionNotes?.map((note) => <li key={note}>{note}</li>)}
              <li>{lockLabel}: {lockNote}</li>
              <li>Full-screen mode is available from the toolbar for a distraction-free, exam-like environment.</li>
            </ol>
          </div>

          <button type="button" disabled={blocked} onClick={onStart} className="mt-8 w-full rounded-sm border-2 border-slate-900 bg-slate-900 py-4 text-lg font-black uppercase tracking-widest text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:border-slate-400 disabled:bg-slate-400">Begin Simulation</button>
        </div>
      </div>
    </section>
  </main>;
}

type WorkspaceProps = { hideBack?: boolean; preset: ExamPreset; passage: string; roundPassage?: string; inputSystem: InputSystem; fontAvailable: boolean | null; fontPreferences: TypingFontPreferences; setFontPreferences: (value: TypingFontPreferences) => void; encodingMismatch: boolean; rulesLocked: boolean; highlightLocked: boolean; backspaceLocked: boolean; wordMethodLocked: boolean; manualUnlock: boolean; onManualUnlockChange?: (value: boolean) => void; typedText: string; setTypedText: (value: string) => void; onFirstTypingInput: () => void; timerStarted: boolean; onInputSystemChange?: (id: string) => void; timeLeft: number; paused: boolean; onPauseToggle?: () => void; settings: TypingSettings; setSettings?: (value: TypingSettings) => void; autoScroll: boolean; setAutoScroll: (value: boolean) => void; showScrollbar: boolean; setShowScrollbar: (value: boolean) => void; keyboardSound: boolean; onKeyboardSoundChange: (value: boolean) => void; setBackspaces: React.Dispatch<React.SetStateAction<number>>; onSubmit: () => void; practiceNavigation?:PracticeNavigation; onNavigateTest:(href:string)=>void; durationMinutes: number; durationLocked: boolean; onDurationChange: (value: number) => void; showPassageWordCount: boolean; passageWordCount: number; passageWordCountLocked: boolean; onPassageWordCountChange: (value: number | null) => void; backHref?: string; adminPreview: boolean; scrollLocked?: boolean; spaceHints?: boolean };

export type SettingsPopupProps = {
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  onClose: (restoreFocus?: boolean) => void;
  children: React.ReactNode;
};

// Exported so other typing surfaces (e.g. the English/Kruti Dev learn
// tutors) can open their own settings in this exact same floating,
// viewport-aware, focus-trapped popup instead of each reinventing it --
// this component has no dependency on anything else in this file.
export function TypingSettingsPopup({ triggerRef, onClose, children }: SettingsPopupProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState({ top: 8, left: 8, width: 352, maxHeight: 420 });

  useEffect(() => {
    const place = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const gap = 6;
      const edge = 8;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const width = Math.min(352, viewportWidth - edge * 2);
      const belowSpace = viewportHeight - rect.bottom - gap - edge;
      const aboveSpace = rect.top - gap - edge;
      const preferredHeight = Math.min(480, viewportHeight - edge * 2);
      const openBelow = belowSpace >= Math.min(320, preferredHeight) || belowSpace >= aboveSpace;
      const availableHeight = Math.max(120, openBelow ? belowSpace : aboveSpace);
      const maxHeight = Math.min(preferredHeight, availableHeight);
      const left = Math.min(Math.max(edge, rect.right - width), viewportWidth - width - edge);
      const top = openBelow ? rect.bottom + gap : Math.max(edge, rect.top - gap - maxHeight);
      setPosition({ top, left, width, maxHeight });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [triggerRef]);

  useEffect(() => {
    closeRef.current?.focus();
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) onClose(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(true); return; }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = [...panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [onClose, triggerRef]);

  return <div ref={panelRef} id="typing-settings-dialog" role="dialog" aria-modal="false" aria-labelledby="typing-settings-title" className="fixed z-[100] flex overscroll-contain rounded-xl bg-white text-slate-950 shadow-2xl ring-1 ring-slate-300" style={{ top: position.top, left: position.left, width: position.width, maxHeight: position.maxHeight }}>
    <div className="flex min-h-0 w-full flex-col overflow-hidden rounded-xl">
      <header className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3"><h2 id="typing-settings-title" className="font-black">Typing settings</h2><button ref={closeRef} type="button" onClick={() => onClose(true)} aria-label="Close typing settings" className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-2xl font-black leading-none text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">×</button></header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">{children}</div>
    </div>
  </div>;
}

function ExamWorkspace({ hideBack = false, preset, passage, roundPassage, inputSystem, fontAvailable, fontPreferences, setFontPreferences, encodingMismatch, rulesLocked, highlightLocked, backspaceLocked, wordMethodLocked, manualUnlock, onManualUnlockChange, typedText, setTypedText, onFirstTypingInput, timerStarted, onInputSystemChange, timeLeft, paused, onPauseToggle, settings, setSettings, autoScroll, setAutoScroll, showScrollbar, setShowScrollbar, keyboardSound, onKeyboardSoundChange, setBackspaces, onSubmit, practiceNavigation, onNavigateTest, durationMinutes, durationLocked, onDurationChange, showPassageWordCount, passageWordCount, passageWordCountLocked, onPassageWordCountChange, backHref, adminPreview, scrollLocked = false, spaceHints = false }: WorkspaceProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null); const passageRef = useRef<HTMLDivElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const lockedPassageScrollTop = useRef(0); const lastActiveLine = useRef<number | null>(null);
  // Exam-hall touches (ideas from desktop typing-exam software): "line by line" auto scroll (the current line moves to the top of the passage box), and "Highlight Errors"
  // (wrongly typed letters shown red in the passage) -- the last only for practice, never under an exam's rules.
  const [scrollByLine, setScrollByLine] = useState(() => { try { return typeof window !== "undefined" && localStorage.getItem("sct-scroll-by-line") === "1"; } catch { return false; } });
  const [showErrorsChoice, setShowErrorsChoice] = useState(false);
  const showErrors = showErrorsChoice && !rulesLocked;
  // One layout only (the passage above the typing box): the "Change Interface" option was removed at the owner's request.
  const sideBySide = false;
  const changeScrollByLine = (value: boolean) => { setScrollByLine(value); try { localStorage.setItem("sct-scroll-by-line", value ? "1" : "0"); } catch { /* not remembered */ } };
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Hide Typing: blanks out the text in the Type Here box (the caret stays) so that nobody looking at the screen can see what is being typed. The typed text itself, the timer and the scoring are untouched.
  const [hideTyping, setHideTyping] = useState(false);
  useEffect(() => { const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement)); document.addEventListener("fullscreenchange", onChange); return () => document.removeEventListener("fullscreenchange", onChange); }, []);
  const toggleFullscreen = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void workspaceRef.current?.requestFullscreen(); };
  // Printout Mode: a student who has a printed copy of the passage in hand
  // (via "Print / Download PDF" below) can hide the on-screen Original
  // Passage panel entirely and type from paper instead, matching how a real
  // paper-based typing exam works. This never touches scoring -- the same
  // passage is still compared against, the student just isn't shown it.
  const [printoutMode, setPrintoutMode] = useState(false);
  const [showPrintoutConfirm, setShowPrintoutConfirm] = useState(false);
  // Branded test page (logo, name, contact, watermark, promotion footer) -- lib/branded-print.ts, same as the app.
  const printPassage = () => {
    printBrandedTestPage({
      title: preset.title,
      details: [inputSystem.language, inputSystem.fontLabel, `${Math.round(preset.durationSeconds / 60)} minutes`, ...(preset.speedRequirement ? [`${preset.speedRequirement} WPM required`] : []), `${roundText.split(/\s+/u).length} words`],
      passage: roundText,
      fontFamily: typingFontFamily(fontPreferences, inputSystem.script, inputSystem.fontStack),
      fontSize: 18,
      fontFace: inputSystem.requiredFontAsset ? `@font-face{font-family:"${inputSystem.fontLabel.split(" (")[0]}";src:url("${new URL(inputSystem.requiredFontAsset, window.location.origin).href}") format("truetype");}` : undefined,
      logoUrl: new URL("/logo-256.png", window.location.origin).href,
    });
  };
  // The Original Passage panel shows the passage once. When the student finishes it before time and starts again (the
  // checked passage is then the same text written out again after a space), the panel goes back to its first line and
  // follows the new round, instead of showing a long copied-out text with the place at the bottom.
  const roundText = (roundPassage ?? passage).trim();
  const roundUnits = useMemo(() => segmentGraphemes(roundText), [roundText]);
  const allTypedUnits = useMemo(() => segmentGraphemes(normalizeTypingInput(typedText, inputSystem).comparisonText), [inputSystem, typedText]);
  const roundSize = roundUnits.length + 1;
  const repeating = passage.length > (roundPassage ?? passage).length;
  const roundIndex = repeating && roundUnits.length ? Math.floor(allTypedUnits.length / roundSize) : 0;
  const passageUnits = useMemo(() => (repeating ? roundUnits : segmentGraphemes(passage)), [repeating, roundUnits, passage]);
  const typedUnits = useMemo(() => (showErrors ? allTypedUnits.slice(roundIndex * roundSize) : []), [showErrors, allTypedUnits, roundIndex, roundSize]);
  const typedUnitCount = allTypedUnits.length - roundIndex * roundSize;
  const highlightStart = settings.highlightMode === "word" ? Math.max(0, passageUnits.lastIndexOf(" ", Math.max(0, typedUnitCount - 1)) + 1) : typedUnitCount;
  const nextWordSpace = passageUnits.indexOf(" ", typedUnitCount);
  const highlightEnd = settings.highlightMode === "word" ? (nextWordSpace < 0 ? passageUnits.length : nextWordSpace) : typedUnitCount + 1;
  // Practice mode only (owner, 7 Dec 2026): a double space or a word run into the next one is pointed out the moment it
  // happens, so the student learns one clean tap between words. Exam mode stays exactly like the real exam.
  const spaceHint = useMemo(() => {
    if (!spaceHints || !typedText) return null;
    // Shown while the student is on the word right after the double space, so it can still be fixed with Backspace.
    if (/ {2,}\S*$/.test(typedText)) return "Double space typed -- press Backspace to remove one. / दो स्पेस -- Backspace से एक हटाएँ।";
    const typedWords = typedText.split(/\s+/); const current = typedWords.at(-1) ?? "";
    const passageWords = passage.trim().split(/\s+/);
    const target = passageWords[typedWords.length - 1] ?? "", next = passageWords[typedWords.length] ?? "";
    // The word typed on into the start of the next passage word ("theor" for "the or..."): the space was skipped.
    if (current && target && next && current.length > target.length && current.startsWith(target) && next.startsWith(current.slice(target.length))) return "Space missing after the last word -- go back and tap space once. / पिछले शब्द के बाद स्पेस छूटा।";
    return null;
  }, [spaceHints, typedText, passage]);
  const allowed = (start: number, end: number, value: string) => isAllowedTypingEdit({ previousValue: typedText, nextValue: value, selectionStart: start, selectionEnd: end, mode: settings.backspaceMode, maximumLength: passage.length });
  useEffect(() => {
    if (!autoScroll || paused) { lastActiveLine.current = null; return; }
    const original = passageRef.current; const typing = textareaRef.current;
    const marker = original?.querySelector<HTMLElement>("[data-current-character]");
    if (!original || !marker || !typing) return;
    // marker.offsetTop is relative to marker's nearest positioned
    // ancestor, NOT necessarily `original` (the scrollable passage
    // container) -- `original` has no `position` set, so offsetTop
    // walked all the way up to <body>, inflating this by the container's
    // own page offset (header height, outer chrome, ...). That inflated
    // value was harmless on a tall viewport, where clientHeight/3 below
    // was large enough to still clamp the result to 0, but on a short
    // viewport (clientHeight/3 shrinks with it) it won this comparison
    // and auto-scrolled the passage down by that leftover offset before
    // the student had typed a single character -- hiding line 1 behind
    // the "Original Passage" header on small screens while looking fine
    // on big ones. Measuring via getBoundingClientRect deltas instead
    // gives the marker's true position within the scrollable content,
    // independent of DOM ancestry/positioning.
    const activeLine = marker.getBoundingClientRect().top - original.getBoundingClientRect().top + original.scrollTop;
    if (lastActiveLine.current === activeLine) return;
    lastActiveLine.current = activeLine;
    const originalTarget = Math.max(0, Math.min(original.scrollHeight - original.clientHeight, scrollByLine ? activeLine - 4 : activeLine - original.clientHeight / 3));
    lockedPassageScrollTop.current = originalTarget;
    if (Math.abs(original.scrollTop - originalTarget) > 1) original.scrollTop = originalTarget;
    const typingMaximum = Math.max(0, typing.scrollHeight - typing.clientHeight);
    const typingProgress = typing.value.length ? typing.selectionStart / typing.value.length : 0;
    const typingTarget = Math.max(0, Math.min(typingMaximum, typingMaximum * typingProgress));
    if (Math.abs(typing.scrollTop - typingTarget) > typing.clientHeight * .25) typing.scrollTop = typingTarget;
  }, [autoScroll, scrollByLine, fontPreferences.originalSize, fontPreferences.typingSize, paused, typedText]);
  // A new round: back to the first line of the passage (with or without Auto Scroll).
  useEffect(() => {
    if (roundIndex === 0) return;
    const original = passageRef.current; if (!original) return;
    lockedPassageScrollTop.current = 0; lastActiveLine.current = null; original.scrollTop = 0;
  }, [roundIndex]);
  useEffect(() => {
    const original = passageRef.current;
    if (!autoScroll || paused || !original) return;
    const restore = () => { if (Math.abs(original.scrollTop - lockedPassageScrollTop.current) > 1) original.scrollTop = lockedPassageScrollTop.current; };
    const preventManual = (event: Event) => { event.preventDefault(); restore(); };
    const preventScrollKeys = (event: KeyboardEvent) => { if (["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"," "].includes(event.key)) preventManual(event); };
    original.addEventListener("scroll", restore);
    original.addEventListener("wheel", preventManual, { passive: false });
    original.addEventListener("touchmove", preventManual, { passive: false });
    original.addEventListener("keydown", preventScrollKeys);
    return () => { original.removeEventListener("scroll", restore); original.removeEventListener("wheel", preventManual); original.removeEventListener("touchmove", preventManual); original.removeEventListener("keydown", preventScrollKeys); };
  }, [autoScroll, paused]);
  // adminPreview bypasses the backspace-mode edit restriction entirely --
  // it exists to keep a real student's attempt honest, but an admin pasting
  // the exact (or a deliberately altered) passage to check the scoring/
  // error-detection logic against a known answer is a large, non-sequential
  // edit that "full backspace" mode would otherwise still reject, exactly
  // the paste this admin-only mode is meant to allow.
  const handleChange = (value: string) => {
    if (adminPreview) { if (value !== typedText) { onFirstTypingInput(); if (keyboardSound) playKeyboardClickSound(); } setTypedText(value); return; }
    let prefix = 0; while (prefix < typedText.length && prefix < value.length && typedText[prefix] === value[prefix]) prefix++; let suffix = 0; while (suffix < typedText.length - prefix && suffix < value.length - prefix && typedText.at(-1 - suffix) === value.at(-1 - suffix)) suffix++; if (allowed(prefix, typedText.length - suffix, value)) { if (value !== typedText) { onFirstTypingInput(); if (keyboardSound) playKeyboardClickSound(); } setTypedText(value); }
  };
  const keyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => { const { selectionStart: start, selectionEnd: end } = event.currentTarget; if (event.key === "Backspace") { setBackspaces((value) => value + 1); const from = start === end ? Math.max(0, start - 1) : start; if (!allowed(from, end, typedText.slice(0, from) + typedText.slice(end))) event.preventDefault(); } else if (event.key === "Delete") { const to = start === end ? Math.min(typedText.length, end + 1) : end; if (!allowed(start, to, typedText.slice(0, start) + typedText.slice(to))) event.preventDefault(); } else if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase("en") === "x" && !allowed(start, end, typedText.slice(0, start) + typedText.slice(end))) { event.preventDefault(); } };
  // Real reported bug: a student scrolling the Original Passage panel back
  // up to re-read something, then clicking into Type Here to resume, got
  // the cursor wherever they happened to click -- the textarea's own
  // native behavior -- not necessarily at the end of what they'd already
  // typed. Typing then resumed from that arbitrary click point instead of
  // appending, silently inserting new keystrokes into the middle of
  // already-typed text. A real exam is sequential; there's no legitimate
  // reason to position the cursor anywhere but the end, so every click
  // snaps it back there regardless of where in the box was clicked.
  const snapCursorToEnd = (event: React.MouseEvent<HTMLTextAreaElement>) => { const target = event.currentTarget; target.setSelectionRange(target.value.length, target.value.length); };
  const beforeInput = (event: React.FormEvent<HTMLTextAreaElement>) => {
    const nativeInputType = (event.nativeEvent as InputEvent).inputType;
    const inputType = typeof nativeInputType === "string" ? nativeInputType : "";

    if (inputType === "insertFromDrop" || inputType.startsWith("history")) {
      event.preventDefault();
    }
  };
  const update = (changes: Partial<TypingSettings>) => setSettings?.({ ...settings, ...changes });
  const resetSettings = () => {
    setFontPreferences({ ...defaultTypingFontPreferences(inputSystem.script), ...(fontPreferences.englishFont ? { englishFont: fontPreferences.englishFont } : {}) });
    setAutoScroll(true);
    setShowScrollbar(true);
    update({ ...(highlightLocked ? {} : { highlightMode: DEFAULT_TYPING_SETTINGS.highlightMode }), ...(backspaceLocked ? {} : { backspaceMode: DEFAULT_TYPING_SETTINGS.backspaceMode }), ...(wordMethodLocked ? {} : { wordMethod: DEFAULT_TYPING_SETTINGS.wordMethod }) });
    if (!passageWordCountLocked) onPassageWordCountChange(null);
  };
  const closeSettings = (restoreFocus = false) => { setShowSettings(false); if (restoreFocus) window.setTimeout(() => settingsTriggerRef.current?.focus(), 0); };
  const activeText = passageUnits.slice(highlightStart, Math.max(highlightStart + 1, highlightEnd)).join("");
  return <main ref={workspaceRef} className="flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-slate-200">
    <header className="z-40 shrink-0 bg-blue-800 px-3 py-2 text-white shadow"><div className="mx-auto flex max-w-[1800px] flex-wrap items-center gap-2">
      {!hideBack && <BackButton dark label="Back" href={backHref}/>}
      {!practiceNavigation&&<div className="min-w-0"><strong className="block truncate">SAMRADHI CLASSES</strong><p className="truncate text-xs text-blue-100">{inputSystem.language} · {inputSystem.fontLabel} · {inputSystem.keyboardLayout}</p></div>}
      {practiceNavigation&&<nav aria-label="Practice test navigation" className="flex items-center gap-1.5"><button type="button" aria-label="Previous test" disabled={!practiceNavigation.previousHref} onClick={()=>practiceNavigation.previousHref&&onNavigateTest(practiceNavigation.previousHref)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-xl font-black text-blue-800 disabled:opacity-40">‹</button><select title={practiceNavigation.items[practiceNavigation.currentIndex]?.title} aria-label={`Select practice test. Current: ${practiceNavigation.items[practiceNavigation.currentIndex]?.title}`} value={practiceNavigation.items[practiceNavigation.currentIndex]?.href} onChange={(event)=>onNavigateTest(event.target.value)} className="h-9 w-24 rounded-lg border border-blue-300 bg-white px-1 text-center text-xs font-black text-slate-900 sm:w-40 sm:px-2">{practiceNavigation.items.map(item=><option key={item.href} value={item.href} title={item.title}>{item.label}</option>)}</select><button type="button" aria-label="Next test" disabled={!practiceNavigation.nextHref} onClick={()=>practiceNavigation.nextHref&&onNavigateTest(practiceNavigation.nextHref)} className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-xl font-black text-blue-800 disabled:opacity-40">›</button></nav>}
      <div className="ml-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2" aria-label="Typing controls">
        <button type="button" onClick={onSubmit} className="flex h-9 items-center justify-center rounded-lg bg-white px-4 text-xs font-black text-blue-800 hover:bg-blue-50">Submit</button>
        {onPauseToggle && <button type="button" disabled={!timerStarted} onClick={onPauseToggle} aria-pressed={paused} aria-label={paused ? "Resume" : "Pause"} title={paused ? "Resume" : "Pause"} className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-base font-black text-amber-950 disabled:cursor-not-allowed disabled:opacity-50">{paused ? "▶" : "⏸"}</button>}
        {/* Coloured by the time left (B17, owner 5 Dec 2026): orange, red at 5 minutes or less, dark red softly blinking at 1 minute or less; grey until the first key. */}
        <span role="timer" aria-label={`${formatTime(timeLeft)} remaining`} title={timerStarted ? undefined : "Timer starts when you start typing"} className={`flex h-9 min-w-20 items-center justify-center rounded-lg px-3 text-lg font-black tabular-nums ${!timerStarted ? "bg-slate-200 text-slate-700" : timeLeft <= 60 ? "animate-pulse bg-red-900 text-white" : timeLeft <= 300 ? "bg-red-600 text-white" : "bg-orange-500 text-white"}`}>{formatTime(timeLeft)}</span>
        <div className="flex h-9 items-center overflow-hidden rounded-lg border border-blue-300" aria-label="Typing area font size">
          <button type="button" disabled={fontPreferences.typingSize <= MIN_TYPING_FONT_SIZE} onClick={() => setFontPreferences(changeTypingFontSize(fontPreferences, "typing", -1))} aria-label="Decrease typing area font size" className="flex h-full items-center justify-center px-2.5 text-xs font-black hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-40">-A</button>
          <button type="button" disabled={fontPreferences.typingSize >= MAX_TYPING_FONT_SIZE} onClick={() => setFontPreferences(changeTypingFontSize(fontPreferences, "typing", 1))} aria-label="Increase typing area font size" className="flex h-full items-center justify-center border-l border-blue-300 px-2.5 text-xs font-black hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-40">+A</button>
        </div>
        {/* English only: Courier New on the test screen itself (also in Settings), as some exams show the passage in it. */}
        {inputSystem.script === "Latin" && <div role="group" aria-label="Passage and typing font" className="flex h-9 items-center overflow-hidden rounded-lg border border-blue-300 text-xs font-black">
          <button type="button" aria-pressed={fontPreferences.englishFont !== "courier"} onClick={() => setFontPreferences({ ...fontPreferences, englishFont: "default" })} title="Default font" className={`flex h-full items-center px-2.5 ${fontPreferences.englishFont !== "courier" ? "bg-white text-blue-800" : "hover:bg-blue-600"}`}>Default</button>
          <button type="button" aria-pressed={fontPreferences.englishFont === "courier"} onClick={() => setFontPreferences({ ...fontPreferences, englishFont: "courier" })} title="Courier New font" style={{ fontFamily: COURIER_FONT_STACK }} className={`flex h-full items-center border-l border-blue-300 px-2.5 ${fontPreferences.englishFont === "courier" ? "bg-white text-blue-800" : "hover:bg-blue-600"}`}>Courier</button>
        </div>}
        {adminPreview && <span title="This is your own admin preview -- pasting is allowed here so you can quickly check scoring/error-detection against a known passage. A real student attempt never allows this." className="flex h-9 items-center justify-center rounded-lg border border-emerald-300 bg-emerald-50 px-3 text-xs font-black text-emerald-800">Admin Preview: Copy-Paste Enabled</span>}
        <button ref={settingsTriggerRef} type="button" aria-haspopup="dialog" aria-expanded={showSettings} aria-controls="typing-settings-dialog" aria-label={showSettings ? "Close Settings" : "Settings"} title={showSettings ? "Close Settings" : "Settings"} onClick={() => setShowSettings((open) => !open)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-300 hover:bg-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{showSettings ? <span aria-hidden className="text-base font-black leading-none">✕</span> : <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 13a7.7 7.7 0 0 0 0-2l2-1.5-2-3.4-2.3.9a7.6 7.6 0 0 0-1.7-1L15 3.6h-4l-.4 2.4a7.6 7.6 0 0 0-1.7 1l-2.3-.9-2 3.4L6.6 11a7.7 7.7 0 0 0 0 2l-2 1.5 2 3.4 2.3-.9a7.6 7.6 0 0 0 1.7 1l.4 2.4h4l.4-2.4a7.6 7.6 0 0 0 1.7-1l2.3.9 2-3.4z"/></svg>}</button>
        <button type="button" onClick={() => setHideTyping((hidden) => !hidden)} aria-pressed={hideTyping} aria-label={hideTyping ? "Show typed text" : "Hide typed text"} title={hideTyping ? "Show what you are typing" : "Hide what you are typing"} className={`flex h-9 w-9 items-center justify-center rounded-lg border border-blue-300 hover:bg-blue-600 ${hideTyping ? "bg-blue-600" : ""}`}><svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>{hideTyping && <path d="M3 3l18 18"/>}</svg></button>
        <button type="button" onClick={toggleFullscreen} aria-pressed={isFullscreen} aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"} title={isFullscreen ? "Exit full screen" : "Enter full screen"} className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-300 hover:bg-blue-600">{isFullscreen ? <span aria-hidden className="text-base font-black leading-none">✕</span> : <svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>}</button>
        {!preset.audioUrl && <button type="button" onClick={printPassage} title="Print or save this passage as a PDF" aria-label="Print or save this passage as a PDF" className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-300 text-base hover:bg-blue-600">🖨️</button>}
        {preset.pdfUrl && <a href={preset.pdfUrl} target="_blank" rel="noopener noreferrer" download={preset.pdfFileName ?? undefined} title="Download the question paper PDF the admin attached to this test" className="flex h-9 items-center justify-center rounded-lg border border-blue-300 px-3 text-xs font-black hover:bg-blue-600">📄 Download PDF</a>}
        {!preset.audioUrl && <button type="button" disabled={timerStarted} aria-pressed={printoutMode} onClick={() => (printoutMode ? setPrintoutMode(false) : setShowPrintoutConfirm(true))} title={printoutMode ? "Show the passage on screen again" : "Type from a printed copy instead of the on-screen passage"} aria-label={printoutMode ? "Exit Printout Mode" : "Printout Mode"} className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-300 hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50">{printoutMode ? <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 20h8M12 17v3"/></svg> : <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9 13h6M9 17h6"/></svg>}</button>}
        {showSettings && <TypingSettingsPopup triggerRef={settingsTriggerRef} onClose={closeSettings}>{encodingMismatch && <p role="alert" className="mb-3 rounded bg-red-100 px-2 py-1 text-xs font-bold text-red-800">Input encoding mismatch</p>}{preset.inputSystems.length > 1 && onInputSystemChange && <InputSystemOptions systems={preset.inputSystems} value={inputSystem.id} onChange={onInputSystemChange}/>}<UniversalTypingSettings compact settings={settings} autoScroll={autoScroll} showScrollbar={showScrollbar} fonts={fontPreferences} script={inputSystem.script} rulesLocked={rulesLocked} highlightLocked={highlightLocked} backspaceLocked={backspaceLocked} wordMethodLocked={wordMethodLocked} manualUnlock={manualUnlock} onManualUnlockChange={onManualUnlockChange} scrollLocked={scrollLocked} durationMinutes={durationMinutes} durationLocked={durationLocked} onDurationChange={onDurationChange} onSettingsChange={update} onScrollChange={setAutoScroll} onScrollbarChange={setShowScrollbar} onFontsChange={setFontPreferences} onReset={resetSettings} showPassageWordCount={showPassageWordCount} passageWordCount={passageWordCount} passageWordCountLocked={passageWordCountLocked} onPassageWordCountChange={onPassageWordCountChange} keyboardSound={keyboardSound} onKeyboardSoundChange={onKeyboardSoundChange}/><fieldset className="mt-3 space-y-1.5"><legend className="mb-1 text-xs font-bold">Exam-hall extras</legend><label className={`flex items-center gap-2 rounded-lg bg-slate-50 p-2 text-xs font-bold text-slate-800 ${autoScroll ? "cursor-pointer" : "opacity-50"}`}><input type="checkbox" disabled={!autoScroll} checked={scrollByLine} onChange={(event) => changeScrollByLine(event.target.checked)}/><span>Auto Scroll line by line (current line stays at the top)</span></label><label className={`flex items-center gap-2 rounded-lg bg-slate-50 p-2 text-xs font-bold text-slate-800 ${rulesLocked ? "opacity-60" : "cursor-pointer"}`}><input type="checkbox" disabled={rulesLocked} checked={showErrors} onChange={(event) => setShowErrorsChoice(event.target.checked)}/><span>Highlight Errors (wrong letters red in the passage){rulesLocked && <span className="ml-1 text-red-600">Only for practice</span>}</span></label></fieldset></TypingSettingsPopup>}
      </div>
    </div></header>
    <section className="mx-auto min-h-0 w-full max-w-[1800px] flex-1 overflow-hidden p-2 sm:p-3" aria-label="Active typing workspace">
      <div className={`grid h-full min-h-0 overflow-hidden rounded-2xl border border-blue-300 bg-blue-100 shadow-xl ${preset.audioUrl || printoutMode ? "" : sideBySide ? "grid-cols-2 grid-rows-1" : "grid-rows-[minmax(0,1fr)_minmax(0,1fr)]"}`}>
        {/* Dictation tests never reach this component until dictationReady
            is true (see the DictationGate render branch above), so there is
            never a passage -- or the audio player -- to show here: the
            typing panel below is the only row, matching "a blank area where
            he can type" from the exam workflow this is modeling. */}
        {!preset.audioUrl && !printoutMode && <section className="relative flex min-h-0 flex-col bg-white" aria-labelledby="original-passage-title"><NameWatermark /><h2 id="original-passage-title" className="relative z-[2] shrink-0 border-b border-slate-200 bg-slate-800 px-4 py-2 text-sm font-black text-white">Original Passage</h2><div ref={passageRef} tabIndex={0} className="min-h-0 flex-1 p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 sm:p-5" style={{ fontFamily: typingFontFamily(fontPreferences, inputSystem.script, inputSystem.fontStack), fontSize: `${fontPreferences.originalSize}px`, lineHeight: `${Math.round(fontPreferences.originalSize * 1.7)}px`, overflowY: showScrollbar ? "auto" : "hidden" }} lang={inputSystem.language === "Hindi" ? "hi" : "en"}>{fontAvailable === true ? <p className="whitespace-pre-wrap text-justify text-slate-900">{showErrors ? <TypedWithErrors passage={passageUnits.slice(0, highlightStart)} typed={typedUnits}/> : passageUnits.slice(0, highlightStart).join("")}<span data-current-character>{settings.highlightMode !== "none" && activeText ? <mark className="rounded bg-yellow-300 px-0.5">{activeText}</mark> : activeText || "\u200b"}</span>{passageUnits.slice(Math.max(highlightStart + 1, highlightEnd)).join("")}</p> : <p role="alert" className="font-sans font-bold text-red-700">Kruti Dev 010 cannot be displayed until the licensed font asset is installed.</p>}</div></section>}
        <section className={`flex min-h-0 flex-col border-blue-300 bg-white ${sideBySide && !preset.audioUrl && !printoutMode ? "border-l-2" : "border-t-2"}`} aria-labelledby="typing-passage-title"><h2 id="typing-passage-title" className="shrink-0 border-b border-slate-200 bg-slate-800 px-4 py-2 text-sm font-black text-white">Type Here</h2><textarea disabled={fontAvailable !== true || paused} ref={textareaRef} autoFocus value={typedText} onChange={(event) => handleChange(event.target.value)} onKeyDown={keyDown} onBeforeInput={beforeInput} onClick={snapCursorToEnd} onPaste={(event) => { if (!adminPreview) event.preventDefault(); }} onDrop={(event) => { if (!adminPreview) event.preventDefault(); }} onCut={(event) => { const target = event.currentTarget; if (!allowed(target.selectionStart, target.selectionEnd, typedText.slice(0, target.selectionStart) + typedText.slice(target.selectionEnd))) event.preventDefault(); }} spellCheck={false} aria-label="Type Here" placeholder={printoutMode ? "Type here from the printed passage you downloaded -- it is not shown on screen in Printout Mode." : undefined} lang={inputSystem.language === "Hindi" ? "hi" : "en"} style={{ fontFamily: typingFontFamily(fontPreferences, inputSystem.script, inputSystem.fontStack), fontSize: `${fontPreferences.typingSize}px`, lineHeight: `${Math.round(fontPreferences.typingSize * 1.7)}px`, ...(hideTyping ? { color: "transparent", caretColor: "#0f172a" } : {}) }} className="min-h-0 w-full flex-1 resize-none overflow-y-auto p-4 outline-none focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:p-5"/>{spaceHint && <p role="status" className="flex-none bg-red-600 px-4 py-1.5 text-sm font-black text-white">{spaceHint}</p>}</section>
      </div>
    </section>
    {showPrintoutConfirm && <div role="presentation" className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/60 p-4" onMouseDown={() => setShowPrintoutConfirm(false)}><div role="dialog" aria-modal="true" aria-labelledby="printout-confirm-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}><h2 id="printout-confirm-title" className="text-lg font-black text-slate-900">Type from a printed copy?</h2><p className="mt-3 text-sm leading-6 text-slate-700">Use <strong>Print / PDF</strong> first to print this exact passage, or save it as a PDF from your browser&apos;s print dialog. Then keep the printout in front of you -- the on-screen passage will be hidden and you&apos;ll type into a blank area instead.</p><p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs font-bold text-amber-900">Make sure the printout matches this exact test -- typing from the wrong passage will score incorrectly.</p><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setShowPrintoutConfirm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50">Cancel</button><button type="button" onClick={() => { setPrintoutMode(true); setShowPrintoutConfirm(false); }} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white hover:bg-blue-800">Start Printout Mode</button></div></div></div>}
  </main>;
}


type SaveJob={kind:"managed";payload:Parameters<typeof recordManagedAttempt>[0]}|{kind:"practice";payload:PracticeAttemptPayload};
function SaveStatusBanner({state,onRetry,adminPreview=false}:{state:"saving"|"failed"|"stale"|"locked";onRetry:()=>void;adminPreview?:boolean}){
 // An admin's own preview is never saved as a student attempt (the account is not a student) -- say so plainly
 // instead of the red "access locked" warning meant for students.
 if(adminPreview&&state==="locked")return <p role="status" className="sticky top-0 z-50 bg-slate-700 px-4 py-2 text-center text-sm font-bold text-white print:hidden">Admin preview: results are not saved.</p>;
 if(state==="saving")return <p role="status" className="sticky top-0 z-50 bg-blue-700 px-4 py-2 text-center text-sm font-bold text-white print:hidden">Saving your result…</p>;
 return <div role="alert" className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 bg-red-700 px-4 py-3 text-center text-sm font-bold text-white print:hidden">
  {state==="locked"?<span>Your result is NOT saved: your account access is locked or your free test limit is used up. Contact your institute.</span>:state==="stale"
   ?<><span>Your result is NOT saved yet: the website was updated while this test was open. Refresh the page and it will be saved automatically.</span><button type="button" onClick={()=>window.location.reload()} className="rounded-lg bg-white px-3 py-1.5 font-black text-red-800">Refresh page</button></>
   :<><span>Your result is NOT saved. Check your internet connection (or sign in again in another tab), then try again.</span><button type="button" onClick={onRetry} className="rounded-lg bg-white px-3 py-1.5 font-black text-red-800">Try again</button></>}
 </div>;
}

// "Highlight Errors": the already-typed part of the passage, with every letter typed wrongly shown red/underlined.
function TypedWithErrors({ passage, typed }: { passage: string[]; typed: string[] }) {
  const runs: { text: string; wrong: boolean }[] = [];
  passage.forEach((unit, index) => {
    const wrong = typed[index] !== undefined && typed[index] !== unit;
    const last = runs[runs.length - 1];
    if (last && last.wrong === wrong) last.text += unit; else runs.push({ text: unit, wrong });
  });
  return <>{runs.map((run, index) => run.wrong ? <span key={index} className="rounded-sm bg-red-100 text-red-700 underline decoration-red-400">{run.text}</span> : <span key={index}>{run.text}</span>)}</>;
}

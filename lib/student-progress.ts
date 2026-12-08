import { sessionUser } from "@/lib/auth";
import "server-only";
import { createClient } from "@/lib/supabase/server";
import { mistakePairsFromResult, type MistakePair } from "@/lib/typing-error-patterns";
import { EMPTY_SPACING, spacingFromEntries, type SpacingEntry, type SpacingSummary } from "@/lib/spacing-mistakes";

// The signed-in student's recent typing and stenography results, cut down to what "My Improvement Plan"
// (/typing/improve) and the Speed Booster's "Fix My Mistakes" need: scores, how much of the passage was reached,
// and the wrongly typed words. Only these parts of each saved result are read, not the whole result.
// Word-by-word details are kept only for each student's latest 5 tests (migration 202610251900); older tests keep
// their score line (net WPM, accuracy, full / half mistakes), so they still count for speed, accuracy and mistake
// numbers (detailed: false) but give no wrong-word pairs and no steno "words not typed".

export type AttemptSummary = {
  id: string;
  title: string;
  language: "English" | "Hindi";
  stenography: boolean;
  inputSystemId: string;
  submittedAt: string;
  netWpm: number | null;
  accuracy: number | null;
  requiredWpm: number | null;
  requiredAccuracy: number | null;
  durationSeconds: number;
  passageWords: number; // words of the passage the result covers (correct + half + wrong + missing + not typed)
  notTyped: number; // words after the point where the student stopped
  missing: number;
  wrong: number;
  half: number;
  pairs: MistakePair[];
  missed: string[]; // passage words left out in the middle (not the untyped ending)
  detailed: boolean; // false = only the score line is kept (older than the latest 5 tests)
  spacing: SpacingSummary; // extra / missing spaces and broken words (lib/spacing-mistakes.ts)
  sampleWords: string[]; // up to 80 plain words of the passage, for the space drill
};

type Entry = SpacingEntry;
type Row = {
  id: string; submitted_at: string; title: string | null; language: string | null; mode: string | null; input: string | null;
  required_wpm: string | number | null; required_accuracy: string | number | null; duration: string | number | null;
  net: string | number | null; accuracy: string | number | null; entries: unknown;
  topNet: string | number | null; topAccuracy: string | number | null; fullErrors: string | number | null; halfErrors: string | number | null; passageWordCount: string | number | null;
};

const num = (value: unknown) => (value === null || value === undefined || value === "" ? null : Number(value));

/** The signed-in student's results, or (studentId, admin pages only -- the caller checks requireAdmin) another student's. */
export async function recentAttemptSummaries(limit = 20, studentId?: string): Promise<AttemptSummary[] | null> {
  try {
    const supabase = await createClient();
    const user = await sessionUser(supabase);
    if (!user) return null;
    const forStudent = studentId ?? user.id;
    const { data } = await supabase.from("test_attempts")
      .select("id,submitted_at,title:snapshot->>title,language:snapshot->>language,mode:snapshot->>mode,input:snapshot->>input_system_id,required_wpm:snapshot->>required_wpm,required_accuracy:snapshot->>required_accuracy,duration:snapshot->>duration_seconds,net:result->score->>netWpm,accuracy:result->score->>accuracy,entries:result->score->analysis->entries,topNet:result->>netWpm,topAccuracy:result->>accuracy,fullErrors:result->>fullErrors,halfErrors:result->>halfErrors,passageWordCount:result->>passageWordCount")
      .eq("student_id", forStudent).not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false }).limit(limit);
    return ((data ?? []) as unknown as Row[]).map((row): AttemptSummary | null => {
      const language = row.language === "Hindi" ? "Hindi" : "English";
      const base = {
        id: row.id, title: row.title ?? "Test", language, stenography: row.mode === "stenography", inputSystemId: row.input ?? "",
        submittedAt: row.submitted_at, netWpm: num(row.net) ?? num(row.topNet), accuracy: num(row.accuracy) ?? num(row.topAccuracy),
        requiredWpm: num(row.required_wpm), requiredAccuracy: num(row.required_accuracy), durationSeconds: num(row.duration) ?? 0,
      } as const;
      if (!Array.isArray(row.entries)) {
        if (base.netWpm === null && base.accuracy === null) return null;
        return { ...base, passageWords: num(row.passageWordCount) ?? 0, notTyped: 0, missing: 0, wrong: num(row.fullErrors) ?? 0, half: num(row.halfErrors) ?? 0, pairs: [], missed: [], detailed: false, spacing: EMPTY_SPACING, sampleWords: [] };
      }
      const entries = row.entries as Entry[];
      const count = (status: string) => entries.filter((entry) => entry.status === status).length;
      return {
        ...base,
        passageWords: entries.filter((entry) => entry.status !== "extra" && entry.status !== "repeated").length,
        notTyped: count("remaining"), missing: count("missing"), wrong: count("substituted"), half: count("half-error"),
        pairs: mistakePairsFromResult({ score: { analysis: { entries } } }, language),
        missed: entries.filter((entry) => entry.status === "missing" && entry.original?.trim()).map((entry) => entry.original!.trim()), detailed: true,
        spacing: spacingFromEntries(entries), sampleWords: [...new Set(entries.map((entry) => entry.original ?? "").filter((word) => /^[\p{L}\p{M}]+$/u.test(word)))].slice(0, 80),
      };
    }).filter((attempt): attempt is AttemptSummary => attempt !== null);
  } catch {
    return null;
  }
}

export type WeakWord = { language: "Hindi" | "English"; word: string; typed: string | null; rightDays: number; lastWrongAt: string | null };

/** Words from the Improvement Plan drill that are not strong yet (migration 202612071000): typed right on fewer than
 *  3 different days since last typed wrong. null when the migration is not applied yet. */
export async function weakWords(studentId?: string): Promise<WeakWord[] | null> {
  try {
    const supabase = await createClient();
    const user = await sessionUser(supabase);
    if (!user) return null;
    const { data, error } = await supabase.from("student_weak_words").select("language,word,typed,right_days,last_wrong_at")
      .eq("student_id", studentId ?? user.id).order("last_wrong_at", { ascending: false, nullsFirst: false }).limit(2000);
    if (error) return null;
    return (data ?? []).map((row) => ({ language: row.language === "Hindi" ? "Hindi" : "English", word: row.word, typed: row.typed, rightDays: row.right_days, lastWrongAt: row.last_wrong_at }));
  } catch {
    return null;
  }
}

/** Steno student (migration 202612061800): a Stenography plan, the admin's "Steno student" tick, or 3+ steno tests.
 *  null when the database can't tell (migration not applied yet). */
export async function isStenoStudent(studentId?: string): Promise<boolean | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("is_steno_student", studentId ? { p_student_id: studentId } : {});
    return error ? null : data === true;
  } catch {
    return null;
  }
}

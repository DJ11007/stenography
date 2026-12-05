import "server-only";
import { createClient } from "@/lib/supabase/server";
import { mistakePairsFromResult, type MistakePair } from "@/lib/typing-error-patterns";

// The signed-in student's recent typing and stenography results, cut down to what "My Improvement Plan"
// (/typing/improve) and the Speed Booster's "Fix My Mistakes" need: scores, how much of the passage was reached,
// and the wrongly typed words. Only these parts of each saved result are read, not the whole result.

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
};

type Entry = { status?: string };
type Row = {
  id: string; submitted_at: string; title: string | null; language: string | null; mode: string | null; input: string | null;
  required_wpm: string | number | null; required_accuracy: string | number | null; duration: string | number | null;
  net: string | number | null; accuracy: string | number | null; entries: unknown;
};

const num = (value: unknown) => (value === null || value === undefined || value === "" ? null : Number(value));

/** The signed-in student's results, or (studentId, admin pages only -- the caller checks requireAdmin) another student's. */
export async function recentAttemptSummaries(limit = 20, studentId?: string): Promise<AttemptSummary[] | null> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const forStudent = studentId ?? user.id;
    const { data } = await supabase.from("test_attempts")
      .select("id,submitted_at,title:snapshot->>title,language:snapshot->>language,mode:snapshot->>mode,input:snapshot->>input_system_id,required_wpm:snapshot->>required_wpm,required_accuracy:snapshot->>required_accuracy,duration:snapshot->>duration_seconds,net:result->score->>netWpm,accuracy:result->score->>accuracy,entries:result->score->analysis->entries")
      .eq("student_id", forStudent).not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false }).limit(limit);
    return ((data ?? []) as unknown as Row[]).filter((row) => Array.isArray(row.entries)).map((row) => {
      const entries = row.entries as Entry[];
      const count = (status: string) => entries.filter((entry) => entry.status === status).length;
      const language = row.language === "Hindi" ? "Hindi" : "English";
      return {
        id: row.id, title: row.title ?? "Test", language, stenography: row.mode === "stenography", inputSystemId: row.input ?? "",
        submittedAt: row.submitted_at, netWpm: num(row.net), accuracy: num(row.accuracy), requiredWpm: num(row.required_wpm), requiredAccuracy: num(row.required_accuracy),
        durationSeconds: num(row.duration) ?? 0,
        passageWords: entries.filter((entry) => entry.status !== "extra" && entry.status !== "repeated").length,
        notTyped: count("remaining"), missing: count("missing"), wrong: count("substituted"), half: count("half-error"),
        pairs: mistakePairsFromResult({ score: { analysis: { entries } } }, language),
      };
    });
  } catch {
    return null;
  }
}

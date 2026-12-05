import type { Metadata } from "next";
import { TypingBrandHeader } from "../_components/typing-brand";
import { SpeedBoosterClient } from "./speed-booster";
import { createClient } from "@/lib/supabase/server";
import { mistakePairsFromResult, type MistakePair } from "@/lib/typing-error-patterns";

export const metadata: Metadata = { title: "Speed Booster" };

// The signed-in student's word mistakes from their last 15 English typing tests, for the "Fix My Mistakes" tab.
// Only the mistake list of each result is read (score.analysis.entries), not the whole saved result.
async function recentEnglishMistakes(): Promise<{ pairs: MistakePair[]; tests: number } | null> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;
    const { data } = await supabase.from("test_attempts")
      .select("entries:result->score->analysis->entries")
      .eq("student_id", user.id).eq("snapshot->>language", "English").not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false }).limit(15);
    const rows = (data ?? []) as { entries: unknown }[];
    const pairs = rows.flatMap((row) => mistakePairsFromResult({ score: { analysis: { entries: row.entries } } }));
    return { pairs, tests: rows.filter((row) => Array.isArray(row.entries)).length };
  } catch {
    return null;
  }
}

export default async function SpeedBoosterPage() {
  const mistakes = await recentEnglishMistakes();
  return <main className="min-h-screen bg-slate-100 text-slate-900">
    <TypingBrandHeader backHref="/typing" backLabel="Typing Hub" />
    <section className="mx-auto max-w-7xl px-4 py-8">
      <p className="text-sm font-bold uppercase tracking-widest text-blue-600">English and Hindi typing</p>
      <h1 className="mt-1 text-3xl font-black">Speed Booster: break your speed plateau</h1>
      <p className="mt-2 max-w-3xl leading-7 text-slate-600">Stuck at 35-40 WPM? Typing more of the same way will not move you -- you need to change how you practise. Check your technique, then follow the daily plan with burst training, common words, weak keys and rhythm drills -- in English, and in Hindi (Unicode / Remington GAIL or Kruti Dev) with matra, half-letter and joined-letter drills. Too many half mistakes ("and" typed "nad")? Open <strong>Fix My Mistakes</strong>: it reads your own recent tests.</p>
      <SpeedBoosterClient mistakes={mistakes} />
    </section>
  </main>;
}

import type { Metadata } from "next";
import Link from "next/link";
import { TypingBrandHeader } from "../_components/typing-brand";
import { SpeedBoosterClient } from "./speed-booster";
import { recentAttemptSummaries } from "@/lib/student-progress";

export const metadata: Metadata = { title: "Speed Booster" };

export default async function SpeedBoosterPage() {
  // The signed-in student's word mistakes from their recent tests (typing and stenography), for "Fix My Mistakes".
  const attempts = await recentAttemptSummaries(20);
  const byLanguage = (language: "English" | "Hindi") => {
    const list = (attempts ?? []).filter((attempt) => attempt.language === language && attempt.detailed).slice(0, 15);
    return { pairs: list.flatMap((attempt) => attempt.pairs), tests: list.length };
  };
  const mistakes = attempts ? { English: byLanguage("English"), Hindi: byLanguage("Hindi") } : null;
  return <main className="min-h-screen bg-slate-100 text-slate-900">
    <TypingBrandHeader backHref="/typing" backLabel="Typing Hub" />
    <section className="mx-auto max-w-7xl px-4 py-8">
      <p className="text-sm font-bold uppercase tracking-widest text-blue-600">English and Hindi typing</p>
      <h1 className="mt-1 text-3xl font-black">Speed Booster: break your speed plateau</h1>
      <p className="mt-2 max-w-3xl leading-7 text-slate-600">Stuck at 35-40 WPM? Typing more of the same way will not move you -- you need to change how you practise. Check your technique, then follow the daily plan with burst training, common words, weak keys and rhythm drills -- in English, and in Hindi (Unicode / Remington GAIL or Kruti Dev) with matra, half-letter and joined-letter drills. Too many half mistakes (&ldquo;and&rdquo; typed &ldquo;nad&rdquo;, है typed हे)? Open <strong>Fix My Mistakes</strong>: it reads your own recent tests. Your full plan from all your results: <Link href="/typing/improve" className="font-bold text-blue-700 underline">My Improvement Plan</Link>.</p>
      <SpeedBoosterClient mistakes={mistakes} />
    </section>
  </main>;
}

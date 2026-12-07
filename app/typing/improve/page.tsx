import type { Metadata } from "next";
import { TypingBrandHeader } from "../_components/typing-brand";
import { isStenoStudent, recentAttemptSummaries, weakWords } from "@/lib/student-progress";
import { ImprovePlan } from "./improve-plan";
import { studentJourney } from "@/lib/student-journey";
import { ProgressReport } from "./progress-report";
import { ProgressGraph } from "./progress-graph";

export const metadata: Metadata = { title: "My Improvement Plan", robots: { index: false, follow: false } };

export default async function ImprovePage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const [attempts, journey, steno, weak] = await Promise.all([recentAttemptSummaries(80), studentJourney(), isStenoStudent(), weakWords()]);
  // Steno parts only for steno students; until migration 202612061800 is applied: 3+ steno tests.
  const stenoStudent = steno ?? (journey?.totals.steno ?? 0) >= 3;
  return <main className="min-h-screen bg-slate-100 text-slate-900">
    <TypingBrandHeader backHref="/typing" backLabel="Typing Hub" />
    <section className="mx-auto max-w-7xl px-4 py-8">
      <p className="text-sm font-bold uppercase tracking-widest text-blue-600">{stenoStudent ? "Typing and stenography" : "Typing"}</p>
      <h1 className="mt-1 text-3xl font-black">My Improvement Plan <span className="text-xl font-bold text-slate-500">/ मेरी सुधार योजना</span></h1>
      <p className="mt-2 max-w-3xl leading-7 text-slate-600">Every word you typed wrong or missed in your last practice day, to drill again and again until all are right -- with your full record from the day you joined and your progress graph.</p>
      <ProgressReport report={journey} showSteno={stenoStudent} />
      <ImprovePlan attempts={attempts} initialLanguage={lang === "hi" || lang === "Hindi" ? "Hindi" : lang === "en" || lang === "English" ? "English" : null} stenoStudent={stenoStudent} weakWords={weak} canRecord />
      <ProgressGraph report={journey} showSteno={stenoStudent} />
    </section>
  </main>;
}

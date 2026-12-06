import type { Metadata } from "next";
import { TypingBrandHeader } from "../_components/typing-brand";
import { recentAttemptSummaries } from "@/lib/student-progress";
import { ImprovePlan } from "./improve-plan";
import { studentJourney } from "@/lib/student-journey";
import { ProgressReport } from "./progress-report";

export const metadata: Metadata = { title: "My Improvement Plan", robots: { index: false, follow: false } };

export default async function ImprovePage({ searchParams }: { searchParams: Promise<{ lang?: string }> }) {
  const { lang } = await searchParams;
  const [attempts, journey] = await Promise.all([recentAttemptSummaries(25), studentJourney()]);
  return <main className="min-h-screen bg-slate-100 text-slate-900">
    <TypingBrandHeader backHref="/typing" backLabel="Typing Hub" />
    <section className="mx-auto max-w-7xl px-4 py-8">
      <p className="text-sm font-bold uppercase tracking-widest text-blue-600">Typing and stenography</p>
      <h1 className="mt-1 text-3xl font-black">My Improvement Plan <span className="text-xl font-bold text-slate-500">/ मेरी सुधार योजना</span></h1>
      <p className="mt-2 max-w-3xl leading-7 text-slate-600">Made from your own recent results: what holds your marks back most, what to do about it, and drills of the exact words you typed wrong. It updates after every test, with your full record from the day you joined.</p>
      <ProgressReport report={journey} />
      <ImprovePlan attempts={attempts} initialLanguage={lang === "hi" || lang === "Hindi" ? "Hindi" : lang === "en" || lang === "English" ? "English" : null} />
    </section>
  </main>;
}

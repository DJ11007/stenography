import type { Metadata } from "next";
import { BackButton } from "../../../../_components/back-button";
import { ImprovePlan } from "../../../../typing/improve/improve-plan";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { recentAttemptSummaries } from "@/lib/student-progress";
import { studentJourney } from "@/lib/student-journey";
import { ProgressReport } from "../../../../typing/improve/progress-report";

export const metadata: Metadata = { title: "Improvement Plan | Admin", robots: { index: false, follow: false } };

// The same "My Improvement Plan" a student sees at /typing/improve, for the teacher to check and show (owner, 5 Dec 2026).
export default async function AdminStudentPlanPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lang?: string }> }) {
  await requireAdmin();
  const [{ id }, { lang }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const [{ data: student }, attempts, journey] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", id).maybeSingle(),
    recentAttemptSummaries(25, id),
    studentJourney(id),
  ]);
  return <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
    <div className="mx-auto max-w-7xl">
      <BackButton href={`/admin/students/${id}`} label={student?.full_name || "Student"} />
      <p className="mt-4 text-sm font-bold uppercase tracking-widest text-purple-700">Admin view · the plan this student sees</p>
      <h1 className="mt-1 text-3xl font-black">Improvement Plan: {student?.full_name || "(no name)"}</h1>
      <p className="mt-2 max-w-3xl leading-7 text-slate-600">Made from the student&apos;s recent results. The student sees the same page at Typing Hub → My Improvement Plan (and from every result).</p>
      <ProgressReport report={journey} studentView={false} />
      <ImprovePlan attempts={attempts} initialLanguage={lang === "hi" ? "Hindi" : lang === "en" ? "English" : null} />
    </div>
  </main>;
}

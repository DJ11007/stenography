import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StartTestButton } from "@/app/_components/start-test-button";
import { requireUser } from "@/lib/auth";
import { formatIST } from "@/lib/format-datetime";
import { examLengthSeconds, weakestPart } from "@/lib/live-exam";
import { createClient } from "@/lib/supabase/server";
import { startHybridPractice } from "./actions";

export const metadata: Metadata = { title: "Hybrid Practice", robots: { index: false, follow: false } };

type Section = { id: string; seq: number; label: string; max_marks: number; duration_seconds: number; gap_after_seconds: number };
type ExamRow = { id: string; title: string; starts_at: string; available_until: string | null; created_at: string; practice_of: string | null; live_exam_sections: Section[] };
const round = (value: number) => Math.round(value * 100) / 100;

// Hybrid practice (B27 a, 5 Dec 2026): every RSMSSB live exam that has closed can be taken again as practice — all four
// parts in one sitting, in the exam's order, as often as the student likes — with the student's own past tries below.
export default async function HybridPracticePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser();
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile) redirect("/login");
  const columns = "id,title,starts_at,available_until,created_at,practice_of,live_exam_sections(id,seq,label,max_marks,duration_seconds,gap_after_seconds)";
  const [{ data: sourceRows }, { data: tryRows }] = await Promise.all([
    supabase.from("live_exams").select(columns).eq("status", "published").eq("pattern", "rsmssb-ldc").is("practice_student_id", null).order("starts_at", { ascending: false }),
    supabase.from("live_exams").select(columns).eq("practice_student_id", user.id).order("created_at", { ascending: false }).limit(30),
  ]);
  const now = new Date().getTime();
  const closedAt = (exam: ExamRow) => exam.available_until ? Date.parse(exam.available_until) : Date.parse(exam.starts_at) + 86400000;
  const papers = ((sourceRows ?? []) as ExamRow[]).filter((exam) => exam.live_exam_sections.length > 0 && closedAt(exam) <= now);
  const tries = (tryRows ?? []) as ExamRow[];
  const { data: markRows } = tries.length
    ? await supabase.from("live_exam_section_attempts").select("exam_id,section_id,marks").in("exam_id", tries.map((exam) => exam.id))
    : { data: [] };
  const marks = new Map((markRows ?? []).map((row) => [row.section_id as string, row.marks === null ? null : Number(row.marks)]));
  const sourceTitle = new Map(((sourceRows ?? []) as ExamRow[]).map((exam) => [exam.id, exam.title]));
  const triesOf = new Map<string, number>();
  for (const attempt of tries) if (attempt.practice_of) triesOf.set(attempt.practice_of, (triesOf.get(attempt.practice_of) ?? 0) + 1);

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/live-exam" className="text-sm font-bold text-slate-600 hover:text-slate-900">← Live Exam</Link>
        <h1 className="mt-3 text-3xl font-black text-slate-950">Hybrid Practice <span className="text-lg font-bold text-slate-500">/ पूरा पेपर एक साथ</span></h1>
        <p className="mt-1 text-slate-600">The full RSMSSB LDC paper in one sitting, exactly like the Live Exam: Hindi typing, English typing, Word and Excel, 25 marks each, 100 in total. Every Live Exam that has closed is here. Take any paper as many times as you like; your result shows at once, with your weakest part.</p>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p>}

        {tries.length > 0 && <>
          <h2 className="mt-8 text-lg font-black text-slate-800">Your tries</h2>
          <ul className="mt-3 grid gap-2">
            {tries.map((attempt) => {
              const parts = [...attempt.live_exam_sections].sort((a, b) => a.seq - b.seq).map((section) => ({ label: section.label, maxMarks: Number(section.max_marks), marks: marks.get(section.id) }));
              const taken = parts.filter((part) => part.marks !== undefined).length;
              const total = parts.reduce((sum, part) => sum + (part.marks ?? 0), 0);
              const totalMax = parts.reduce((sum, part) => sum + part.maxMarks, 0);
              const weak = taken === parts.length ? weakestPart(parts) : null;
              return (
                <li key={attempt.id} className="rounded-xl bg-white px-4 py-3 text-sm shadow-sm">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <Link href={`/live-exam/${attempt.id}`} className="font-black text-slate-900 hover:underline">{sourceTitle.get(attempt.practice_of ?? "") ?? attempt.title.replace(/^Practice: /, "")}</Link>
                    <span className="text-slate-500">{formatIST(attempt.created_at)}</span>
                    <span className="ml-auto font-black text-[#0b2e59]">{taken ? `${round(total)} / ${round(totalMax)}` : "Not finished"}</span>
                  </div>
                  {taken > 0 && <p className="mt-1 text-slate-600">{parts.map((part) => `${part.label} ${part.marks === undefined ? "—" : part.marks === null ? "…" : round(part.marks)}`).join(" · ")}</p>}
                  {weak && <p className="mt-1 font-bold text-amber-700">Weakest part: {weak.label} — practise it more.</p>}
                </li>
              );
            })}
          </ul>
        </>}

        <h2 className="mt-8 text-lg font-black text-slate-800">Papers ({papers.length})</h2>
        <ul className="mt-3 grid gap-3">
          {!papers.length && <li className="rounded-2xl bg-white p-6 text-slate-600 shadow-sm">No paper yet: a Live Exam comes here after it closes.</li>}
          {papers.map((paper) => {
            const minutes = Math.round(examLengthSeconds(paper.live_exam_sections.map((s) => ({ durationSeconds: s.duration_seconds, gapAfterSeconds: s.gap_after_seconds }))) / 60);
            const count = triesOf.get(paper.id) ?? 0;
            return (
              <li key={paper.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm">
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-black text-slate-900">{paper.title}</p>
                  <p className="text-sm text-slate-600">{[...paper.live_exam_sections].sort((a, b) => a.seq - b.seq).map((s) => s.label).join(" → ")} · {minutes} minutes{count ? ` · tried ${count} time${count === 1 ? "" : "s"}` : ""}</p>
                </div>
                <form action={startHybridPractice}>
                  <input type="hidden" name="examId" value={paper.id} />
                  <StartTestButton label={count ? "Practise again →" : "Start practice →"} className="rounded-xl bg-[#0b2e59] px-5 py-3 font-black text-white hover:bg-[#123f78] disabled:cursor-wait disabled:bg-slate-400" />
                </form>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}

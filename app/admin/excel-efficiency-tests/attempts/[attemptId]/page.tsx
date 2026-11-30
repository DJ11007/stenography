import { notFound } from "next/navigation";
import { BackButton } from "@/app/_components/back-button";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { StructuredSheetViewer, sheetSummary } from "@/components/excel-efficiency/structured-sheet-viewer";
import { QuestionContent } from "@/components/efficiency/question-content";
import { GradingForm } from "./grading-form";
import { MarkReasons } from "@/components/efficiency/mark-reasons";
import type { QuestionReasons } from "@/lib/mark-reasons";

export default async function AttemptGradingPage({ params, searchParams }: { params: Promise<{ attemptId: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const { attemptId } = await params;
  const query = await searchParams;
  const supabase = await createClient();
  const { data: attempt } = await supabase.from("excel_efficiency_attempts").select("id,student_id,version_id,status,selected_duration_seconds,submitted_at,original_document_snapshot,final_document_snapshot,evaluation_status,overall_teacher_feedback,private_teacher_note,result").eq("id", attemptId).maybeSingle();
  if (!attempt) notFound();
  const [{ data: profile }, { data: version }, { data: scores }] = await Promise.all([
    supabase.from("profiles").select("full_name,email").eq("id", attempt.student_id).maybeSingle(),
    supabase.from("excel_efficiency_versions").select("title,language,maximum_marks,passing_marks").eq("id", attempt.version_id).single(),
    supabase.from("excel_efficiency_question_scores").select("question_id,question_number,maximum_marks,awarded_marks,teacher_comment,graded_by").eq("attempt_id", attemptId).order("question_number"),
  ]);
  const questionIds = (scores ?? []).map((score) => score.question_id);
  const { data: questions } = questionIds.length ? await supabase.from("excel_efficiency_questions").select("id,instruction,display_order").in("id", questionIds) : { data: [] };
  const questionMap = new Map((questions ?? []).map((question) => [question.id, question]));
  const rows = (scores ?? []).map((score) => ({ questionId: score.question_id, number: score.question_number, instruction: questionMap.get(score.question_id)?.instruction ?? null, maximum: Number(score.maximum_marks), awarded: score.awarded_marks == null ? null : Number(score.awarded_marks), feedback: score.teacher_comment, autoGraded: score.awarded_marks != null && score.graded_by == null }));
  const published = attempt.evaluation_status === "published" || Boolean(attempt.result);
  const { data: reasonData } = published ? await supabase.rpc("excel_efficiency_mark_reasons", { p_attempt_id: attemptId }) : { data: null };
  const reasons = Array.isArray(reasonData) ? new Map((reasonData as QuestionReasons[]).map((item) => [item.number, item])) : null;
  const beforeSummary = sheetSummary(attempt.original_document_snapshot), afterSummary = sheetSummary(attempt.final_document_snapshot);
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="mx-auto max-w-6xl">
        <BackButton href="/admin/excel-efficiency-tests" label="Excel Efficiency tests" />
        <header className="mt-4 rounded-3xl bg-gradient-to-r from-slate-950 to-emerald-900 p-7 text-white">
          <p className="text-xs font-black uppercase tracking-wider text-emerald-300">Teacher evaluation</p>
          <h1 className="mt-2 text-3xl font-black">{version?.title ?? "Excel Efficiency attempt"}</h1>
          <p className="mt-2 text-slate-300">{profile?.full_name || profile?.email || "Student"} · {version?.language} · {Math.round(attempt.selected_duration_seconds / 60)} minutes · submitted {date(attempt.submitted_at)}</p>
        </header>
        {query.error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 font-bold text-red-800">{query.error}</p>}
        {query.saved && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 font-bold text-green-800">Grading draft saved. Students cannot see draft marks.</p>}
        {query.published && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 font-bold text-green-800">Result published successfully.</p>}
        <section className="mt-6 grid gap-5 lg:grid-cols-2">
          <StructuredSheetViewer document={attempt.original_document_snapshot} label="Immutable original spreadsheet" />
          <StructuredSheetViewer document={attempt.final_document_snapshot} label="Final submitted spreadsheet" />
        </section>
        <section className="mt-5 rounded-2xl border bg-white p-5">
          <h2 className="font-black">Practical comparison</h2>
          <p className="mt-2 text-sm text-slate-600">Populated cells changed from {beforeSummary.populatedCells} to {afterSummary.populatedCells}. Values, formulas and formatting are preserved in the side-by-side read-only views above.</p>
        </section>
        <section className="mt-7">
          <h2 className="text-2xl font-black">Question grading</h2>
          {published ? (
            <Published rows={rows} result={attempt.result} reasons={reasons} />
          ) : attempt.status !== "submitted" ? (
            <p className="mt-3 rounded-xl bg-amber-50 p-4 font-bold text-amber-900">This attempt has not been submitted and cannot be graded.</p>
          ) : (
            <div className="mt-4"><GradingForm attemptId={attemptId} scores={rows} maximum={Number(version?.maximum_marks ?? 0)} passing={version?.passing_marks == null ? null : Number(version.passing_marks)} overallFeedback={attempt.overall_teacher_feedback} privateNote={attempt.private_teacher_note} /></div>
          )}
        </section>
      </div>
    </main>
  );
}
function Published({ rows, result, reasons }: { reasons: Map<number, QuestionReasons> | null; rows: Array<{ number: number; instruction: string | null; maximum: number; awarded: number | null; feedback: string | null }>; result: unknown }) {
  return (
    <div className="mt-4 space-y-3">
      <p className="rounded-xl bg-green-50 p-4 font-bold text-green-900">Published results are locked. No silent revision is available.</p>
      {rows.map((row) => <article key={row.number} className="rounded-xl border bg-white p-4"><p className="font-black">Q{row.number}.</p><QuestionContent className="mt-1" text={row.instruction} /><MarkReasons kind="excel" reasons={reasons?.get(row.number)} /><p className="mt-2 text-sm">{row.awarded == null ? "Not graded" : `${row.awarded} / ${row.maximum}`} {row.feedback && `· ${row.feedback}`}</p></article>)}
      <pre className="overflow-auto rounded-xl bg-slate-950 p-4 text-xs text-white">{JSON.stringify(result, null, 2)}</pre>
    </div>
  );
}
function date(value: string | null) { return value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value)) : "not available"; }

import type { Metadata } from "next";
import { formatIST } from "@/lib/format-datetime";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BackButton } from "../../../../_components/back-button";
import { QuestionContent } from "@/components/efficiency/question-content";
import { SolutionLinkBox, type SolutionStatus } from "@/components/efficiency/paper-solution";
import { QuestionAttemptSummary, type QuestionAttemptState } from "@/components/efficiency/question-attempt-summary";
import { MarkReasons, MarkReasonsLater } from "@/components/efficiency/mark-reasons";
import type { QuestionReasons } from "@/lib/mark-reasons";

export const metadata: Metadata = { title: "Excel Efficiency Result" };
type ResultQuestion = { number: number; instruction: string | null; section: string | null; maximumMarks: number; awardedMarks: number | null; partScores?: { label: string; awarded: number; maximum: number }[] | null; feedback: string | null; gradingStatus: string };
type AttemptResult = { title: string; language: string; status: "pending" | "published"; submittedAt: string | null; resultsAt?: string | null; evaluatedAt: string | null; maximumMarks: number; marksObtained: number | null; percentage: number | null; passingMarks: number | null; passed: boolean | null; overallFeedback: string | null; questions: ResultQuestion[] };

export default async function ExcelEfficiencyResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  await requireStudent();
  const { attemptId } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_excel_efficiency_attempt_result", { p_attempt_id: attemptId });
  if (error || !data) notFound();
  const result = data as AttemptResult;
  // Paper solution (migration 202610261000): offered once the result is published and the live window is closed.
  const { data: solutionStatus } = await supabase.rpc("excel_efficiency_solution_status", { p_attempt_id: attemptId });
  const solution = (solutionStatus ?? {}) as SolutionStatus;
  // Correct / attempted / not attempted per question (migration 202611071300); no circles when it is not there yet.
  const { data: attemptStates } = await supabase.rpc("excel_efficiency_attempt_question_states", { p_attempt_id: attemptId });
  const states = Array.isArray(attemptStates) ? (attemptStates as QuestionAttemptState[]) : null;
  const catalogue = `/typing/excel-efficiency/${result.language.toLowerCase() === "hindi" ? "hindi" : "english"}`;
  // "Try again": a new attempt of the same test, from its instructions page. Not for a live exam attempt (one attempt only).
  const { data: own } = await supabase.from("excel_efficiency_attempts").select("test_id,is_live_attempt").eq("id", attemptId).maybeSingle();
  const retryHref = own?.test_id && !own.is_live_attempt ? `${catalogue}/${own.test_id}/instructions` : null;
  // "Why marks were cut" (migration 202611300170): null while a live exam using this attempt is still open; an error
  // (the migration not run yet) shows nothing.
  const { data: reasonData, error: reasonError } = result.status === "published" ? await supabase.rpc("excel_efficiency_mark_reasons", { p_attempt_id: attemptId }) : { data: null, error: null };
  const reasons = Array.isArray(reasonData) ? new Map((reasonData as QuestionReasons[]).map((item) => [item.number, item])) : null;
  const reasonsLater = result.status === "published" && !reasonError && reasonData === null && result.questions.some((q) => q.awardedMarks != null && q.awardedMarks < q.maximumMarks);
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10 print:bg-white print:p-0">
      <section className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl print:max-w-none print:rounded-none print:shadow-none">
        <header className="bg-gradient-to-r from-slate-950 to-emerald-900 p-7 text-white print:bg-white print:p-0 print:text-black">
          <BackButton href={catalogue} label="Test catalogue" dark className="print:hidden" />
          <p className="mt-3 text-xs font-black uppercase tracking-[.2em] text-emerald-300 print:text-slate-600">Excel Efficiency evaluation</p>
          <h1 className="mt-2 text-3xl font-black">{result.status === "published" ? "Test result" : "Test submitted successfully"}</h1>
          <p className="mt-2 text-slate-300 print:text-slate-700">{result.title}</p>
        </header>
        <div className="p-6 sm:p-8 print:p-0 print:pt-5"><Published result={result} catalogue={catalogue} attemptId={attemptId} solution={solution} states={states} retryHref={retryHref} reasons={reasons} reasonsLater={reasonsLater} /></div>
      </section>
    </main>
  );
}

function Published({ result, catalogue, attemptId, solution, states, retryHref, reasons, reasonsLater }: { result: AttemptResult; catalogue: string; attemptId: string; solution: SolutionStatus; states: QuestionAttemptState[] | null; retryHref: string | null; reasons: Map<number, QuestionReasons> | null; reasonsLater: boolean }) {
  const groups = groupBySection(result.questions);
  const sectioned = groups.length > 1 || groups[0]?.section != null;
  const grandMaxTotal = result.questions.reduce((sum, q) => sum + q.maximumMarks, 0);
  const allGraded = result.questions.every((q) => q.awardedMarks != null);
  const grandAwardedTotal = allGraded ? result.questions.reduce((sum, q) => sum + (q.awardedMarks ?? 0), 0) : null;
  return (
    <div>
      {result.status !== "published" && <p role="status" className="mb-5 rounded-xl bg-amber-50 p-4 text-sm font-bold text-amber-900">{result.resultsAt ? `Submitted. Your spreadsheet is safely submitted and cannot be edited again. Your result will be shown at ${formatIST(result.resultsAt)} — open this page again then.` : "Submitted — evaluation pending. Your spreadsheet is safely submitted and cannot be edited again. Marks below show \"Not graded\" until your teacher publishes the evaluation."}</p>}
      <h2 className="text-center text-xl font-black uppercase tracking-wide text-slate-500">Result Summary</h2>
      <table className="mx-auto mt-4 w-full max-w-md border-collapse overflow-hidden rounded-xl border text-sm shadow-sm"><tbody>
        <tr className="border-b"><td className="bg-slate-50 p-3 font-bold">Maximum Marks</td><td className="p-3 font-black">{result.maximumMarks}</td></tr>
        <tr className="border-b"><td className="bg-slate-50 p-3 font-bold">Marks Obtained</td><td className="p-3 font-black">{result.marksObtained == null ? "Not graded" : result.marksObtained}</td></tr>
        <tr><td className="bg-slate-50 p-3 font-bold">Your Score</td><td className="p-3 font-black">{result.percentage == null ? "Not graded" : `${result.percentage}%`}</td></tr>
      </tbody></table>
      {result.percentage != null && <div className="mx-auto mt-5 max-w-md"><div className="h-3 w-full overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-700" style={{ width: `${Math.max(0, Math.min(100, result.percentage))}%` }} /></div></div>}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Result" value={result.status !== "published" ? "Pending" : result.passingMarks == null ? "No pass mark configured" : result.passed ? "Pass" : "Fail"} /><Metric label="Evaluation status" value={result.status === "published" ? "Published" : "Pending"} /><Metric label="Submitted" value={date(result.submittedAt)} /><Metric label="Evaluated" value={date(result.evaluatedAt)} /></div>
      {result.overallFeedback && <section className="mt-6 rounded-2xl bg-emerald-50 p-5"><h2 className="font-black">Teacher feedback</h2><p className="mt-2 whitespace-pre-wrap text-slate-700">{result.overallFeedback}</p></section>}
      <QuestionAttemptSummary states={states} />
      <h2 className="mt-8 text-center text-xl font-black uppercase tracking-wide text-slate-500">Detailed Result</h2>
      {reasonsLater && <MarkReasonsLater />}
      <div className="mt-4 overflow-x-auto"><table className="w-full border-collapse text-left text-sm"><thead><tr className="bg-slate-100"><th className="p-3">S.No.</th><th className="p-3">Question instruction</th><th className="p-3">Maximum marks</th><th className="p-3">Marks obtained</th><th className="p-3">Teacher feedback</th></tr></thead><tbody>{groups.map((group, index) => <SectionRows key={index} group={group} sectioned={sectioned} reasons={reasons} />)}<tr className="border-t-2 border-slate-400 bg-slate-100 font-black"><td className="p-3" colSpan={2}>Grand Total</td><td className="p-3">{grandMaxTotal}</td><td className="p-3">{grandAwardedTotal == null ? "Not graded" : grandAwardedTotal}</td><td className="p-3" /></tr></tbody></table></div>
      <SolutionLinkBox status={solution} href={`/typing/excel-efficiency/results/${attemptId}/solution`} />
      <div className="mt-7 flex flex-wrap gap-3"><Link href={`/typing/excel-efficiency/results/${attemptId}/document`} className="print:hidden rounded-xl bg-emerald-700 px-5 py-3 font-black text-white">View your answer</Link>{retryHref &&<Link href={retryHref} className="print:hidden rounded-xl bg-amber-500 px-5 py-3 font-black text-white hover:bg-amber-600">↻ Try again</Link>}<Link href={catalogue} className="rounded-xl bg-emerald-700 px-5 py-3 font-black text-white">Return to test catalogue</Link></div>
    </div>
  );
}
function groupBySection(questions: ResultQuestion[]) { const groups: { section: string | null; questions: ResultQuestion[] }[] = []; for (const question of questions) { const last = groups.at(-1); if (last && last.section === (question.section ?? null)) last.questions.push(question); else groups.push({ section: question.section ?? null, questions: [question] }); } return groups; }
function SectionRows({ group, sectioned, reasons }: { group: { section: string | null; questions: ResultQuestion[] }; sectioned: boolean; reasons: Map<number, QuestionReasons> | null }) { const maxTotal = group.questions.reduce((sum, q) => sum + q.maximumMarks, 0); const graded = group.questions.every((q) => q.awardedMarks != null); const awardedTotal = graded ? group.questions.reduce((sum, q) => sum + (q.awardedMarks ?? 0), 0) : null; return <>{sectioned && group.section && <tr className="bg-slate-50"><td colSpan={5} className="p-2 text-xs font-black uppercase tracking-wide text-slate-500">{group.section}</td></tr>}{group.questions.map((question) => <tr key={question.number} className="border-b align-top"><td className="p-3 font-black">{question.number}</td><td className="p-3"><QuestionContent text={question.instruction}/><MarkReasons kind="excel" reasons={reasons?.get(question.number)} /></td><td className="p-3">{question.maximumMarks}</td><td className="p-3 font-black">{question.awardedMarks == null ? "Not graded" : question.awardedMarks}{question.partScores?.length ? <ul aria-label={`Question ${question.number} marks by part`} className="mt-1 space-y-0.5 text-xs font-semibold">{question.partScores.map((part) => <li key={part.label} className={part.awarded >= part.maximum ? "text-emerald-700" : part.awarded > 0 ? "text-amber-700" : "text-rose-700"}>({part.label}) {part.awarded} / {part.maximum}</li>)}</ul> : null}</td><td className="p-3 whitespace-pre-wrap text-slate-600">{question.feedback || "—"}</td></tr>)}{sectioned && group.section && <tr className="border-b bg-slate-50 font-black"><td className="p-3" colSpan={2}>Section subtotal</td><td className="p-3">{maxTotal}</td><td className="p-3">{awardedTotal == null ? "Not graded" : awardedTotal}</td><td className="p-3" /></tr>}</>; }
function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-xl border bg-slate-50 p-4"><dt className="text-xs font-black uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-1 font-black text-slate-950">{value}</dd></div>; }
function date(value: string | null) { return value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value)) : "Unavailable"; }

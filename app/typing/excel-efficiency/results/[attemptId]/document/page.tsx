import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { QuestionReasons } from "@/lib/mark-reasons";
import { ExcelAnswerReview, type ExcelAnswerSnapshot } from "./answer-review";

export const metadata: Metadata = { title: "Your Answer | Excel Efficiency" };

type QuestionResult = { number: number; awardedMarks: number | null; maximumMarks: number };

// The student's own submitted sheet, read-only in the same Excel editor they worked in, with the questions above it
// and, for the question picked, its marks and what is wrong and how to do it (owner, 6 Dec 2026 -- the Excel twin of
// the Word "View your answer" page).
export default async function ExcelEfficiencyAnswerPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { user } = await requireStudent();
  const { attemptId } = await params;
  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("excel_efficiency_attempts")
    .select("id,status,snapshot,original_document_snapshot,final_document_snapshot,document_autosave")
    .eq("id", attemptId)
    .eq("student_id", user.id)
    .maybeSingle();
  if (!attempt) notFound();
  if (attempt.status !== "submitted" && attempt.status !== "completed") redirect(`/typing/excel-efficiency/results/${attemptId}`);
  const { data: result } = await supabase.rpc("get_excel_efficiency_attempt_result", { p_attempt_id: attemptId });
  const published = (result as { status?: string } | null)?.status === "published";
  // Null while a live exam using this attempt is still open for others.
  const { data: reasonData } = published ? await supabase.rpc("excel_efficiency_mark_reasons", { p_attempt_id: attemptId }) : { data: null };
  return <ExcelAnswerReview attemptId={attempt.id} snapshot={attempt.snapshot as ExcelAnswerSnapshot} original={attempt.original_document_snapshot}
    document={attempt.final_document_snapshot ?? attempt.document_autosave}
    questionMarks={published ? ((result as { questions?: QuestionResult[] }).questions ?? []) : []} reasons={Array.isArray(reasonData) ? (reasonData as QuestionReasons[]) : null} />;
}

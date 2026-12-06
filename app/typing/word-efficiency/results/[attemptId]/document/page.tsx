import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AnswerReview, type AnswerReviewSnapshot } from "./answer-review";
import type { QuestionReasons } from "@/lib/mark-reasons";

type QuestionResult = { number: number; awardedMarks: number | null; maximumMarks: number };

export const metadata: Metadata = { title: "Your Answer | Word Efficiency" };

// The student's own submitted document, opened read-only in the same Word editor they worked in,
// with the questions above it -- so they can see exactly what they did against each question.
export default async function WordEfficiencyAnswerPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { user } = await requireStudent();
  const { attemptId } = await params;
  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("word_efficiency_attempts")
    .select("id,status,snapshot,final_document_snapshot")
    .eq("id", attemptId)
    .eq("student_id", user.id)
    .maybeSingle();
  if (!attempt) notFound();
  if (attempt.status !== "submitted" && attempt.status !== "completed") redirect(`/typing/word-efficiency/results/${attemptId}`);
  // Each question's marks and, where marks were cut, what is wrong and how to do it -- shown beside the copy (owner,
  // 6 Dec 2026). The reasons are null while a live exam using this attempt is still open for others.
  const { data: result } = await supabase.rpc("get_word_efficiency_attempt_result", { p_attempt_id: attemptId });
  const published = (result as { status?: string } | null)?.status === "published";
  const { data: reasonData } = published ? await supabase.rpc("word_efficiency_mark_reasons", { p_attempt_id: attemptId }) : { data: null };
  return <AnswerReview attemptId={attempt.id} snapshot={attempt.snapshot as AnswerReviewSnapshot} document={attempt.final_document_snapshot}
    questionMarks={published ? ((result as { questions?: QuestionResult[] }).questions ?? []) : []} reasons={Array.isArray(reasonData) ? (reasonData as QuestionReasons[]) : null} />;
}

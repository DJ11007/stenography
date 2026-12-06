"use server";
import { createClient } from "@/lib/supabase/server";
import { PRACTICE_QUESTIONS, checkPracticeAnswer } from "@/lib/formula-practice";

/** Saves a solved question. The formula is checked again here, so progress is saved only for a right answer;
 *  the database function checks the student's Efficiency access. The admin's practice is not saved. */
export async function saveFormulaPracticeSolved(questionId: string, formula: string, tries: number): Promise<{ saved: boolean; error?: string }> {
  const question = PRACTICE_QUESTIONS.find((q) => q.id === questionId);
  if (!question || typeof formula !== "string" || formula.length > 500) return { saved: false, error: "Unknown question" };
  if (!checkPracticeAnswer(question, formula).ok) return { saved: false, error: "Not correct" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { saved: false, error: "Sign in to save your progress" };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "student") return { saved: false };
  const { error } = await supabase.rpc("formula_practice_mark_solved", { p_question_id: questionId, p_tries: Math.max(1, Math.min(99, Math.floor(tries) || 1)) });
  return error ? { saved: false, error: error.message } : { saved: true };
}

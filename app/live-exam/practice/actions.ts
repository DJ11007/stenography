"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Hybrid practice: start (or carry on with) a practice try of a closed live exam, then open it in the exam room.
// The server keeps one unfinished try per exam, so a second press opens the same try.
export async function startHybridPractice(form: FormData) {
  const examId = String(form.get("examId") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("start_practice_exam", { p_source_exam_id: examId });
  if (error || !data) redirect(`/live-exam/practice?error=${encodeURIComponent(error?.message ?? "Could not start the practice. Try again.")}`);
  redirect(`/live-exam/${data}`);
}

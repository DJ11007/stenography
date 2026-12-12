"use server";
import { sessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { checkExcelFormattingTask, excelFormattingTask } from "@/lib/excel-formatting-tasks";

/** Saves an Excel Formatting task the student has just got right. The sheet is checked again here, so progress is
 *  saved only for a right sheet; the database function checks the student's Efficiency access. The sheet itself is
 *  not stored. The admin's practice is not saved. */
export async function saveExcelFormattingTask(taskId: string, document: unknown, tries: number): Promise<{ saved: boolean; error?: string }> {
  const task = typeof taskId === "string" ? excelFormattingTask(taskId) : undefined;
  if (!task) return { saved: false, error: "Unknown task" };
  if (JSON.stringify(document ?? null).length > 2_000_000) return { saved: false, error: "Sheet too big" };
  if (!checkExcelFormattingTask(task, document).ok) return { saved: false };
  const supabase = await createClient();
  const user = await sessionUser(supabase);
  if (!user) return { saved: false, error: "Sign in to save your progress" };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "student") return { saved: false };
  const { error } = await supabase.rpc("excel_formatting_mark_solved", { p_task_id: task.id, p_tries: Math.max(1, Math.min(99, Math.floor(Number(tries)) || 1)) });
  return error ? { saved: false, error: error.message } : { saved: true };
}

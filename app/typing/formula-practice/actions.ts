"use server";
import { sessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { originalCells, practiceSet } from "@/lib/formula-practice-sets";
import { checkPracticeSet } from "@/lib/formula-practice-set-check";
import type { SheetCells } from "@/lib/excel-formula";

/** Saves the questions of a set the student has just got right. The sheet is checked again here, so progress is
 *  saved only for right answers; the database function checks the student's Efficiency access. The sheet itself is
 *  not stored (it stays in the student's browser); seed says which sheet of an exam-style set it was (New sheet). The admin's practice is not saved. */
export async function saveFormulaPracticeSet(setId: string, seed: number, cells: SheetCells, questionIds: string[], tries: Record<string, number>): Promise<{ saved: string[]; error?: string }> {
  const set = typeof setId === "string" ? practiceSet(setId, Number(seed) || 0) : undefined;
  if (!set || !cells || typeof cells !== "object" || !Array.isArray(questionIds)) return { saved: [], error: "Unknown set" };
  const entries = Object.entries(cells);
  if (entries.length > 4000) return { saved: [], error: "Sheet too big" };
  const sheet: SheetCells = {};
  for (const [ref, cell] of entries) {
    if (!/^[A-Z]{1,3}[0-9]{1,5}$/.test(ref) || !cell) continue;
    const formula = typeof cell.formula === "string" ? cell.formula.slice(0, 500) : null;
    const value = typeof cell.value === "number" || typeof cell.value === "string" ? cell.value : null;
    sheet[ref] = { value: typeof value === "string" ? value.slice(0, 500) : value, formula };
  }
  const results = checkPracticeSet(set.questions, originalCells(set), sheet);
  const right = questionIds.filter((id) => set.questionIds.includes(id) && results[id]?.ok);
  if (!right.length) return { saved: [] };
  const supabase = await createClient();
  const user = await sessionUser(supabase);
  if (!user) return { saved: [], error: "Sign in to save your progress" };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "student") return { saved: [] };
  const saved: string[] = [];
  for (const id of right) {
    const { error } = await supabase.rpc("formula_practice_mark_solved", { p_question_id: id, p_tries: Math.max(1, Math.min(99, Math.floor(Number(tries?.[id])) || 1)) });
    if (error) return { saved, error: error.message };
    saved.push(id);
  }
  return { saved };
}

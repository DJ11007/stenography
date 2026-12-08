import "server-only";

import type { createClient } from "@/lib/supabase/server";

// The automatic Word / Excel hand-in (hand_in_overdue_live_efficiency) looks at every student of an exam, so running
// it on every exam-page open or result-sheet view cost the database the most after the home page during Live Exam 23
// (248 calls, ~14 s each while it was slow). Overdue parts only change every few minutes, so it runs at most once
// every HAND_IN_GAP_MS per exam (or for "all recent exams") from this server; the other page opens skip it. A
// student's own parts are still handed in by the room's final Submit (finalizeLiveExamEfficiency).
const HAND_IN_GAP_MS = 30_000;
const lastRun = new Map<string, number>();

export async function handInOverdueLiveEfficiency(supabase: Awaited<ReturnType<typeof createClient>>, examId: string | null) {
  const key = examId ?? "*";
  const now = Date.now();
  if (now - (lastRun.get(key) ?? 0) < HAND_IN_GAP_MS) return;
  lastRun.set(key, now);
  if (lastRun.size > 500) for (const [k, at] of lastRun) if (now - at > HAND_IN_GAP_MS) lastRun.delete(k);
  const { error } = await supabase.rpc("hand_in_overdue_live_efficiency", { p_exam_id: examId });
  if (error) lastRun.delete(key); // failed: the next page open tries again
}

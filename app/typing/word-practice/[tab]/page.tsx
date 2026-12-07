import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";
import { WORD_PRACTICE_TABS, tasksOfTab } from "@/lib/word-practice-tasks";
import { PracticeRunner } from "./practice-runner";

export const metadata: Metadata = { title: "Word Practice", description: "MS Word 2013 practice tasks on the Word 2013 screen, checked at once." };

export default async function WordPracticeTabPage({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  if (!WORD_PRACTICE_TABS.some((item) => item.id === tab)) notFound();
  const access = await formulaPracticeAccess("Word Practice");
  if (access.state !== "ok") redirect("/typing/word-practice");
  let solved: string[] = [];
  if (!access.isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.from("word_practice_progress").select("task_id").eq("student_id", access.userId).in("task_id", tasksOfTab(tab).map((task) => task.id));
    solved = (data ?? []).map((row) => row.task_id as string);
  }
  return <PracticeRunner key={tab} tab={tab} initialSolved={solved} canSave={!access.isAdmin} />;
}

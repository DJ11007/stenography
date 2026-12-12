import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";
import { EXCEL_FORMATTING_TABS, formattingTasksOfTab } from "@/lib/excel-formatting-tasks";
import { FormattingRunner } from "./formatting-runner";

export const metadata: Metadata = { title: "Excel Formatting", description: "MS Excel 2013 formatting tasks on the Excel 2013 screen, checked at once." };

export default async function ExcelFormattingTabPage({ params }: { params: Promise<{ tab: string }> }) {
  const { tab } = await params;
  if (!EXCEL_FORMATTING_TABS.some((item) => item.id === tab)) notFound();
  const access = await formulaPracticeAccess("Excel Formatting");
  if (access.state !== "ok") redirect("/typing/excel-formatting");
  let solved: string[] = [];
  if (!access.isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.from("excel_formatting_progress").select("task_id").eq("student_id", access.userId).in("task_id", formattingTasksOfTab(tab).map((task) => task.id));
    solved = (data ?? []).map((row) => row.task_id as string);
  }
  return <FormattingRunner key={tab} tab={tab} initialSolved={solved} canSave={!access.isAdmin} />;
}

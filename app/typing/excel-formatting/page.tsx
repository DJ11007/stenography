import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { TypingBrandHeader } from "../_components/typing-brand";
import { EfficiencySubjectTabs } from "../_components/efficiency-subject-tabs";
import { createClient } from "@/lib/supabase/server";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";
import { EXCEL_FORMATTING_TABS, EXCEL_FORMATTING_TASKS, formattingTasksOfTab } from "@/lib/excel-formatting-tasks";

export const metadata: Metadata = {
  title: "Excel Formatting",
  description: "MS Excel 2013 formatting practice on the Excel 2013 screen: 250 tasks of the Samradhi Classes Excel Formatting booklet, tab by tab and dialog by dialog, with exam-style combos and fix-the-mistake questions, checked at once. For the RSSB LDC efficiency test.",
};

const PHONE = "70143 71324";
// The booklet link shows once the PDF is in private/ (booklet/route.ts serves it).
const hasBooklet = existsSync(path.join(process.cwd(), "private", "excel-formatting-booklet", "Samradhi-Excel-Formatting-Booklet.pdf"));

export default async function ExcelFormattingPage() {
  const access = await formulaPracticeAccess("Excel Formatting");
  let solved: string[] = [];
  if (access.state === "ok" && !access.isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.from("excel_formatting_progress").select("task_id").eq("student_id", access.userId);
    solved = (data ?? []).map((row) => row.task_id as string);
  }
  return (
    <main className="min-h-screen bg-[#f3f6fb]">
      <TypingBrandHeader backHref="/typing" backLabel="Typing Hub" />
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute -left-24 top-0 h-48 w-48 rounded-full bg-emerald-600/25 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="mt-6"><EfficiencySubjectTabs active="formatting" /></div>
          <p className="mt-2 text-xs font-black uppercase tracking-[.22em] text-emerald-300">Excel Formatting</p>
          <h1 className="mt-2 max-w-4xl text-3xl font-black tracking-tight sm:text-4xl">MS Excel 2013 Formatting Practice</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            Excel 2013 जैसी screen पर formatting के {EXCEL_FORMATTING_TASKS.length} tasks — हर tab का हर option और Format Cells, Page Setup, Paste Special, Series, Go To Special, Data Validation जैसे dialogs के options; साथ में paper जैसे Exam Combo सवाल और Fix the Mistake (sheet में गलती ठीक करें)। हर task एक ही Student Fee Record sheet पर; ✓ Check दबाते ही पता चलता है कि सही हुआ या क्या बाकी है। 2 बार गलत होने पर answer खुल जाता है।
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {access.state === "signin" && <Locked title="Sign in to practise" text="Excel Formatting is for Samradhi Classes students with the Efficiency (Word / Excel) package." action={<Link href="/login" className="rounded-xl bg-blue-700 px-6 py-3 font-black text-white hover:bg-blue-800">Sign in</Link>} />}
        {access.state === "locked" && <Locked title="Excel Formatting is locked" text={access.message} />}
        {access.state === "ok" ? <TabList solved={solved} isAdmin={access.isAdmin} booklet={hasBooklet} /> : <Preview />}
      </section>
    </main>
  );
}

function TabList({ solved, isAdmin, booklet }: { solved: string[]; isAdmin: boolean; booklet: boolean }) {
  const done = new Set(solved), total = EXCEL_FORMATTING_TASKS.length, solvedTotal = EXCEL_FORMATTING_TASKS.filter((task) => done.has(task.id)).length;
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-xs font-black uppercase tracking-[.18em] text-emerald-600">{isAdmin ? "Admin view" : "Your progress"}</p>
          <p className="mt-1 text-2xl font-black text-slate-950">{isAdmin ? `${total} tasks in ${EXCEL_FORMATTING_TABS.length} tabs` : `${solvedTotal} / ${total} tasks solved`}</p>
          {!isAdmin && <div className="mt-2 h-2 w-64 max-w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.round((solvedTotal / total) * 100)}%` }} /></div>}
        </div>
        {/* A file download (booklet/route.ts, which wins over [tab]), not a page: a plain link. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        {booklet && <a href="/typing/excel-formatting/booklet" className="rounded-xl border border-emerald-300 bg-emerald-50 px-5 py-3 font-black text-emerald-800 hover:bg-emerald-100">⬇ Download Excel Formatting booklet (PDF)</a>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EXCEL_FORMATTING_TABS.map((tab) => {
          const tasks = formattingTasksOfTab(tab.id), count = tasks.filter((task) => done.has(task.id)).length, complete = count === tasks.length;
          return (
            <Link key={tab.id} href={`/typing/excel-formatting/${tab.id}`} className={`group flex flex-col rounded-3xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${complete && !isAdmin ? "border-emerald-300" : "border-slate-200"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-2xl bg-emerald-700 px-3 py-2 text-sm font-black text-white">{tab.title}</span>
                <span className="text-xs font-black text-slate-500">Tasks {tasks[0].number}–{tasks[tasks.length - 1].number}</span>
              </div>
              <p className="mt-4 text-base font-bold leading-6 text-slate-700">{tab.hindi}</p>
              <p className="mt-auto pt-4 text-sm font-black text-slate-600">{isAdmin ? `${tasks.length} tasks` : complete ? <span className="text-emerald-700">✓ All {tasks.length} solved</span> : `${count} / ${tasks.length} solved`}</p>
            </Link>
          );
        })}
      </div>
      <p className="text-sm text-slate-600">हर task Student Fee Record sheet की fresh copy पर खुलता है। ↺ Reset से sheet फिर शुरू से। Formulas की practice Formula Practice में है।</p>
    </div>
  );
}

function Locked({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="mb-8 rounded-3xl border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-3xl" aria-hidden>🔒</p>
      <h2 className="mt-2 text-2xl font-black text-slate-950">{title}</h2>
      <p className="mt-2 max-w-2xl text-slate-600">{text}</p>
      <p className="mt-2 font-bold text-slate-800">Samradhi Classes · Call / WhatsApp <a href={`tel:+91${PHONE.replace(/\s/g, "")}`} className="text-blue-700 underline">{PHONE}</a></p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** What is inside, for students without access: tab names and counts only, no tasks. */
function Preview() {
  return (
    <div>
      <h2 className="text-xl font-black text-slate-950">What&apos;s inside</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {EXCEL_FORMATTING_TABS.map((tab) => (
          <div key={tab.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4">
            <span className="rounded-xl bg-slate-200 px-2.5 py-1.5 text-xs font-black text-slate-600">{tab.title}</span>
            <span className="text-sm font-bold text-slate-700">{tab.hindi} <span className="text-slate-400">· {formattingTasksOfTab(tab.id).length} tasks</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}

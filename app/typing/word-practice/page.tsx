import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { TypingBrandHeader } from "../_components/typing-brand";
import { EfficiencySubjectTabs } from "../_components/efficiency-subject-tabs";
import { createClient } from "@/lib/supabase/server";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";
import { WORD_PRACTICE_TABS, WORD_PRACTICE_TASKS, tasksOfTab } from "@/lib/word-practice-tasks";

export const metadata: Metadata = {
  title: "Word Practice",
  description: "MS Word 2013 practice on the Word 2013 screen: 50 tasks of the Samradhi Classes Word booklet, tab by tab, checked at once. For the RSSB LDC efficiency test.",
};

const PHONE = "70143 71324";

export default async function WordPracticePage() {
  const access = await formulaPracticeAccess("Word Practice");
  let solved: string[] = [];
  if (access.state === "ok" && !access.isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.from("word_practice_progress").select("task_id").eq("student_id", access.userId);
    solved = (data ?? []).map((row) => row.task_id as string);
  }
  return (
    <main className="min-h-screen bg-[#f3f6fb]">
      <TypingBrandHeader backHref="/typing" backLabel="Typing Hub" />
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute -left-24 top-0 h-48 w-48 rounded-full bg-blue-600/25 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="mt-6"><EfficiencySubjectTabs active="wordPractice" /></div>
          <p className="mt-2 text-xs font-black uppercase tracking-[.22em] text-blue-300">Word Practice</p>
          <h1 className="mt-2 max-w-4xl text-3xl font-black tracking-tight sm:text-4xl">MS Word 2013 Practice</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            Word 2013 जैसी screen पर booklet के 50 tasks — HOME, INSERT, DESIGN, PAGE LAYOUT, TABLE TOOLS और VIEW। हर task booklet के Sample Document पर; ✓ Check दबाते ही पता चलता है कि सही हुआ या क्या बाकी है। 2 बार गलत होने पर booklet वाला answer खुल जाता है।
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {access.state === "signin" && <Locked title="Sign in to practise" text="Word Practice is for Samradhi Classes students with the Efficiency (Word / Excel) package." action={<Link href="/login" className="rounded-xl bg-blue-700 px-6 py-3 font-black text-white hover:bg-blue-800">Sign in</Link>} />}
        {access.state === "locked" && <Locked title="Word Practice is locked" text={access.message} />}
        {access.state === "ok" ? <TabList solved={solved} isAdmin={access.isAdmin} /> : <Preview />}
      </section>
    </main>
  );
}

function TabList({ solved, isAdmin }: { solved: string[]; isAdmin: boolean }) {
  const done = new Set(solved), total = WORD_PRACTICE_TASKS.length, solvedTotal = WORD_PRACTICE_TASKS.filter((task) => done.has(task.id)).length;
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-blue-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-xs font-black uppercase tracking-[.18em] text-blue-600">{isAdmin ? "Admin view" : "Your progress"}</p>
          <p className="mt-1 text-2xl font-black text-slate-950">{isAdmin ? `${total} tasks in ${WORD_PRACTICE_TABS.length} tabs` : `${solvedTotal} / ${total} tasks solved`}</p>
          {!isAdmin && <div className="mt-2 h-2 w-64 max-w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: `${Math.round((solvedTotal / total) * 100)}%` }} /></div>}
        </div>
        {/* A file download (booklet/route.ts, which wins over [tab]), not a page: a plain link. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/typing/word-practice/booklet" className="rounded-xl border border-blue-300 bg-blue-50 px-5 py-3 font-black text-blue-800 hover:bg-blue-100">⬇ Download Word booklet (PDF)</a>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {WORD_PRACTICE_TABS.map((tab) => {
          const tasks = tasksOfTab(tab.id), count = tasks.filter((task) => done.has(task.id)).length, complete = count === tasks.length;
          return (
            <Link key={tab.id} href={`/typing/word-practice/${tab.id}`} className={`group flex flex-col rounded-3xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${complete && !isAdmin ? "border-emerald-300" : "border-slate-200"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-2xl bg-blue-700 px-3 py-2 text-sm font-black text-white">{tab.title}</span>
                <span className="text-xs font-black text-slate-500">Tasks {tasks[0].number}–{tasks[tasks.length - 1].number}</span>
              </div>
              <p className="mt-4 text-base font-bold leading-6 text-slate-700">{tab.hindi}</p>
              <p className="mt-auto pt-4 text-sm font-black text-slate-600">{isAdmin ? `${tasks.length} tasks` : complete ? <span className="text-emerald-700">✓ All {tasks.length} solved</span> : `${count} / ${tasks.length} solved`}</p>
            </Link>
          );
        })}
      </div>
      <p className="text-sm text-slate-600">हर task booklet के page 3 वाले Sample Document की fresh copy पर खुलता है। ↺ Reset से document फिर शुरू से। Booklet में हर task के steps page 14–15 पर हैं।</p>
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
        {WORD_PRACTICE_TABS.map((tab) => (
          <div key={tab.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4">
            <span className="rounded-xl bg-slate-200 px-2.5 py-1.5 text-xs font-black text-slate-600">{tab.title}</span>
            <span className="text-sm font-bold text-slate-700">{tab.hindi} <span className="text-slate-400">· {tasksOfTab(tab.id).length} tasks</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}

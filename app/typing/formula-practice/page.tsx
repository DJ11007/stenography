import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { TypingBrandHeader } from "../_components/typing-brand";
import { EfficiencySubjectTabs } from "../_components/efficiency-subject-tabs";
import { createClient } from "@/lib/supabase/server";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";
import { redirect } from "next/navigation";
import { practiceSets, type PracticeSet } from "@/lib/formula-practice-sets";

export const metadata: Metadata = {
  title: "Excel Formula Practice",
  description: "Practise Excel formulas on the full Excel screen: exam-style sheets checked like the Excel test, and the Samradhi Classes formula booklet. Excel 2013 formulas for the RSSB LDC efficiency test.",
};

const PHONE = "70143 71324";

export default async function FormulaPracticePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  // Old links (?section=A) open the set on the Excel screen.
  if (query.section && /^[A-Z]$/.test(query.section)) redirect(`/typing/formula-practice/${query.section}`);
  const access = await formulaPracticeAccess();

  let solved: string[] = [];
  if (access.state === "ok" && !access.isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.from("formula_practice_progress").select("question_id").eq("student_id", access.userId);
    solved = (data ?? []).map((row) => row.question_id as string);
  }

  return (
    <main className="min-h-screen bg-[#f3f6fb]">
      <TypingBrandHeader backHref="/typing" backLabel="Typing Hub" />
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute -left-24 top-0 h-48 w-48 rounded-full bg-violet-600/25 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-48 w-48 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="mt-6"><EfficiencySubjectTabs active="formula" /></div>
          <p className="mt-2 text-xs font-black uppercase tracking-[.22em] text-violet-300">Formula Practice</p>
          <h1 className="mt-2 max-w-4xl text-3xl font-black tracking-tight sm:text-4xl">Excel Formula Practice</h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
            असली Excel जैसी screen पर practice — Tab, Enter, formula suggestions, fill handle, Ctrl+D सब चलते हैं। Exam-style sheets test की तरह जाँची जाती हैं: पूरा column सही होना चाहिए। साथ में Samradhi Classes की formula booklet के सारे सवाल। सिर्फ़ Excel 2013 वाले formulas, जो LDC exam में चलते हैं।
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {access.state === "signin" && <Locked title="Sign in to practise" text="Formula Practice is for Samradhi Classes students with the Efficiency (Word / Excel) package." action={<Link href="/login" className="rounded-xl bg-violet-700 px-6 py-3 font-black text-white hover:bg-violet-800">Sign in</Link>} />}
        {access.state === "locked" && <Locked title="Formula Practice is locked" text={access.message} />}
        {access.state === "ok" && <SectionList solved={solved} isAdmin={access.isAdmin} />}
        {access.state !== "ok" && <Preview />}
      </section>
    </main>
  );
}

function SectionList({ solved, isAdmin }: { solved: string[]; isAdmin: boolean }) {
  const done = new Set(solved);
  const sets = practiceSets();
  const total = sets.reduce((n, s) => n + s.questionIds.length, 0), solvedTotal = sets.reduce((n, s) => n + s.questionIds.filter((id) => done.has(id)).length, 0);
  const group = (kind: PracticeSet["kind"], title: string, note: string) => (
    <div>
      <h2 className="text-xl font-black text-slate-950">{title}</h2>
      <p className="mt-1 text-sm font-semibold text-slate-600">{note}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sets.filter((s) => s.kind === kind).map((s) => {
          const count = s.questionIds.filter((id) => done.has(id)).length, complete = count === s.questionIds.length;
          return (
            <Link key={s.id} href={`/typing/formula-practice/${s.id}`} className={`group flex flex-col rounded-3xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg ${complete && !isAdmin ? "border-emerald-300" : "border-slate-200"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`grid h-11 w-11 place-items-center rounded-2xl text-lg font-black text-white ${kind === "exam" ? "bg-emerald-700" : s.timed ? "bg-slate-900" : "bg-violet-600"}`}>{s.id}</span>
                <span className="text-xs font-black text-slate-500">{kind === "exam" ? "40-row sheet" : `Booklet p. ${s.page}`}</span>
              </div>
              <h3 className="mt-4 text-lg font-black leading-6 text-slate-950">{s.title}</h3>
              <p className="mt-auto pt-4 text-sm font-black text-slate-600">{isAdmin ? `${s.questionIds.length} questions` : complete ? <span className="text-emerald-700">✓ All {s.questionIds.length} solved</span> : `${count} / ${s.questionIds.length} solved`}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-violet-200 bg-white p-5 shadow-sm">
        <div>
          <p className="text-xs font-black uppercase tracking-[.18em] text-violet-600">{isAdmin ? "Admin view" : "Your progress"}</p>
          <p className="mt-1 text-2xl font-black text-slate-950">{isAdmin ? `${total} questions in ${sets.length} sets` : `${solvedTotal} / ${total} questions solved`}</p>
          {!isAdmin && <div className="mt-2 h-2 w-64 max-w-full overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-violet-600" style={{ width: `${Math.round((solvedTotal / total) * 100)}%` }} /></div>}
        </div>
        <a href="/typing/formula-practice/booklet" className="rounded-xl border border-violet-300 bg-violet-50 px-5 py-3 font-black text-violet-800 hover:bg-violet-100">⬇ Download booklet (PDF)</a>
      </div>
      {group("exam", "Exam-style sheets (like the Excel test)", "Test जैसे सवाल: formula लिखें और पूरे column में fill करें, फिर ✔ Check दबाएँ। हर row जाँची जाती है।")}
      {group("booklet", "Formula booklet", "Booklet के सवाल, sample sheet पर। हर सवाल का answer column K में उसकी row पर (Q1 → K2, Q2 → K3 …)।")}
    </div>
  );
}

function Locked({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="mb-8 rounded-3xl border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-3xl" aria-hidden>🔒</p>
      <h2 className="mt-2 text-2xl font-black text-slate-950">{title}</h2>
      <p className="mt-2 max-w-2xl text-slate-600">{text}</p>
      <p className="mt-2 font-bold text-slate-800">Samradhi Classes · Call / WhatsApp <a href={`tel:+91${PHONE.replace(/\s/g, "")}`} className="text-violet-700 underline">{PHONE}</a></p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** What is inside, for students without access: set names and counts only, no questions. */
function Preview() {
  return (
    <div>
      <h2 className="text-xl font-black text-slate-950">What&apos;s inside</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {practiceSets().map((s) => (
          <div key={s.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/70 p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-200 font-black text-slate-600">{s.id}</span>
            <span className="text-sm font-bold text-slate-700">{s.title} <span className="text-slate-400">· {s.questionIds.length} questions</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}

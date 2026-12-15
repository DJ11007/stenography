"use client";

import Link from "next/link";
import { useState } from "react";

type ExamLink = { name: string; fullName: string; path: string; steno: boolean };

// Home page exam search (replaces the full list of 54 exam chips): the popular exams by default, every matching exam
// while typing, and a link to /exams for the full grouped list.
export function ExamFinder({ exams, popular }: { exams: ExamLink[]; popular: string[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = q
    ? exams.filter((exam) => `${exam.name} ${exam.fullName} ${exam.steno ? "steno stenography" : "typing"}`.toLowerCase().includes(q))
    : popular.map((path) => exams.find((exam) => exam.path === path)).filter((exam): exam is ExamLink => Boolean(exam));
  return (
    <div>
      <label className="relative block max-w-xl">
        <span className="sr-only">Search your exam</span>
        <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your exam — e.g. Rajasthan LDC, High Court, SSC Steno"
          className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100" />
      </label>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-500">{q ? `${shown.length} matching exam${shown.length === 1 ? "" : "s"}` : "Popular exams"}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {shown.map((exam) => (
          <li key={exam.path}>
            <Link href={exam.path} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:border-blue-400 hover:text-blue-800">
              {exam.name}
              <span className={`rounded px-1 text-[10px] font-bold uppercase ${exam.steno ? "bg-violet-50 text-violet-700" : "bg-blue-50 text-blue-700"}`}>{exam.steno ? "Steno" : "Typing"}</span>
            </Link>
          </li>
        ))}
        {q && !shown.length && <li className="text-sm text-slate-500">No exam found. <Link href="/exams" className="font-semibold text-blue-700 underline">See the full list</Link></li>}
      </ul>
    </div>
  );
}

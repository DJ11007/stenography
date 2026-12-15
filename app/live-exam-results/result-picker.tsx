"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

export type PickerTest = { title: string; date: string; series: string; short: string };

// Two dropdowns instead of one button per test (owner, 15 Dec 2026: the list grew long, and other vacancies' live exams
// will follow): first the exam (vacancy), then the test by its date. Choosing either opens that test's result sheet.
export function ResultPicker({ tests, chosen }: { tests: PickerTest[]; chosen: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const current = tests.find((test) => test.title === chosen);
  const series = useMemo(() => [...new Set(tests.map((test) => test.series))], [tests]);
  const [exam, setExam] = useState(current?.series ?? series[0] ?? "");
  const ofExam = tests.filter((test) => test.series === exam);
  const open = (title: string) => { if (title && title !== chosen) { setPending(true); router.push(`/live-exam-results?test=${encodeURIComponent(title)}`); } };
  const label = "mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-800 shadow-sm focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-200";
  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">
        Exam
        <select className={label} value={exam} onChange={(event) => { setExam(event.target.value); open(tests.find((test) => test.series === event.target.value)?.title ?? ""); }}>
          {series.map((name) => <option key={name} value={name}>{name} ({tests.filter((test) => test.series === name).length} tests)</option>)}
        </select>
      </label>
      <label className="text-xs font-black uppercase tracking-wider text-slate-500">
        Test &amp; date {pending && <span className="normal-case tracking-normal text-red-700">· opening…</span>}
        <select className={label} value={ofExam.some((test) => test.title === chosen) ? chosen : ""} onChange={(event) => open(event.target.value)}>
          {!ofExam.some((test) => test.title === chosen) && <option value="">Choose a test…</option>}
          {ofExam.map((test) => <option key={test.title} value={test.title}>{test.date} — {test.short}</option>)}
        </select>
      </label>
    </div>
  );
}

// The on-screen table with a name search: with 1000+ students a student finds their own row without scrolling.
export function NameSearch({ count }: { count: number }) {
  const [query, setQuery] = useState("");
  const filter = (value: string) => {
    setQuery(value);
    const needle = value.trim().toLowerCase();
    document.querySelectorAll<HTMLTableRowElement>("[data-result-row]").forEach((row) => {
      row.hidden = Boolean(needle) && !(row.dataset.name ?? "").includes(needle);
    });
  };
  if (count < 15) return null;
  return (
    <input type="search" value={query} onChange={(event) => filter(event.target.value)} placeholder="🔍 Find a student by name"
      aria-label="Find a student by name"
      className="mt-4 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-200 sm:w-80" />
  );
}

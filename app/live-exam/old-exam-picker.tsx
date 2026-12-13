"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export type OldExamOption = { id: string; title: string; when: string; done: boolean };

// Old live exams in one drop-down (owner, 13 Dec 2026: "old live test titles take much space; make a drop list to see
// old results"). The exams this student finished come first, marked ✓, then the ended ones they did not take.
export function OldExamPicker({ options }: { options: OldExamOption[] }) {
  const router = useRouter();
  const [picked, setPicked] = useState(options[0]?.id ?? "");
  const done = options.filter((option) => option.done), missed = options.filter((option) => !option.done);
  const item = (option: OldExamOption) => <option key={option.id} value={option.id}>{option.done ? "✓ " : ""}{option.title} · {option.when}</option>;
  return (
    <section className="mt-8 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-slate-800">Old live exams &amp; my results <span className="text-sm font-bold text-slate-500">/ पुराने परिणाम</span></h2>
      <p className="text-sm text-slate-600">Pick an exam: your marks, your Word and Excel answer copies, and what went wrong with how to do it.</p>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); if (picked) router.push(`/live-exam/${picked}`); }}>
        <label className="sr-only" htmlFor="old-live-exam">Old live exam</label>
        <select id="old-live-exam" value={picked} onChange={(event) => setPicked(event.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800">
          {done.length > 0 && <optgroup label="My results (finished)">{done.map(item)}</optgroup>}
          {missed.length > 0 && <optgroup label="Ended">{missed.map(item)}</optgroup>}
        </select>
        <button type="submit" disabled={!picked} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-black text-white hover:bg-emerald-800 disabled:opacity-50">View →</button>
      </form>
    </section>
  );
}

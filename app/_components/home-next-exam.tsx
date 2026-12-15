"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { LiveExamTopRanker, UpcomingLiveExam } from "@/lib/live-test-results-server";

const istWhen = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const pad = (value: number) => String(value).padStart(2, "0");

// The hero's right-hand card (home page redesign, owner 15 Dec 2026): the next live exam with a countdown and a Join
// button; when none is scheduled, the latest live exam's top three.
export function HomeNextExam({ upcoming, rankers }: { upcoming: UpcomingLiveExam[]; rankers: LiveExamTopRanker[] }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const at = now ?? 0;
  const exam = upcoming.find((item) => new Date(item.ends_at).getTime() > at);
  const toppers = rankers.slice(0, 3);

  if (!exam) {
    if (!toppers.length) return null;
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Latest live exam toppers</p>
        <p className="mt-1 font-bold text-slate-900">{toppers[0].exam_title}</p>
        <ol className="mt-3 space-y-2">
          {toppers.map((ranker) => (
            <li key={`${ranker.rank}-${ranker.student_name}`} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-800"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">{ranker.rank}</span><span className="truncate">{ranker.student_name}</span></span>
              <span className="shrink-0 font-bold tabular-nums text-slate-900">{Number(ranker.total).toFixed(2)} / {Number(ranker.max_total)}</span>
            </li>
          ))}
        </ol>
        <Link href={`/live-exam-results?test=${encodeURIComponent(toppers[0].exam_title)}`} className="mt-4 flex h-10 items-center justify-center rounded-lg bg-blue-700 text-sm font-bold text-white hover:bg-blue-800">All results →</Link>
      </div>
    );
  }

  const start = new Date(exam.starts_at).getTime();
  const live = now !== null && start <= at;
  const left = Math.max(0, Math.floor((start - at) / 1000));
  const parts: [number, string][] = [[Math.floor(left / 86400), "Days"], [Math.floor((left % 86400) / 3600), "Hours"], [Math.floor((left % 3600) / 60), "Min"], [left % 60, "Sec"]];
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{live ? "Live exam running now" : "Next live exam"}</p>
        {live && <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700 ring-1 ring-red-200"><span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-600" />LIVE</span>}
      </div>
      <p className="mt-1 text-lg font-bold leading-snug text-slate-900">{exam.title}</p>
      <p className="mt-0.5 text-sm text-slate-500">{istWhen(exam.starts_at)} IST{exam.part_names ? ` · ${exam.part_names}` : ""}</p>
      {!live && (
        <div className="mt-4 grid grid-cols-4 gap-2 text-center" aria-label="Time left">
          {parts.map(([value, label]) => (
            <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 py-2">
              <p className="text-xl font-bold tabular-nums text-slate-900">{now === null ? "--" : pad(value)}</p>
              <p className="text-[11px] font-medium text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      )}
      <Link href={`/live-exam/${exam.id}`} className={`mt-4 flex h-11 items-center justify-center rounded-lg text-sm font-bold text-white ${live ? "bg-red-600 hover:bg-red-700" : "bg-blue-700 hover:bg-blue-800"}`}>
        {live ? "Join the live exam →" : "View exam & register →"}
      </Link>
      {toppers.length > 0 && (
        <p className="mt-3 truncate text-center text-xs text-slate-500">
          Last exam topper: <span className="font-semibold text-slate-700">{toppers[0].student_name}</span> · {Number(toppers[0].total).toFixed(2)} / {Number(toppers[0].max_total)}
        </p>
      )}
    </div>
  );
}

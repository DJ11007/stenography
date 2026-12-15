"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { SUCCESS_STUDENTS } from "@/app/_components/student-success-carousel";

// The moving parts of the "Account created" page (owner, 15 Dec 2026: "very long, all information on one page; show
// results and selected students' photos in running images like new websites"). Kept short: a running photo strip, one
// rotating line of what the student gets, and the latest live exam's toppers.

const BENEFITS = [
  "⌨️ Hindi & English Typing Test — RSMSSB LDC, High Court, SSC pattern",
  "📝 Word & Excel Efficiency Test — exam जैसे पेपर, हर प्रश्न के marks",
  "🏆 Live Exam — सभी छात्रों के साथ rank और result",
  "🎧 Stenography Dictation — Hindi & English",
] as const;

export type ShowcaseRanker = { rank: number; student_name: string; total: number; max_total: number };

export function SelectedStudentsStrip() {
  const cards = [...SUCCESS_STUDENTS, ...SUCCESS_STUDENTS]; // twice, so the strip loops without a gap
  return (
    <section aria-label="Our selected students" className="signup-strip -mx-5 overflow-hidden sm:-mx-8">
      <p className="mb-2 px-5 text-center text-xs font-black uppercase tracking-widest text-blue-800">🎉 हमारे चयनित छात्र · Our selections</p>
      <div className="signup-strip-track flex w-max gap-3 px-3">
        {cards.map((student, index) => (
          <figure key={`${student.name}-${index}`} aria-hidden={index >= SUCCESS_STUDENTS.length} className="w-36 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="relative h-36 w-36 bg-gradient-to-b from-blue-50 to-blue-100">
              <Image src={student.image} alt={student.imageAlt} fill sizes="144px" className="object-cover object-top" />
              <span className="absolute bottom-1 left-1 right-1 truncate rounded-md bg-green-600/90 px-1.5 py-0.5 text-center text-[10px] font-black text-white">✔ {student.badge}</span>
            </div>
            <figcaption className="p-2">
              <p className="truncate text-sm font-black text-slate-900">{student.name}</p>
              <p className="line-clamp-2 text-[11px] leading-tight text-slate-500">{student.selection}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function BenefitTicker() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % BENEFITS.length), 2800);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="rounded-xl bg-blue-50 px-3 py-2.5 text-center" aria-live="off">
      <p className="text-[11px] font-black uppercase tracking-wider text-blue-700">Activate होते ही आपको मिलेगा</p>
      <p key={index} className="signup-ticker-item mt-1 min-h-[2.5rem] text-sm font-bold text-slate-800">{BENEFITS[index]}</p>
      <div className="mt-1 flex justify-center gap-1" aria-hidden>
        {BENEFITS.map((_, dot) => <span key={dot} className={`h-1.5 rounded-full transition-all ${dot === index ? "w-5 bg-blue-700" : "w-1.5 bg-blue-200"}`} />)}
      </div>
    </div>
  );
}

export function LatestToppers({ title, rankers }: { title: string; rankers: ShowcaseRanker[] }) {
  if (!rankers.length) return null;
  const crown = ["🥇", "🥈", "🥉"];
  return (
    <a href={`/live-exam-results?test=${encodeURIComponent(title)}`} className="block rounded-xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-3 transition hover:border-amber-400">
      <p className="text-[11px] font-black uppercase tracking-wider text-amber-800">🏆 {title} · Toppers</p>
      <ul className="mt-1.5 space-y-1">
        {rankers.slice(0, 3).map((ranker) => (
          <li key={`${ranker.rank}-${ranker.student_name}`} className="flex items-center justify-between text-sm">
            <span className="truncate font-bold capitalize text-slate-800">{crown[ranker.rank - 1] ?? ranker.rank} {ranker.student_name}</span>
            <span className="shrink-0 font-black tabular-nums text-slate-900">{Number(ranker.total).toFixed(2)}<span className="text-xs font-bold text-slate-500">/{Number(ranker.max_total)}</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-right text-xs font-bold text-amber-800">सभी results देखें →</p>
    </a>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { SuccessStory } from "@/lib/success-stories-data";

// The moving parts of the "Account created" page (owner, 15 Dec 2026: "show results and selected students' photos in
// running images like new websites"; "students' feedback running on all the screen"). The students come from Admin >
// Selected students, so a newly selected student appears here (and on the home page) as soon as the admin adds them.

const BENEFITS = [
  "⌨️ Hindi & English Typing Test — RSMSSB LDC, High Court, SSC pattern",
  "📝 Word & Excel Efficiency Test — exam जैसे पेपर, हर प्रश्न के marks",
  "🏆 Live Exam — सभी छात्रों के साथ rank और result",
  "🎧 Stenography Dictation — Hindi & English",
] as const;

export type ShowcaseRanker = { rank: number; student_name: string; total: number; max_total: number };

const photo = (story: SuccessStory, sizes: string) => (
  <Image src={story.image} alt={story.imageAlt} fill sizes={sizes} unoptimized={!story.image.startsWith("/")} className="object-cover object-top" />
);
// A review cut at a sentence or word end, for the small moving cards.
const short = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf("।"), cut.lastIndexOf(". "), cut.lastIndexOf("! "));
  return end > max * 0.5 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(" "))}…`;
};

export function SelectedStudentsStrip({ stories }: { stories: readonly SuccessStory[] }) {
  if (!stories.length) return null;
  const cards = [...stories, ...stories]; // twice, so the strip loops without a gap
  return (
    <section aria-label="Our selected students" className="signup-strip overflow-hidden rounded-2xl bg-gradient-to-b from-blue-50 to-white py-3">
      <p className="mb-2 px-3 text-center text-xs font-black uppercase tracking-widest text-blue-800">🎉 हमारे चयनित छात्र · Our selections</p>
      <div className="signup-strip-track flex w-max gap-3 px-3" style={{ animationDuration: `${Math.max(24, stories.length * 5)}s` }}>
        {cards.map((story, index) => (
          <figure key={`${story.id ?? story.name}-${index}`} aria-hidden={index >= stories.length} className="w-36 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:w-40">
            <div className="relative h-36 w-36 bg-gradient-to-b from-blue-50 to-blue-100 lg:h-40 lg:w-40">
              {photo(story, "160px")}
              {story.badge && <span className="absolute bottom-1 left-1 right-1 truncate rounded-md bg-green-600/90 px-1.5 py-0.5 text-center text-[10px] font-black text-white">✔ {story.badge}</span>}
            </div>
            <figcaption className="p-2">
              <p className="truncate text-sm font-black text-slate-900">{story.name}</p>
              <p className="line-clamp-2 text-[11px] leading-tight text-slate-500">{story.selection}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

// Reviews running the other way under the photos (every screen size).
export function ReviewStrip({ stories }: { stories: readonly SuccessStory[] }) {
  const withReview = stories.filter((story) => story.review.trim());
  if (!withReview.length) return null;
  const cards = [...withReview, ...withReview];
  return (
    <section aria-label="What our students say" className="signup-strip overflow-hidden">
      <p className="mb-2 text-center text-xs font-black uppercase tracking-widest text-amber-700">💬 छात्रों की बात · Student feedback</p>
      <div className="signup-strip-track signup-strip-reverse flex w-max gap-3 px-1" style={{ animationDuration: `${Math.max(30, withReview.length * 7)}s` }}>
        {cards.map((story, index) => (
          <blockquote key={`${story.id ?? story.name}-${index}`} aria-hidden={index >= withReview.length} className="flex w-64 shrink-0 gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3">
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-2 ring-amber-300">{photo(story, "40px")}</span>
            <span className="min-w-0">
              <span className="line-clamp-3 text-xs font-semibold leading-snug text-slate-800">“{short(story.review, 140)}”</span>
              <span className="mt-1 block truncate text-[11px] font-black text-amber-800">— {story.name}</span>
            </span>
          </blockquote>
        ))}
      </div>
    </section>
  );
}

// Big screens: short reviews float up across the whole background, behind the card (decoration only: the same
// reviews are readable in ReviewStrip, so screen readers skip these).
export function FloatingReviews({ stories }: { stories: readonly SuccessStory[] }) {
  const withReview = stories.filter((story) => story.review.trim()).slice(0, 10);
  if (!withReview.length) return null;
  const lanes = [3, 13, 23, 71, 80, 89, 8, 76, 18, 85]; // % from the left: the outer bands, around the centred card
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden overflow-hidden xl:block">
      {withReview.map((story, index) => (
        <div key={story.id ?? story.name} className="signup-float absolute w-56 rounded-2xl border border-white/20 bg-white/10 p-3 text-white shadow-xl backdrop-blur-sm"
          style={{ left: `${lanes[index % lanes.length]}%`, animationDuration: `${26 + (index % 4) * 5}s`, animationDelay: `${-index * 5.5}s` }}>
          <div className="flex items-center gap-2">
            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full ring-2 ring-white/60">{photo(story, "32px")}</span>
            <span className="min-w-0"><span className="block truncate text-xs font-black">{story.name}</span><span className="block truncate text-[10px] text-white/70">{story.badge || story.selection}</span></span>
          </div>
          <p className="mt-2 line-clamp-3 text-xs leading-snug text-white/90">“{short(story.review, 110)}”</p>
        </div>
      ))}
    </div>
  );
}

export function BenefitTicker({ heading = "Activate होते ही आपको मिलेगा" }: { heading?: string }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % BENEFITS.length), 2800);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="rounded-xl bg-blue-50 px-3 py-2.5 text-center">
      <p className="text-[11px] font-black uppercase tracking-wider text-blue-700">{heading}</p>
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

export type ShowcaseExam = { id: string; title: string; starts_at: string; ends_at: string; part_names: string };

const pad = (value: number) => String(value).padStart(2, "0");
const istWhen = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// The next live exam with a ticking countdown, or "LIVE NOW" while one is running (login page: a reason to sign in now).
export function LiveExamCountdown({ exams }: { exams: ShowcaseExam[] }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const at = now ?? 0;
  const exam = exams.find((item) => new Date(item.ends_at).getTime() > at);
  if (!exam) return null;
  const start = new Date(exam.starts_at).getTime();
  const live = now !== null && start <= at;
  const left = Math.max(0, Math.floor((start - at) / 1000));
  const parts = [[Math.floor(left / 86400), "दिन"], [Math.floor((left % 86400) / 3600), "घंटे"], [Math.floor((left % 3600) / 60), "मिनट"], [left % 60, "सेकंड"]] as const;
  return (
    <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-red-700 to-rose-900 p-4 text-white shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-black uppercase tracking-widest text-red-100">{live ? "Live Exam चल रहा है" : "अगला Live Exam"}</p>
        {live && <span className="signup-live-dot rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-red-700">● LIVE NOW</span>}
      </div>
      <p className="mt-1 text-lg font-black leading-tight">{exam.title}</p>
      <p className="text-xs text-red-100">{istWhen(exam.starts_at)}{exam.part_names ? ` · ${exam.part_names}` : ""}</p>
      {!live && now !== null && (
        <div className="mt-3 grid grid-cols-4 gap-2 text-center" aria-label="Time left">
          {parts.map(([value, label]) => (
            <div key={label} className="rounded-lg bg-white/15 py-1.5">
              <p className="text-xl font-black tabular-nums">{pad(value)}</p>
              <p className="text-[10px] font-bold text-red-100">{label}</p>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-sm font-bold">{live ? "👉 अभी Login करें और exam में शामिल हों" : "👉 Login करके exam में शामिल हों — सभी छात्रों के साथ rank"}</p>
    </div>
  );
}

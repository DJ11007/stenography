"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { FALLBACK_SUCCESS_STORIES, type SuccessStory } from "@/lib/success-stories-data";

const FALLBACK = FALLBACK_SUCCESS_STORIES;

export function StudentSuccessCarousel({ stories }: { stories?: readonly SuccessStory[] }) {
  const students = stories?.length ? stories : FALLBACK;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const student = students[active % students.length];
  const show = (index: number) => { setExpanded(false); setActive((index + students.length) % students.length); };

  useEffect(() => {
    if (paused || expanded || students.length < 2) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % students.length), 5000);
    return () => window.clearInterval(timer);
  }, [paused, expanded, students.length]);

  return (
    <section aria-label="Student success stories" className="h-full overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm">
      {/* Real bug found live while verifying the reorg below: the prev/
          next arrows sit at the card's vertical center (top-1/2), which
          used to land on the photo (harmless to overlap slightly) but
          now lands on the stats grid, cutting off "Final marks" text
          under the button. Left/right padding widened (p-5/p-7 ->
          separate px-14/16, py unchanged) so no text content reaches
          under either 44px arrow circle at any card height. */}
      <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }} className="relative min-w-0 h-full px-14 py-5 sm:px-16 sm:py-7">
        <button type="button" onClick={() => show(active - 1)} aria-label="Previous student" className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-blue-700/90 text-white shadow-lg transition hover:scale-110 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
        <button type="button" onClick={() => show(active + 1)} aria-label="Next student" className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-blue-700/90 text-white shadow-lg transition hover:scale-110 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
        {/* Real requested follow-up: the card used to grow/shrink to fit
            whichever student's testimonial happened to be showing, so the
            whole row (this card + the Top Rankers columns beside it, see
            app/page.tsx) visibly resized every time the carousel
            auto-rotated. Fixed by no longer letting the testimonial's own
            length affect this card's height at all: the header row and
            stats stay their natural size, and the blockquote is `flex-1
            min-h-0 overflow-y-auto` -- it fills whatever space is left
            (which is now constant, since nothing here still varies by
            slide) and only scrolls internally in the rare case a
            testimonial doesn't fit, rather than resizing the card around
            it. min-h-0 matters here for the same reason min-w-0 mattered
            for the leaderboard row's name truncation -- a flex child
            can't shrink below its content's intrinsic size (here, the
            full unwrapped text height) without it, so overflow-y-auto
            would otherwise never actually engage. */}
        <article key={student.name} aria-live="polite" className="student-slide flex h-full flex-col">
          {/* Real requested reorganization: the photo moves to the
              top-right corner at its same visual size (w-44/aspect-[4/5],
              unchanged) instead of a left-hand column, freeing the area
              to its left and below for the heading/name/course info,
              with the full stats grid and testimonial spanning the whole
              card width beneath. `flex-col-reverse` + `sm:flex-row` is a
              deliberate trick: on mobile (single column) the LAST DOM
              child renders visually first, so the photo still appears
              above the text exactly like before; at `sm:` it becomes a
              normal left-to-right row (text left, photo right) --
              achieving "top-right on desktop, stacks cleanly on mobile"
              without two different layouts to maintain. object-cover
              keeps every student's photo cropped to the same frame
              regardless of their source image's own proportions. */}
          <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-widest text-green-700">Student success story</p>
              <h2 className="mt-2 text-2xl font-black text-slate-950">{student.name}</h2>
              <p className="mt-1 font-bold text-blue-700">{student.selection}</p>
              <span className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">{student.badge}</span>
            </div>
            <Image src={student.image} alt={student.imageAlt} width={1024} height={1280} unoptimized={!student.image.startsWith("/")} className="mx-auto aspect-[4/5] w-44 shrink-0 rounded-2xl object-cover object-top shadow-md sm:mx-0"/>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">{student.stats.map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-black text-slate-950">{value}</dd></div>)}</dl>
          {/* Owner, 15 Dec 2026: no scroll box inside the quote; 3 lines, then "Read more" (the slides stop while it is open). */}
          <blockquote className={`mt-4 w-full rounded-xl border-l-4 border-amber-400 bg-amber-50 p-4 text-sm font-semibold leading-7 text-slate-800 ${expanded ? "min-h-0 flex-1 overflow-y-auto" : ""}`}>
            <span className={expanded ? "" : "line-clamp-3"}>“{student.review}”</span>
            {student.review.length > 140 && (
              <button type="button" onClick={() => setExpanded((value) => !value)} className="mt-1 block text-xs font-black text-blue-700 hover:underline">
                {expanded ? "Show less ▴" : "Read more ▾"}
              </button>
            )}
          </blockquote>
        </article>
      </div>
      <style jsx>{`@keyframes student-slide-in{from{opacity:0;transform:translateX(48px)}to{opacity:1;transform:translateX(0)}}.student-slide{animation:student-slide-in .45s ease-out}@media(prefers-reduced-motion:reduce){.student-slide{animation:none}}`}</style>
    </section>
  );
}

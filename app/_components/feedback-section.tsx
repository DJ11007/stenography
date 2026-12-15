"use client";
import Image from "next/image";
import { useActionState, useState } from "react";
import { submitFeedback, type FeedbackFormState } from "./feedback-actions";
import type { StudentFeedback } from "@/lib/homepage-content";
import type { SuccessStory } from "@/lib/success-stories-data";

const initialState: FeedbackFormState = {};

// "Student Voices" (owner, 15 Dec 2026: "do something nice for what our students say, so students can see it"): a
// moving wall of the selected students' own words (photo, post, badge, from Admin > Selected Students) mixed with the
// feedback students write here and the admin approves (Admin > Homepage Content). Three columns scrolling at different
// speeds on computers, one running row on phones; paused while pointed at. The share form stays beside it.

type Voice = { key: string; name: string; text: string; photo?: string; tag?: string; rating?: number | null; selected: boolean };

function Stars({ value }: { value?: number | null }) {
  if (!value) return null;
  return <span aria-label={`${value} out of 5 stars`} className="text-sm text-amber-500">{"★".repeat(value)}<span className="text-slate-300">{"★".repeat(5 - value)}</span></span>;
}

function VoiceCard({ voice, clamp = false }: { voice: Voice; clamp?: boolean }) {
  const initials = voice.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  return (
    <figure className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-3">
        {voice.photo
          ? <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-1 ring-slate-200"><Image src={voice.photo} alt="" fill sizes="44px" unoptimized={!voice.photo.startsWith("/")} className="object-cover object-top" /></span>
          : <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-800 text-sm font-bold">{initials || "S"}</span>}
        <figcaption className="min-w-0">
          <p className="truncate font-semibold text-slate-900">{voice.name}</p>
          {voice.tag ? <p className="truncate text-xs font-medium text-slate-500">{voice.tag}</p> : <Stars value={voice.rating} />}
        </figcaption>
        {voice.selected && <span className="ml-auto shrink-0 rounded bg-green-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-green-700 ring-1 ring-green-200">Selected</span>}
      </div>
      <blockquote className={`mt-3 text-sm leading-6 text-slate-700 ${clamp ? "line-clamp-6" : ""}`}>“{voice.text}”</blockquote>
    </figure>
  );
}

// A column that scrolls upward forever (the cards are listed twice so it loops without a gap).
function Column({ voices, seconds, className = "" }: { voices: Voice[]; seconds: number; className?: string }) {
  if (!voices.length) return null;
  return (
    <div className={`voices-col h-[26rem] overflow-hidden ${className}`}>
      <div className="voices-col-track space-y-4" style={{ animationDuration: `${seconds}s` }}>
        {[...voices, ...voices].map((voice, index) => <div key={`${voice.key}-${index}`} aria-hidden={index >= voices.length}><VoiceCard voice={voice} /></div>)}
      </div>
    </div>
  );
}

export function FeedbackSection({ feedback, stories = [], canSubmit }: { feedback: StudentFeedback[]; stories?: readonly SuccessStory[]; canSubmit: boolean }) {
  const [state, action, pending] = useActionState(submitFeedback, initialState);
  const [rating, setRating] = useState(0);

  const voices: Voice[] = [
    ...stories.filter((story) => story.review.trim()).map((story) => ({ key: `s-${story.id ?? story.name}`, name: story.name, text: story.review, photo: story.image, tag: story.badge || story.selection, selected: true })),
    ...feedback.map((item) => ({ key: `f-${item.id}`, name: item.displayName, text: item.message, rating: item.rating, selected: false })),
  ];
  // Spread over three columns (selected students and other feedback mixed), each at its own speed.
  const columns: Voice[][] = [[], [], []];
  voices.forEach((voice, index) => columns[index % 3].push(voice));
  const rated = feedback.filter((item) => item.rating);
  const average = rated.length ? rated.reduce((sum, item) => sum + Number(item.rating), 0) / rated.length : null;

  return (
    <section aria-labelledby="feedback-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Results that speak</p>
          <h2 id="feedback-title" className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]">Our selected students &amp; what they say</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">हमारे छात्रों के अपने शब्द — जिन्होंने यहाँ से तैयारी करके सरकारी नौकरी पाई।</p>
        </div>
        <div className="flex gap-6 text-right">
          <div><p className="text-2xl font-bold text-slate-900">{stories.length}+</p><p className="text-xs text-slate-500">Students selected</p></div>
          {average && <div><p className="text-2xl font-bold text-slate-900">{average.toFixed(1)}<span className="text-amber-500">★</span></p><p className="text-xs text-slate-500">{rated.length} ratings</p></div>}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_19rem]">
        {/* Computers: three upward-scrolling columns. Phones: one running row. */}
        <div className="voices-fade hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-3">
          <Column voices={columns[0]} seconds={Math.max(30, columns[0].length * 9)} />
          <Column voices={columns[1]} seconds={Math.max(36, columns[1].length * 11)} className="mt-8" />
          <Column voices={columns[2]} seconds={Math.max(33, columns[2].length * 10)} className="hidden xl:block" />
        </div>
        <div className="signup-strip -mx-4 overflow-hidden md:hidden">
          <div className="signup-strip-track flex w-max gap-3 px-4" style={{ animationDuration: `${Math.max(30, voices.length * 7)}s` }}>
            {[...voices, ...voices].map((voice, index) => <div key={`${voice.key}-${index}`} aria-hidden={index >= voices.length} className="w-72 shrink-0 self-start"><VoiceCard voice={voice} clamp /></div>)}
          </div>
        </div>

        <div className="self-start rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm">
          <h3 className="text-base font-bold">अपना अनुभव लिखें</h3>
          <p className="text-xs text-slate-500">Share your experience — approved feedback shows here.</p>
          {canSubmit ? (
            <form action={action} className="mt-3 space-y-3">
              <div>
                <span className="text-xs font-bold text-slate-600">Your rating</span>
                <div className="mt-1 flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} type="button" onClick={() => setRating(star)} aria-label={`Rate ${star} out of 5`} aria-pressed={rating === star} className={`text-3xl leading-none transition hover:scale-110 ${star <= rating ? "text-amber-500" : "text-slate-300"}`}>★</button>
                  ))}
                </div>
                <input type="hidden" name="rating" value={rating || ""} />
              </div>
              <textarea name="message" required minLength={10} maxLength={1000} rows={4} placeholder="Samradhi Classes के साथ आपका अनुभव…" className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200" />
              <button type="submit" disabled={pending} className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:opacity-60">{pending ? "Submitting…" : "Submit feedback"}</button>
              {state.message && <p role="status" className={`text-sm font-bold ${state.status === "error" ? "text-red-700" : "text-green-700"}`}>{state.message}</p>}
            </form>
          ) : (
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <p>Samradhi Classes के छात्र Login करके अपना feedback लिख सकते हैं।</p>
              <a href="/login" className="block rounded-lg bg-blue-700 px-4 py-2.5 text-center font-bold text-white transition hover:bg-blue-800">Login करके feedback दें →</a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

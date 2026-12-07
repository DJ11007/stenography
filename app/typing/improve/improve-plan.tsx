"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { AttemptSummary, WeakWord } from "@/lib/student-progress";
import { istDay, lastPracticeDay, priorities, shortDate, stenoPace } from "@/lib/improvement-plan";
import { ENGLISH_KIT, hindiKit } from "../_components/word-drill";
import { DayDrill } from "./day-drill";
import { SpacingHelp } from "../_components/spacing-help";
import { EMPTY_SPACING, mergeSpacing, spacingTotal } from "@/lib/spacing-mistakes";

// My Improvement Plan (owner's request, 5 Dec 2026; changed 6 Dec 2026): the student's own mistakes only -- every word
// typed wrong or missed in all the tests of their last practice day, drilled again and again in full screen -- plus
// the mistake advice that comes from their own results. Speed and "finish the passage" advice and the daily routine
// live in the Speed Booster, so they are not repeated here. Steno parts are shown to steno students only.

type Lang = "English" | "Hindi";
export function ImprovePlan({ attempts, initialLanguage, stenoStudent, weakWords = null, canRecord = false }: { attempts: AttemptSummary[] | null; initialLanguage: Lang | null; stenoStudent: boolean; weakWords?: WeakWord[] | null; canRecord?: boolean }) {
  const own = useMemo(() => (attempts ?? []).filter((attempt) => stenoStudent || !attempt.stenography), [attempts, stenoStudent]);
  const languages = useMemo(() => (["Hindi", "English"] as Lang[]).filter((language) => own.some((attempt) => attempt.language === language)), [own]);
  const [language, setLanguage] = useState<Lang>(initialLanguage && languages.includes(initialLanguage) ? initialLanguage : own[0]?.language ?? "English");
  const list = useMemo(() => own.filter((attempt) => attempt.language === language), [own, language]);
  const kit = useMemo(() => (language === "Hindi" ? hindiKit(list.find((attempt) => attempt.inputSystemId)?.inputSystemId.includes("krutidev") ? "kruti" : "unicode") : ENGLISH_KIT), [language, list]);
  const day = useMemo(() => lastPracticeDay(list), [list]);
  const plan = useMemo(() => priorities(list, language, stenoStudent, day?.attempts ?? []), [list, language, stenoStudent, day]);
  const hasSteno = stenoStudent && list.some((attempt) => attempt.stenography);
  // Space mistakes of the last practice day (owner, 7 Dec 2026), with a space drill made from those passages' words.
  const spacing = useMemo(() => (day ? mergeSpacing(day.attempts.map((attempt) => attempt.spacing ?? EMPTY_SPACING)) : null), [day]);
  const spaceWords = useMemo(() => [...new Set((day?.attempts ?? []).flatMap((attempt) => attempt.sampleWords ?? []))], [day]);

  if (attempts === null) return <p className="mt-6 rounded-2xl bg-amber-50 p-5 font-bold text-amber-900">Please sign in: your plan is made from your own test results.</p>;
  if (!own.length) return <p className="mt-6 rounded-2xl bg-white p-5 font-bold text-slate-700 shadow-sm">Take a few typing tests first -- your plan is made from your own results.</p>;

  return <div className="mt-6 space-y-6">
    {languages.length > 1 && <div role="group" aria-label="Language" className="flex w-fit gap-1 rounded-xl bg-white p-1 shadow-sm">
      {languages.map((item) => <button key={item} type="button" aria-pressed={language === item} onClick={() => setLanguage(item)} className={`rounded-lg px-4 py-1.5 text-sm font-black ${language === item ? "bg-blue-700 text-white" : "text-slate-700 hover:bg-slate-50"}`}>{item === "Hindi" ? "हिन्दी (Hindi)" : "English"}</button>)}
    </div>}

    {day ? <DayDrill key={`${language}:${day.day}`} day={day.day} attempts={day.attempts} language={language} kit={kit} today={day.day === istDay(new Date().toISOString())} weak={weakWords ? weakWords.filter((item) => item.language === language) : null} canRecord={canRecord} />
      : <p className="rounded-2xl bg-white p-5 font-bold text-slate-700 shadow-sm">Take a {language} test: the words you type wrong are drilled here.</p>}

    {spacing && spacingTotal(spacing) > 0 && <div className="[&>section]:mt-0"><SpacingHelp summary={spacing} words={spaceWords} kit={kit} scope={`Your last practice day (${day?.attempts.length ?? 0} test${day?.attempts.length === 1 ? "" : "s"})`} /></div>}

    {plan.length > 0 && <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-slate-950">What your mistakes say <span className="text-sm font-bold text-slate-500">/ आपकी गलतियाँ क्या बताती हैं</span></h2>
      <ol className="mt-4 space-y-4">{plan.map((item, index) => <li key={item.id} className={`rounded-xl border-l-4 p-4 ${index === 0 ? "border-red-500 bg-red-50" : "border-amber-400 bg-amber-50"}`}>
        <p className="text-base font-black text-slate-950">{index + 1}. {item.title} <span className="text-sm font-bold text-slate-500">/ {item.hindi}</span></p>
        <p className="mt-1 text-sm text-slate-800">{item.evidence}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{item.steps.map((step) => <li key={step}>{step}</li>)}</ul>
        {item.link && <Link href={item.link.href} className="mt-3 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-black text-white">{item.link.label} →</Link>}
      </li>)}</ol>
    </section>}

    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-slate-950">Your recent results <span className="text-sm font-bold text-slate-500">/ हाल के परिणाम</span></h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="py-2 pr-3">Date</th><th className="pr-3">Test</th>{hasSteno && <th className="pr-3">Type</th>}<th className="pr-3">Net WPM</th><th className="pr-3">Accuracy</th><th className="pr-3">Wrong / missed</th><th className="pr-3">Half mistakes</th>{hasSteno && <th>Steno: typed / passage</th>}</tr></thead>
          <tbody>{list.slice(0, 15).map((attempt) => {
            const pace = attempt.stenography && attempt.detailed ? stenoPace(attempt) : null;
            return <tr key={attempt.id} className="border-b last:border-0">
              <td className="py-2 pr-3 whitespace-nowrap">{shortDate(attempt.submittedAt)}</td>
              <td className="pr-3 font-bold">{attempt.title}</td>
              {hasSteno && <td className="pr-3">{attempt.stenography ? "Steno" : "Typing"}</td>}
              <td className="pr-3">{attempt.netWpm ?? "-"}</td>
              <td className={`pr-3 ${attempt.accuracy !== null && attempt.requiredAccuracy && attempt.accuracy < attempt.requiredAccuracy ? "font-bold text-red-700" : ""}`}>{attempt.accuracy !== null ? `${attempt.accuracy}%` : "-"}</td>
              <td className="pr-3">{attempt.wrong + attempt.missing}</td>
              <td className="pr-3">{attempt.half}</td>
              {hasSteno && <td className={pace && attempt.notTyped > 10 ? "font-bold text-red-700" : ""}>{pace ? `${pace.reached} / ${attempt.passageWords}${attempt.notTyped ? ` (${attempt.notTyped} not typed)` : ""}` : ""}</td>}
            </tr>;
          })}</tbody>
        </table>
      </div>
    </section>
  </div>;
}

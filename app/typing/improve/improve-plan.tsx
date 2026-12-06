"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { AttemptSummary } from "@/lib/student-progress";
import { priorities, shortDate, stenoPace } from "@/lib/improvement-plan";
import { MistakeCoach } from "../_components/mistake-coach";
import { ENGLISH_KIT, hindiKit } from "../_components/word-drill";

// My Improvement Plan (owner's request, 5 Dec 2026, after a student's SSC steno result): one page that reads the
// student's recent typing and stenography results and says what holds them back most -- not finishing the steno
// passage, skipped words, speed, accuracy, the kind of mistakes -- with numbers from their own tests, what to do, a
// daily routine, and drills of their own wrong words.

type Lang = "English" | "Hindi";
export function ImprovePlan({ attempts, initialLanguage }: { attempts: AttemptSummary[] | null; initialLanguage: Lang | null }) {
  const languages = useMemo(() => (["Hindi", "English"] as Lang[]).filter((language) => attempts?.some((attempt) => attempt.language === language)), [attempts]);
  const [language, setLanguage] = useState<Lang>(initialLanguage && languages.includes(initialLanguage) ? initialLanguage : attempts?.[0]?.language ?? "English");
  const list = useMemo(() => (attempts ?? []).filter((attempt) => attempt.language === language), [attempts, language]);
  const kit = useMemo(() => (language === "Hindi" ? hindiKit(list.find((attempt) => attempt.inputSystemId)?.inputSystemId.includes("krutidev") ? "kruti" : "unicode") : ENGLISH_KIT), [language, list]);
  const plan = useMemo(() => priorities(list, language), [list, language]);
  const hasSteno = list.some((attempt) => attempt.stenography);
  const detailed = list.filter((attempt) => attempt.detailed);

  if (attempts === null) return <p className="mt-6 rounded-2xl bg-amber-50 p-5 font-bold text-amber-900">Please sign in: your plan is made from your own test results.</p>;
  if (!attempts.length) return <p className="mt-6 rounded-2xl bg-white p-5 font-bold text-slate-700 shadow-sm">Take a few typing or stenography tests first -- your plan is made from your own results.</p>;

  return <div className="mt-6 space-y-6">
    {languages.length > 1 && <div role="group" aria-label="Language" className="flex w-fit gap-1 rounded-xl bg-white p-1 shadow-sm">
      {languages.map((item) => <button key={item} type="button" aria-pressed={language === item} onClick={() => setLanguage(item)} className={`rounded-lg px-4 py-1.5 text-sm font-black ${language === item ? "bg-blue-700 text-white" : "text-slate-700 hover:bg-slate-50"}`}>{item === "Hindi" ? "हिन्दी (Hindi)" : "English"}</button>)}
    </div>}

    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-slate-950">What to work on first <span className="text-sm font-bold text-slate-500">/ पहले क्या सुधारें</span></h2>
      <p className="mt-1 text-sm text-slate-600">From your last {list.length} {language} test{list.length === 1 ? "" : "s"}, most important first.</p>
      {plan.length === 0 ? <p className="mt-3 rounded-xl bg-green-50 p-4 font-bold text-green-800">You are on track in your recent tests. Keep the daily routine below and take a full test every day.</p>
        : <ol className="mt-4 space-y-4">{plan.map((item, index) => <li key={item.id} className={`rounded-xl border-l-4 p-4 ${index === 0 ? "border-red-500 bg-red-50" : "border-amber-400 bg-amber-50"}`}>
          <p className="text-base font-black text-slate-950">{index + 1}. {item.title} <span className="text-sm font-bold text-slate-500">/ {item.hindi}</span></p>
          <p className="mt-1 text-sm text-slate-800">{item.evidence}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{item.steps.map((step) => <li key={step}>{step}</li>)}</ul>
          {item.link && <Link href={item.link.href} className="mt-3 inline-block rounded-lg bg-slate-900 px-4 py-2 text-sm font-black text-white">{item.link.label} →</Link>}
        </li>)}</ol>}
    </section>

    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-slate-950">Your recent results <span className="text-sm font-bold text-slate-500">/ हाल के परिणाम</span></h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="py-2 pr-3">Date</th><th className="pr-3">Test</th><th className="pr-3">Type</th><th className="pr-3">Net WPM</th><th className="pr-3">Accuracy</th><th className="pr-3">Wrong / missed</th><th className="pr-3">Half mistakes</th>{hasSteno && <th>Steno: typed / passage</th>}</tr></thead>
          <tbody>{list.slice(0, 15).map((attempt) => {
            const pace = attempt.stenography && attempt.detailed ? stenoPace(attempt) : null;
            return <tr key={attempt.id} className="border-b last:border-0">
              <td className="py-2 pr-3 whitespace-nowrap">{shortDate(attempt.submittedAt)}</td>
              <td className="pr-3 font-bold">{attempt.title}</td>
              <td className="pr-3">{attempt.stenography ? "Steno" : "Typing"}</td>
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

    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-slate-950">Daily routine <span className="text-sm font-bold text-slate-500">/ रोज़ का अभ्यास</span></h2>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
        <li><strong>5 min</strong> -- drill your own wrong words (below).</li>
        <li><strong>15-20 min</strong> -- <Link href={`/typing/speed-booster?tab=burst&lang=${language === "Hindi" ? "hi" : "en"}`} className="font-bold text-blue-700 underline">Speed Booster</Link>: Burst Training and Common Words.</li>
        <li><strong>1 full test</strong> -- {hasSteno ? "a dictation with the full transcription time, watching the half-time checkpoint" : "a typing test in your exam's pattern"}.</li>
        <li><strong>After the result</strong> -- press <strong>Practice My Errors</strong> and type the wrong words until all are right; then come back here.</li>
      </ol>
    </section>

    <div id="mistakes" className="scroll-mt-4"><MistakeCoach key={language} language={language} pairs={detailed.flatMap((attempt) => attempt.pairs)} tests={detailed.length} kit={kit} /></div>
  </div>;
}

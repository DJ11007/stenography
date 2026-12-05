"use client";

import { useMemo, useState } from "react";
import type { TypingResult } from "@/lib/speed-booster";
import { classifyFor, kindsFor, ownWordsDrillAny, repeatedSlips, type AnyKind, type AnyMistake, type MistakePair } from "@/lib/typing-error-patterns";
import { ResultBox, TypingDrill, type Kit } from "./word-drill";

// The student's own word mistakes from recent tests, sorted by kind (English: letters swapped, key next to it ...;
// Hindi: bindu, े-ै, short/long matra, word ending ...), the slips made again and again, and a drill of the student's own
// words or of the kind. Used by Speed Booster -> Fix My Mistakes and by My Improvement Plan (/typing/improve).

export function MistakeCoach({ language, pairs, tests, kit, onDrillDone }: {
  language: "English" | "Hindi"; pairs: MistakePair[] | null; tests: number; kit: Kit; onDrillDone?: (text: string, typed: string, result: TypingResult) => void;
}) {
  const hindi = language === "Hindi";
  const mistakes = useMemo<AnyMistake[]>(() => classifyFor(language, pairs ?? []), [language, pairs]);
  const kinds = kindsFor(language);
  const counts = useMemo(() => {
    const map = new Map<AnyKind, AnyMistake[]>();
    for (const item of mistakes) map.set(item.kind, [...(map.get(item.kind) ?? []), item]);
    return map;
  }, [mistakes]);
  const ranked = kinds.filter((kind) => kind.id !== "other" || counts.has("other")).sort((a, b) => (counts.get(b.id)?.length ?? 0) - (counts.get(a.id)?.length ?? 0));
  const slips = useMemo(() => repeatedSlips(pairs ?? [], 10), [pairs]);
  const [drill, setDrill] = useState<{ text: string; label: string; own?: AnyKind | "all" } | null>(null);
  const [run, setRun] = useState(0);
  const [last, setLast] = useState<TypingResult | null>(null);
  const start = (text: string, label: string, own?: AnyKind | "all") => { if (!text) return; setDrill({ text, label, own }); setLast(null); setRun((count) => count + 1); };
  const total = mistakes.length;
  const wordFont = { fontFamily: hindi ? '"Nirmala UI", Mangal, "Noto Sans Devanagari", sans-serif' : undefined };

  return <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-black text-slate-950">Your mistakes, sorted <span className="text-sm font-bold text-slate-500">/ आपकी गलतियाँ किस तरह की हैं</span></h2>
      {pairs === null ? <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">Sign in and type a few {language} tests: your own mistakes will be sorted here. You can still use the drills below.</p>
        : total === 0 ? <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-800">No word mistakes found in your last {tests} {language} tests. Well done -- keep it up with Burst Training.</p>
        : <p className="mt-1 text-sm text-slate-600">From your last {tests} {language} test{tests === 1 ? "" : "s"}: <strong>{total}</strong> wrongly typed words. Start with the kind at the top -- it costs you the most marks.</p>}
      {slips.length > 0 && <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
        <p className="text-sm font-black text-red-900">Slips you make again and again / बार-बार होने वाली गलतियाँ</p>
        <p className="mt-1.5 text-sm" style={wordFont}>{slips.map((item) => <span key={`${item.original}>${item.typed}`} className="mr-3 inline-block"><span className="font-bold text-green-700">{item.original}</span> → <span className="font-bold text-red-700 line-through decoration-1">{item.typed}</span> <span className="font-sans text-xs font-black text-red-800">×{item.count}</span></span>)}</p>
        <button type="button" onClick={() => start(ownWordsDrillAny(slips.map((item) => ({ ...item, kind: "other" as AnyKind })), "all"), "Your repeated slips")} className="mt-2 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-black text-white">Drill these words</button>
      </div>}
      <ul className="mt-4 space-y-3">
        {ranked.map((kind) => {
          const items = counts.get(kind.id) ?? [];
          const share = total ? Math.round((items.length * 100) / total) : 0;
          const examples = [...new Map(items.map((item) => [`${item.original}>${item.typed}`, item])).values()].slice(0, 6);
          return <li key={kind.id} className="rounded-xl border border-slate-200 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-sm font-black text-slate-900">{kind.title}</strong>
              <span className="text-xs font-bold text-slate-500" style={wordFont}>{kind.hindi}</span>
              {total > 0 && <span className={`ml-auto rounded-lg px-2 py-0.5 text-xs font-black ${share >= 25 ? "bg-red-500 text-white" : share >= 10 ? "bg-amber-400 text-slate-900" : items.length ? "bg-slate-200 text-slate-700" : "bg-green-100 text-green-800"}`}>{items.length ? `${items.length} (${share}%)` : "none"}</span>}
            </div>
            {examples.length > 0 && <p className="mt-1.5 text-sm" style={wordFont}>{examples.map((item, index) => <span key={index} className="mr-3 inline-block"><span className="font-bold text-green-700">{item.original}</span> → <span className="font-bold text-red-700 line-through decoration-1">{item.typed}</span></span>)}</p>}
            <p className="mt-1.5 text-xs leading-5 text-slate-600"><strong>Why:</strong> {kind.why}</p>
            <p className="text-xs leading-5 text-slate-600"><strong>Fix:</strong> {kind.fix}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {items.length > 0 && <button type="button" onClick={() => start(ownWordsDrillAny(mistakes, kind.id), `Your own words: ${kind.title.toLowerCase()}`, kind.id)} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-black text-white">Drill my words</button>}
              {kind.drill && <button type="button" onClick={() => start(kind.drill, `Practice: ${kind.title.toLowerCase()}`)} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-black text-white">Practice drill</button>}
            </div>
          </li>;
        })}
      </ul>
      {total > 0 && <button type="button" onClick={() => start(ownWordsDrillAny(mistakes, "all"), "All my wrong words", "all")} className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-black text-white">Drill all my wrong words</button>}
    </section>
    <section className="rounded-2xl bg-white p-5 shadow-sm lg:sticky lg:top-4 lg:self-start">
      <h2 className="text-lg font-black text-slate-950">Accuracy drill</h2>
      <p className="mt-1 text-sm text-slate-600">Type slowly and perfectly -- aim for 100%. The word turns <span className="rounded bg-red-200 px-1 font-bold text-red-800">red</span> the moment you slip: stop, Backspace and fix it. That trains you to feel the mistake as it happens. Speed comes back by itself once the slips stop.</p>
      {drill ? <>
        <p className="mt-4 text-xs font-black uppercase tracking-wide text-blue-700">{drill.label}</p>
        <div className="mt-2"><TypingDrill key={run} target={drill.text} kit={kit} onDone={({ result, typed }) => { setLast(result); onDrillDone?.(drill.text, typed, result); }} /></div>
        {last && <ResultBox result={last} extra={<div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="mr-auto text-sm font-bold text-slate-700">{last.mistakes === 0 ? "Perfect! Type it once more a little faster." : "Type the same line again until it has no mistakes."}</p>
          <button type="button" onClick={() => start(drill.own ? ownWordsDrillAny(mistakes, drill.own) : drill.text, drill.label, drill.own)} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">Again</button>
        </div>} />}
      </> : <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Choose <strong>Drill my words</strong> or <strong>Practice drill</strong> on the left. Daily: 5 minutes here before your test.</p>}
    </section>
  </div>;
}

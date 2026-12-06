"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { TypingResult } from "@/lib/speed-booster";
import type { InputSystem } from "@/lib/typing-language";
import type { WordAnalysisEntry } from "@/lib/typing-test";
import { ERROR_KINDS, classifyMistake, type ErrorKind } from "@/lib/typing-error-patterns";
import { ENGLISH_KIT, ResultBox, TypingDrill, hindiKit } from "./word-drill";

// "Practice My Errors" on a typing result (owner's request, 5 Dec 2026): only the CORRECT form of every word the student
// got wrong in this test (wrong spelling, half mistake or missed word), each typed a few times in mixed order. After a
// round, the words still typed wrong come back on their own until the student types all of them right. English mistakes
// also get their kind (letters swapped, key next to it, ...) and the fix for the most common one.

type Word = { original: string; typed?: string; kind?: ErrorKind };
const MAX_DRILL_WORDS = 60;

export function drillText(words: string[]) {
  const times = Math.max(1, Math.min(3, Math.floor(MAX_DRILL_WORDS / Math.max(1, words.length))));
  const line = words.flatMap((word) => Array.from({ length: times }, () => word));
  for (let i = line.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [line[i], line[j]] = [line[j], line[i]]; }
  // The same word twice in a row is easy to type without reading it: move it apart when possible.
  for (let i = 1; i < line.length; i += 1) if (line[i] === line[i - 1]) { const k = line.findIndex((word, index) => index > i && word !== line[i]); if (k > 0) [line[i], line[k]] = [line[k], line[i]]; }
  return line.join(" ");
}

export function practiceWordsFrom(entries: WordAnalysisEntry[], english: boolean): Word[] {
  const seen = new Map<string, Word>();
  for (const entry of entries) {
    if (!entry.original || !(entry.status === "half-error" || entry.status === "substituted" || entry.status === "missing")) continue;
    const original = entry.original.trim();
    if (!original || seen.has(original)) continue;
    const typed = entry.status === "missing" ? undefined : entry.typed?.trim();
    seen.set(original, { original, typed, kind: english && typed ? classifyMistake(original, typed) : undefined });
  }
  return [...seen.values()];
}

export function PracticeErrors({ entries, inputSystem }: { entries: WordAnalysisEntry[]; inputSystem: InputSystem }) {
  const english = inputSystem.language !== "Hindi";
  const kit = useMemo(() => (english ? ENGLISH_KIT : hindiKit(inputSystem.inputEncoding === "krutidev-legacy" ? "kruti" : "unicode")), [english, inputSystem.inputEncoding]);
  const words = useMemo(() => practiceWordsFrom(entries, english), [entries, english]);
  const [round, setRound] = useState<{ words: string[]; text: string; number: number }>(() => ({ words: words.map((word) => word.original), text: drillText(words.map((word) => word.original)), number: 1 }));
  const [last, setLast] = useState<{ result: TypingResult; stillWrong: string[] } | null>(null);
  const [run, setRun] = useState(0);
  const start = (list: string[], number: number) => { setRound({ words: list, text: drillText(list), number }); setLast(null); setRun((value) => value + 1); };

  const topKind = useMemo(() => {
    const counts = new Map<ErrorKind, number>();
    for (const word of words) if (word.kind && word.kind !== "other") counts.set(word.kind, (counts.get(word.kind) ?? 0) + 1);
    const [id, count] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [];
    return id && count && count >= 2 ? { ...ERROR_KINDS.find((kind) => kind.id === id)!, count } : null;
  }, [words]);

  const done = (result: TypingResult, typed: string) => {
    const target = round.text.split(/\s+/u), typedWords = typed.trim().split(/\s+/u);
    const stillWrong = [...new Set(target.filter((word, index) => kit.decode(typedWords[index] ?? "") !== word))];
    setLast({ result, stillWrong });
  };

  return <section id="practice-errors" className="mt-6 rounded-3xl border-2 border-purple-200 bg-white p-4 shadow sm:p-7 print:hidden">
    <h2 className="text-xl font-black text-slate-950">Practice my errors <span className="text-base font-bold text-slate-500">/ गलत शब्दों का अभ्यास</span></h2>
    {words.length === 0 ? <p className="mt-3 rounded-xl bg-green-50 p-4 font-bold text-green-800">No wrong or missed words in this test -- nothing to practise. Well done!</p> : <>
      <p className="mt-1 text-sm text-slate-600">The correct form of the <strong>{words.length}</strong> word{words.length === 1 ? "" : "s"} you typed wrong or missed in this test, mixed. Type slowly and correctly: the word turns <span className="rounded bg-red-200 px-1 font-bold text-red-800">red</span> the moment you slip -- stop, Backspace and fix it. Words you still get wrong come back in the next round.</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {words.map((word) => <li key={word.original} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-sm" lang={english ? "en" : "hi"}>
          <span className="font-bold text-green-700" style={{ fontFamily: kit.fontFamily }}>{kit.display(word.original)}</span>
          <span className="text-slate-400"> ← </span>
          {word.typed ? <span className="font-bold text-red-700 line-through decoration-1" style={{ fontFamily: kit.fontFamily }}>{kit.display(word.typed)}</span> : <span className="text-xs font-bold text-slate-500">missed</span>}
          {word.kind && word.kind !== "other" && <span className="ml-1.5 text-[11px] font-bold text-slate-500">({ERROR_KINDS.find((kind) => kind.id === word.kind)?.title.toLowerCase()})</span>}
        </li>)}
      </ul>
      {topKind && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-950"><strong>Most of your slips: {topKind.title.toLowerCase()} ({topKind.count}).</strong> {topKind.fix}</p>}
      <p className="mt-5 text-xs font-black uppercase tracking-wide text-purple-700">Round {round.number}{round.number > 1 ? ` -- ${round.words.length} word${round.words.length === 1 ? "" : "s"} still to fix` : ""}</p>
      <div className="mt-2"><TypingDrill key={run} target={round.text} kit={kit} onDone={({ result, typed }) => done(result, typed)} /></div>
      {last && <ResultBox result={last.result} extra={<div className="mt-3 flex flex-wrap items-center gap-2">
        {last.stillWrong.length ? <>
          <p className="mr-auto text-sm font-bold text-slate-700">Still wrong: <span className="text-red-700" style={{ fontFamily: kit.fontFamily }}>{last.stillWrong.map((word) => kit.display(word)).join(", ")}</span></p>
          <button type="button" onClick={() => start(last.stillWrong, round.number + 1)} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-black text-white">Practise these {last.stillWrong.length} again</button>
        </> : <p className="mr-auto text-sm font-black text-green-700">All correct! Type them once more, a little faster.</p>}
        <button type="button" onClick={() => start(words.map((word) => word.original), 1)} className="rounded-lg border border-purple-700 bg-white px-4 py-2 text-sm font-black text-purple-800">All my error words again</button>
      </div>} />}
      {english && <p className="mt-4 text-sm text-slate-600">Mistakes from all your recent tests, sorted by kind with drills: <Link href="/typing/speed-booster" className="font-bold text-blue-700 underline">Speed Booster → Fix My Mistakes</Link>.</p>}
    </>}
  </section>;
}

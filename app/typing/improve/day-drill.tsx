"use client";

import { useMemo, useState } from "react";
import type { TypingResult } from "@/lib/speed-booster";
import type { AttemptSummary } from "@/lib/student-progress";
import { classifyFor, kindsFor, type AnyKind } from "@/lib/typing-error-patterns";
import { FullScreenButton, useFullScreenBox } from "../_components/full-screen-box";
import { drillText } from "../_components/practice-errors";
import { ResultBox, TypingDrill, type Kit } from "../_components/word-drill";

// My Improvement Plan's drill (owner, 6 Dec 2026): every word the student typed wrong or missed in all the tests of
// their last practice day, drilled again and again -- the words still wrong come back in the next round until all are
// right. Everything (the words, the drill, the result and the next round) stays inside one full-screen box, so the
// student never has to leave full screen or go back a page.

type Word = { original: string; typed?: string; kind?: AnyKind };
const longDay = (day: string) => new Date(`${day}T12:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

export function DayDrill({ day, attempts, language, kit, today }: { day: string; attempts: AttemptSummary[]; language: "English" | "Hindi"; kit: Kit; today: boolean }) {
  const words = useMemo<Word[]>(() => {
    const seen = new Map<string, Word>();
    const kinds = new Map(classifyFor(language, attempts.flatMap((attempt) => attempt.pairs)).map((item) => [item.original, item]));
    for (const attempt of attempts) {
      for (const pair of attempt.pairs) if (!seen.has(pair.original)) seen.set(pair.original, { original: pair.original, typed: pair.typed, kind: kinds.get(pair.original)?.kind });
      for (const word of attempt.missed) if (!seen.has(word)) seen.set(word, { original: word });
    }
    return [...seen.values()];
  }, [attempts, language]);
  const kindTitle = (kind?: AnyKind) => (kind && kind !== "other" ? kindsFor(language).find((item) => item.id === kind)?.title.toLowerCase() : undefined);
  const all = useMemo(() => words.map((word) => word.original), [words]);
  const [round, setRound] = useState<{ words: string[]; text: string; number: number } | null>(null);
  const [last, setLast] = useState<{ result: TypingResult; stillWrong: string[] } | null>(null);
  const [run, setRun] = useState(0);
  const { ref: boxRef, isFull, toggle, boxClass } = useFullScreenBox<HTMLElement>();
  const start = (list: string[], number: number) => { setRound({ words: list, text: drillText(list), number }); setLast(null); setRun((value) => value + 1); };
  const begin = () => { start(all, 1); if (!isFull) toggle(); };
  const done = (result: TypingResult, typed: string) => {
    if (!round) return;
    const target = round.text.split(/\s+/u), typedWords = typed.trim().split(/\s+/u);
    setLast({ result, stillWrong: [...new Set(target.filter((word, index) => kit.decode(typedWords[index] ?? "") !== word))] });
  };
  const tests = attempts.length;

  // Full screen (owner, 7 Dec 2026): only the drill -- the list of mistakes stays on the page, and the text and typing
  // area share the screen equally, each scrolling on its own, like the typing test.
  const drilling = isFull && round !== null;
  return <section id="day-drill" ref={boxRef} className={`scroll-mt-4 ${isFull ? `${boxClass} ${drilling ? "flex flex-col !overflow-hidden" : ""}` : "rounded-2xl bg-white p-5 shadow-sm"}`} style={isFull ? { margin: 0 } : undefined} lang={language === "Hindi" ? "hi" : "en"}>
    <div className="flex flex-wrap items-start gap-3">
      <div className="mr-auto">
        <h2 className="text-lg font-black text-slate-950">{today ? "Today's" : "Your last practice day's"} mistakes <span className="text-sm font-bold text-slate-500">/ {today ? "आज" : "पिछले अभ्यास दिन"} की गलतियाँ</span></h2>
        <p className="mt-1 text-sm text-slate-600">{longDay(day)} · {tests} {language} test{tests === 1 ? "" : "s"} · <strong>{words.length}</strong> word{words.length === 1 ? "" : "s"} typed wrong or missed.</p>
      </div>
      {round && <FullScreenButton isFull={isFull} onToggle={toggle} />}
    </div>

    {words.length === 0 ? <p className="mt-3 rounded-xl bg-green-50 p-4 font-bold text-green-800">No wrong or missed words on this day. Well done!</p> : <>
      {!drilling && <ul className="mt-3 flex max-h-48 flex-wrap gap-2 overflow-y-auto">
        {words.map((word) => <li key={word.original} className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-sm">
          <span className="font-bold text-green-700" style={{ fontFamily: kit.fontFamily }}>{kit.display(word.original)}</span>
          <span className="text-slate-400"> ← </span>
          {word.typed ? <span className="font-bold text-red-700 line-through decoration-1" style={{ fontFamily: kit.fontFamily }}>{kit.display(word.typed)}</span> : <span className="text-xs font-bold text-slate-500">missed</span>}
          {kindTitle(word.kind) && <span className="ml-1.5 text-[11px] font-bold text-slate-500">({kindTitle(word.kind)})</span>}
        </li>)}
      </ul>}

      {!round ? <button type="button" onClick={begin} className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-base font-black text-white hover:bg-blue-800">⛶ Start the drill in full screen / अभ्यास शुरू करें</button> : <>
        <p className={`${drilling ? "mt-2" : "mt-5"} text-xs font-black uppercase tracking-wide text-blue-700`}>Round {round.number}{round.number > 1 ? ` -- ${round.words.length} word${round.words.length === 1 ? "" : "s"} still to fix` : ` -- all ${round.words.length} words`}
          <span className="ml-2 font-bold normal-case tracking-normal text-slate-600">Type slowly and correctly: a word turns <span className="rounded bg-red-200 px-1 font-bold text-red-800">red</span> the moment you slip -- stop, Backspace and fix it.</span></p>
        <div className={drilling ? "mt-2 min-h-0 flex-1" : "mt-2"}><TypingDrill key={run} target={round.text} kit={kit} ownFullScreen={false} fill={drilling} onDone={({ result, typed }) => done(result, typed)} /></div>
        {last && <div className={drilling ? "max-h-[40vh] flex-none overflow-y-auto" : ""}><ResultBox result={last.result} extra={<div className="mt-3 flex flex-wrap items-center gap-2">
          {last.stillWrong.length ? <>
            <p className="mr-auto text-sm font-bold text-slate-700">Still wrong: <span className="text-red-700" style={{ fontFamily: kit.fontFamily }}>{last.stillWrong.map((word) => kit.display(word)).join(", ")}</span></p>
            <button type="button" onClick={() => start(last.stillWrong, round.number + 1)} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">Practise these {last.stillWrong.length} again</button>
          </> : <p className="mr-auto text-sm font-black text-green-700">All correct! Type them once more, a little faster.</p>}
          <button type="button" onClick={() => start(all, 1)} className="rounded-lg border border-blue-700 bg-white px-4 py-2 text-sm font-black text-blue-800">All {all.length} words again</button>
        </div>} /></div>}
      </>}
    </>}
  </section>;
}

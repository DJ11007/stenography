"use client";

import { useMemo, useState } from "react";
import type { TypingResult } from "@/lib/speed-booster";
import type { AttemptSummary, WeakWord } from "@/lib/student-progress";
import { classifyFor, kindsFor, type AnyKind } from "@/lib/typing-error-patterns";
import { loadWordBank, lookAlikeWords } from "@/lib/look-alike-words";
import { createClient } from "@/lib/supabase/client";
import { FullScreenButton, useFullScreenBox } from "../_components/full-screen-box";
import { drillText } from "../_components/practice-errors";
import { ResultBox, TypingDrill, type Kit } from "../_components/word-drill";

// My Improvement Plan's drill (owner, 6 Dec 2026): every word the student typed wrong or missed in all the tests of
// their last practice day, drilled again and again -- the words still wrong come back in the next round until all are
// right. Everything (the words, the drill, the result and the next round) stays inside one full-screen box, so the
// student never has to leave full screen or go back a page.
// Until strong (owner, 7 Dec 2026): every round is saved (migration 202612071000, record_drill_words). A word is strong
// after it is typed right on 3 different days; weak words from earlier days join the drill until then. From round 2,
// each word still wrong brings 2 new words with the same tricky part (lib/look-alike-words.ts), so the student
// practises the pattern and not one word by heart.

type Word = { original: string; typed?: string; kind?: AnyKind; carried?: boolean };
type Strength = { weak: number; improving: number; strong: number };
const longDay = (day: string) => new Date(`${day}T12:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
const CARRY = 40; // older weak words added to a day's drill at most
const STRONG_DAYS = 3;

export function DayDrill({ day, attempts, language, kit, today, weak = null, canRecord = false }: { day: string; attempts: AttemptSummary[]; language: "English" | "Hindi"; kit: Kit; today: boolean; weak?: WeakWord[] | null; canRecord?: boolean }) {
  const dayWords = useMemo<Word[]>(() => {
    const seen = new Map<string, Word>();
    const kinds = new Map(classifyFor(language, attempts.flatMap((attempt) => attempt.pairs)).map((item) => [item.original, item]));
    for (const attempt of attempts) {
      for (const pair of attempt.pairs) if (!seen.has(pair.original)) seen.set(pair.original, { original: pair.original, typed: pair.typed, kind: kinds.get(pair.original)?.kind });
      for (const word of attempt.missed) if (!seen.has(word)) seen.set(word, { original: word });
    }
    return [...seen.values()];
  }, [attempts, language]);
  // Weak words from earlier days (not strong yet, not already in today's list), latest mistakes first.
  const carried = useMemo<Word[]>(() => {
    const today = new Set(dayWords.map((word) => word.original));
    return (weak ?? []).filter((item) => item.rightDays < STRONG_DAYS && !today.has(item.word)).slice(0, CARRY).map((item) => ({ original: item.word, typed: item.typed ?? undefined, carried: true }));
  }, [weak, dayWords]);
  const words = useMemo(() => [...dayWords, ...carried], [dayWords, carried]);
  const [strength, setStrength] = useState<Strength | null>(() => weak ? { weak: weak.filter((item) => item.rightDays === 0).length, improving: weak.filter((item) => item.rightDays > 0 && item.rightDays < STRONG_DAYS).length, strong: weak.filter((item) => item.rightDays >= STRONG_DAYS).length } : null);
  const kindTitle = (kind?: AnyKind) => (kind && kind !== "other" ? kindsFor(language).find((item) => item.id === kind)?.title.toLowerCase() : undefined);
  const all = useMemo(() => words.map((word) => word.original), [words]);
  const mistakeWords = useMemo(() => new Set(all), [all]);
  const [round, setRound] = useState<{ words: string[]; text: string; number: number; fix: number; added: number; left: number } | null>(null);
  const [last, setLast] = useState<{ result: TypingResult; stillWrong: { word: string; typed: string }[]; untyped: string[]; next: string[]; added: number } | null>(null);
  const [run, setRun] = useState(0);
  const [bank, setBank] = useState<string[]>([]);
  const { ref: boxRef, isFull, toggle, boxClass } = useFullScreenBox<HTMLElement>();
  const start = (list: string[], number: number, added = 0, left = 0) => { setRound({ words: list, text: drillText(list), number, fix: list.length - added - left, added, left }); setLast(null); setRun((value) => value + 1); };
  const begin = () => { start(all, 1); if (!isFull) toggle(); void loadWordBank(language).then(setBank); };
  const done = (result: TypingResult, typed: string) => {
    if (!round) return;
    // `typed` comes back from TypingDrill already decoded to Unicode (Kruti Dev included): compare it as it is.
    const target = round.text.split(/\s+/u), typedWords = typed.trim().split(/\s+/u).filter(Boolean);
    // A word counts as right only if every time it came up in the round it was typed right. Words not reached before
    // Enter are not mistakes (owner, 7 Dec 2026: stopping after 4 words put all 263 others in "still to fix"): they
    // come back in the next round as "not typed yet" and are not saved as wrong.
    const wrong = new Map<string, string>();
    target.forEach((word, index) => { if (index >= typedWords.length) return; const got = typedWords[index].normalize("NFC"); if (got !== word && !wrong.has(word)) wrong.set(word, got); });
    const untyped = [...new Set(target.slice(typedWords.length))].filter((word) => !wrong.has(word) && !target.slice(0, typedWords.length).includes(word));
    const stillWrong = [...wrong].map(([word, got]) => ({ word, typed: got }));
    const right = [...new Set(target.slice(0, typedWords.length))].filter((word) => !wrong.has(word) && mistakeWords.has(word));
    // Next round: the words still wrong, plus 2 new words with the same tricky part for each (when the bank has them).
    const avoid = new Set([...round.words, ...wrong.keys(), ...untyped]);
    const extra: string[] = [];
    for (const item of stillWrong) for (const word of lookAlikeWords(bank, item.word, item.typed || undefined, avoid, 2)) { avoid.add(word); extra.push(word); }
    setLast({ result, stillWrong, untyped, next: [...stillWrong.map((item) => item.word), ...untyped, ...extra.slice(0, 40)], added: Math.min(extra.length, 40) });
    if (canRecord && (stillWrong.length || right.length)) {
      void createClient().rpc("record_drill_words", { p_language: language, p_wrong: stillWrong.filter((item) => item.typed).map((item) => ({ word: item.word, typed: item.typed })), p_right: right })
        .then(({ data, error }) => { if (!error && data) setStrength(data as Strength); });
    }
  };
  const tests = attempts.length;

  // Full screen (owner, 7 Dec 2026): only the drill -- the list of mistakes stays on the page, and the text and typing
  // area share the screen equally, each scrolling on its own, like the typing test.
  const drilling = isFull && round !== null;
  return <section id="day-drill" ref={boxRef} className={`scroll-mt-4 ${isFull ? `${boxClass} ${drilling ? "flex flex-col !overflow-hidden" : ""}` : "rounded-2xl bg-white p-5 shadow-sm"}`} style={isFull ? { margin: 0 } : undefined} lang={language === "Hindi" ? "hi" : "en"}>
    <div className="flex flex-wrap items-start gap-3">
      <div className="mr-auto">
        <h2 className="text-lg font-black text-slate-950">{today ? "Today's" : "Your last practice day's"} mistakes <span className="text-sm font-bold text-slate-500">/ {today ? "आज" : "पिछले अभ्यास दिन"} की गलतियाँ</span></h2>
        <p className="mt-1 text-sm text-slate-600">{longDay(day)} · {tests} {language} test{tests === 1 ? "" : "s"} · <strong>{dayWords.length}</strong> word{dayWords.length === 1 ? "" : "s"} typed wrong or missed{carried.length ? <> + <strong>{carried.length}</strong> weak word{carried.length === 1 ? "" : "s"} from earlier days</> : null}.</p>
        {strength && !drilling && <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs font-bold" title="A word becomes strong when you type it right on 3 different days. Typing it wrong again starts it over.">
          <span className="rounded bg-red-100 px-2 py-0.5 text-red-800">Weak / कमजोर: {strength.weak}</span>
          <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">Improving / सुधर रहे: {strength.improving}</span>
          <span className="rounded bg-green-100 px-2 py-0.5 text-green-800">Strong / पक्के: {strength.strong}</span>
          <span className="font-normal text-slate-500">A word is strong after it is typed right on {STRONG_DAYS} different days. / {STRONG_DAYS} अलग-अलग दिन सही टाइप करने पर शब्द पक्का।</span>
        </p>}
      </div>
      {round && <FullScreenButton isFull={isFull} onToggle={toggle} />}
    </div>

    {words.length === 0 ? <p className="mt-3 rounded-xl bg-green-50 p-4 font-bold text-green-800">No wrong or missed words on this day{weak ? " and no weak words left" : ""}. Well done!</p> : <>
      {!drilling && <ul className="mt-3 flex max-h-48 flex-wrap gap-2 overflow-y-auto">
        {words.map((word) => <li key={word.original} className={`rounded-lg border px-2.5 py-1 text-sm ${word.carried ? "border-amber-200 bg-amber-50" : "border-slate-200 bg-slate-50"}`} title={word.carried ? "A weak word from an earlier day" : undefined}>
          <span className="font-bold text-green-700" style={{ fontFamily: kit.fontFamily }}>{kit.display(word.original)}</span>
          <span className="text-slate-400"> ← </span>
          {word.typed ? <span className="font-bold text-red-700 line-through decoration-1" style={{ fontFamily: kit.fontFamily }}>{kit.display(word.typed)}</span> : <span className="text-xs font-bold text-slate-500">missed</span>}
          {kindTitle(word.kind) && <span className="ml-1.5 text-[11px] font-bold text-slate-500">({kindTitle(word.kind)})</span>}
          {word.carried && <span className="ml-1.5 text-[11px] font-bold text-amber-700">(earlier day)</span>}
        </li>)}
      </ul>}

      {!round ? <button type="button" onClick={begin} className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-base font-black text-white hover:bg-blue-800">⛶ Start the drill in full screen / अभ्यास शुरू करें</button> : <>
        <p className={`${drilling ? "mt-2" : "mt-5"} text-xs font-black uppercase tracking-wide text-blue-700`}>Round {round.number}{round.number > 1 ? ` -- ${round.fix} word${round.fix === 1 ? "" : "s"} still to fix${round.left ? ` + ${round.left} not typed yet` : ""}${round.added ? ` + ${round.added} new word${round.added === 1 ? "" : "s"} with the same mistake` : ""}` : ` -- all ${round.words.length} words`}
          <span className="ml-2 font-bold normal-case tracking-normal text-slate-600">Type slowly and correctly: a word turns <span className="rounded bg-red-200 px-1 font-bold text-red-800">red</span> the moment you slip -- stop, Backspace and fix it.</span></p>
        <div className={drilling ? "mt-2 min-h-0 flex-1" : "mt-2"}><TypingDrill key={run} target={round.text} kit={kit} ownFullScreen={false} fill={drilling} onDone={({ result, typed }) => done(result, typed)} /></div>
        {last && <div className={drilling ? "max-h-[40vh] flex-none overflow-y-auto" : ""}><ResultBox result={last.result} extra={<div className="mt-3 flex flex-wrap items-center gap-2">
          {/* Owner, 7 Dec 2026: the wrong words are not listed after a round (they come back in the next round). */}
          {last.stillWrong.length || last.untyped.length ? <>
            <p className="mr-auto text-sm font-bold text-slate-700">{last.stillWrong.length ? <><span className="text-red-700">{last.stillWrong.length}</span> word{last.stillWrong.length === 1 ? "" : "s"} still wrong / गलत शब्द</> : <span className="text-green-700">No mistakes / कोई गलती नहीं</span>}{last.untyped.length ? ` · ${last.untyped.length} not typed yet / बाकी` : ""}</p>
            <button type="button" onClick={() => start(last.next, round.number + 1, last.added, last.untyped.length)} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white">Next round / अगला राउंड: {last.next.length} words</button>
          </> : <p className="mr-auto text-sm font-black text-green-700">All correct! Type them once more, a little faster.</p>}
          <button type="button" onClick={() => start(all, 1)} className="rounded-lg border border-blue-700 bg-white px-4 py-2 text-sm font-black text-blue-800">All {all.length} words again</button>
        </div>} /></div>}
      </>}
    </>}
  </section>;
}

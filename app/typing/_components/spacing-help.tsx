"use client";

import { useMemo, useRef, useState } from "react";
import { showSpaces, spacingTotal, type SpacingSummary } from "@/lib/spacing-mistakes";
import type { Kit } from "./word-drill";

// Space mistakes (owner, 7 Dec 2026): what kind of space slips the student makes, why they happen and how to stop
// them, plus a space drill -- short lines where one tap of the space bar between words is the whole task. Shown under
// a typing result and on My Improvement Plan, only when there were space mistakes.

const UNICODE_FONT = '"Nirmala UI", Mangal, "Noto Sans Devanagari", Arial, sans-serif';

export function SpacingHelp({ summary, words, kit, scope }: { summary: SpacingSummary; words: string[]; kit: Kit; scope: string }) {
  const [drill, setDrill] = useState(false);
  const total = spacingTotal(summary);
  if (!total) return null;
  const tips = [
    summary.extra > 0 && { title: "Extra space / दो बार स्पेस", text: "The thumb stays resting on the space bar, or presses it hard, so it fires twice. Tap the space bar once and lift the thumb straight away -- like touching a hot plate. / स्पेस बार पर अंगूठा टिका न रखें: एक बार हल्का दबाएँ और तुरंत उठा लें।" },
    summary.joined > 0 && { title: "Missing space / स्पेस छूटा", text: "You start the next word before the space: the eyes run ahead of the fingers. Finish the word, tap space once, then start the next word: word -- tap -- word. / शब्द पूरा करें, एक बार स्पेस दबाएँ, फिर अगला शब्द।" },
    summary.split > 0 && { title: "Word broken by a space / शब्द के बीच स्पेस", text: "The thumb taps space in the middle of a long word, often while the other hand looks for a key. Keep the thumb off the bar until the whole word is typed. / लंबे शब्द में बीच में स्पेस न दबाएँ -- पूरा शब्द टाइप करके ही स्पेस दें।" },
  ].filter(Boolean) as { title: string; text: string }[];
  return <section aria-label="Space mistakes" className="mt-6 rounded-2xl border-l-4 border-amber-500 bg-amber-50 p-5 print:break-inside-avoid">
    <h2 className="text-lg font-black text-slate-950">Space mistakes <span className="text-sm font-bold text-slate-600">/ स्पेस की गलतियाँ</span></h2>
    <p className="mt-1 text-sm text-slate-700">{scope}: <strong>{total}</strong> space mistake{total === 1 ? "" : "s"} -- each one costs a half mistake in RSMSSB and CPCT tests.</p>
    <dl className="mt-3 grid grid-cols-3 gap-2 sm:max-w-lg">
      <Count label="Extra space" hindi="दो स्पेस" value={summary.extra} />
      <Count label="Missing space" hindi="स्पेस छूटा" value={summary.joined} />
      <Count label="Word broken" hindi="शब्द टूटा" value={summary.split} />
    </dl>
    {summary.examples.length > 0 && <ul className="mt-3 flex flex-wrap gap-2" style={{ fontFamily: UNICODE_FONT }}>
      {summary.examples.map((example, index) => <li key={index} className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-sm">
        <span className="font-bold text-red-700">{showSpaces(example.typed)}</span>
        <span className="text-slate-400"> → </span>
        <span className="font-bold text-green-700">{showSpaces(example.original)}</span>
      </li>)}
    </ul>}
    <ul className="mt-3 space-y-2">{tips.map((tip) => <li key={tip.title} className="text-sm text-slate-800"><strong>{tip.title}:</strong> {tip.text}</li>)}</ul>
    {words.length >= 6 && (!drill
      ? <button type="button" onClick={() => setDrill(true)} className="mt-4 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-black text-white hover:bg-amber-700 print:hidden">Space drill / स्पेस अभ्यास →</button>
      : <SpaceDrill words={words} kit={kit} onClose={() => setDrill(false)} />)}
  </section>;
}

function Count({ label, hindi, value }: { label: string; hindi: string; value: number }) {
  return <div className={`rounded-xl border bg-white px-3 py-2 ${value ? "border-amber-300" : "border-slate-200 opacity-60"}`}>
    <dt className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{label} <span className="normal-case">/ {hindi}</span></dt>
    <dd className="text-xl font-black text-slate-950">{value}</dd>
  </div>;
}

const LINE_WORDS = 6;
const CLEAN_TARGET = 3;
const shuffled = (list: string[]) => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };

/** Short lines; a double space, a space at the start, or a word run into the next one stops the student at once.
 *  Done after CLEAN_TARGET lines in a row with no space slip. */
export function SpaceDrill({ words, kit, onClose }: { words: string[]; kit: Kit; onClose?: () => void }) {
  const pool = useMemo(() => [...new Set(words.map((word) => word.trim()).filter(Boolean))], [words]);
  const makeLine = () => shuffled(pool).slice(0, LINE_WORDS);
  const [line, setLine] = useState<string[]>(makeLine);
  const [typed, setTyped] = useState("");
  const [slip, setSlip] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [clean, setClean] = useState(0);
  const [slips, setSlips] = useState(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const done = clean >= CLEAN_TARGET;

  const spaceSlip = (value: string): string | null => {
    if (/^\s/.test(value)) return "Space at the start -- delete it. / शुरुआत में स्पेस है -- हटाएँ।";
    if (/ {2,}|\n/.test(value)) return "Double space! Press Backspace once. / दो स्पेस! एक बार Backspace दबाएँ।";
    const parts = value.split(" ");
    const index = parts.length - 1;
    const current = kit.decode(parts[index] ?? "");
    const target = line[index] ?? "";
    const next = line[index + 1];
    if (next && target && current.length > target.length && current.startsWith(target)) return "Missing space after the word -- go back and tap space once. / शब्द के बाद स्पेस छूटा -- वापस जाकर एक स्पेस दें।";
    return null;
  };

  const change = (value: string) => {
    if (done) return;
    // While a slip is on screen only deleting is allowed: the student must fix it before going on.
    if (slip && value.length > typed.length) return;
    const found = spaceSlip(value);
    if (found && !slip) { setSlips((count) => count + 1); setDirty(true); }
    setSlip(found);
    setTyped(value);
    const parts = value.trimEnd().split(" ");
    const finished = !found && parts.length === line.length && (value.endsWith(" ") || kit.decode(parts.at(-1) ?? "") === line.at(-1));
    if (finished) {
      const wasClean = !dirty;
      setClean((count) => (wasClean ? count + 1 : 0));
      setLine(makeLine()); setTyped(""); setDirty(false); setSlip(null);
    }
  };
  const restart = () => { setClean(0); setSlips(0); setLine(makeLine()); setTyped(""); setDirty(false); setSlip(null); inputRef.current?.focus(); };

  const typedParts = typed.split(" ");
  return <div className="mt-4 rounded-xl bg-white p-4 shadow-sm" lang={kit.lang}>
    <div className="flex flex-wrap items-center gap-3">
      <p className="mr-auto text-sm font-black text-slate-900">Space drill / स्पेस अभ्यास -- word, one tap, word. {CLEAN_TARGET} clean lines in a row.</p>
      <p className="text-sm font-bold text-slate-700">Clean lines: <span className="text-green-700">{Math.min(clean, CLEAN_TARGET)} / {CLEAN_TARGET}</span> · Space slips: <span className="text-red-700">{slips}</span></p>
      {onClose && <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-black">Close</button>}
    </div>
    {done ? <div className="mt-3 rounded-xl bg-green-50 p-4">
      <p className="font-black text-green-800">{CLEAN_TARGET} clean lines in a row -- your spacing is steady! / बहुत बढ़िया!</p>
      <button type="button" onClick={restart} className="mt-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-black text-white">Practise again</button>
    </div> : <>
      <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 leading-10" style={{ fontFamily: kit.fontFamily, fontSize: kit.lang === "hi" ? "24px" : "20px" }} aria-label="Line to type">
        {line.map((word, index) => {
          const isDone = index < typedParts.length - 1;
          const isCurrent = index === typedParts.length - 1;
          return <span key={index}><span className={isDone ? (kit.decode(typedParts[index] ?? "") === word ? "text-green-700" : "text-red-700") : isCurrent ? "rounded bg-yellow-100 px-0.5 underline decoration-2" : ""}>{kit.display(word)}</span>{index < line.length - 1 && <span className="mx-0.5 rounded bg-blue-100 px-1 text-xs font-black text-blue-700" style={{ fontFamily: UNICODE_FONT }}>␣</span>}</span>;
        })}
      </p>
      <textarea ref={inputRef} autoFocus value={typed} onChange={(event) => change(event.target.value)} onPaste={(event) => event.preventDefault()}
        onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} spellCheck={false} rows={2} aria-label="Type the line"
        className={`mt-3 w-full resize-none rounded-xl border-2 p-3 outline-none ${slip ? "border-red-500 bg-red-50" : "border-blue-300 focus:border-blue-600"}`}
        style={{ fontFamily: kit.fontFamily, fontSize: kit.lang === "hi" ? "22px" : "18px" }} />
      <p role="status" className={`mt-2 min-h-6 text-sm font-black ${slip ? "text-red-700" : "text-slate-500"}`}>{slip ?? "One light tap of the space bar between words -- no more, no less. / शब्दों के बीच सिर्फ एक हल्का स्पेस।"}</p>
    </>}
  </div>;
}

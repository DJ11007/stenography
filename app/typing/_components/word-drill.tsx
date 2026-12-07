"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BURST_LEVELS, BURST_PASS_WPM, COMMON_EXAM_WORDS, RHYTHM_PASSAGES, commonWordsDrill, scoreTyping, type BurstLevel, type TypingResult } from "@/lib/speed-booster";
import { HINDI_BURST_LEVELS, HINDI_COMMON_WORDS, HINDI_RHYTHM_PASSAGES, hindiCommonWordsDrill } from "@/lib/speed-booster-hindi";
import { krutiDevToUnicode, unicodeToKrutiDev } from "@/lib/hindi-font-converter";
import { FullScreenButton, useFullScreenBox } from "./full-screen-box";

// The word-by-word typing drill used by the Speed Booster and by "Practice My Errors" on a typing result: the text is
// shown word by word (green when right, red when wrong, the current word turns red the moment it goes wrong), English or
// Hindi (Unicode or Kruti Dev 010 -- drill text is Unicode, shown converted, typed keys decoded back before checking).

export type HindiInput = "unicode" | "kruti";
type Lang = "en" | "hi";

export type Kit = {
  lang: Lang;
  fontFamily: string;
  display: (unicode: string) => string; // what is shown (Kruti Dev: legacy keys shown through its font)
  decode: (typed: string) => string; // typed text back to Unicode for checking
  levels: BurstLevel[];
  passWpm: number;
  rhythmPassages: string[];
  commonWords: string[];
  commonDrill: () => string;
};

export const ARIAL = "Arial, Helvetica, sans-serif";
export const MANGAL = '"Nirmala UI", Mangal, "Noto Sans Devanagari", sans-serif';
export const HINDI_PASS_WPM = 40;
export const ENGLISH_KIT: Kit = { lang: "en", fontFamily: ARIAL, display: (text) => text, decode: (text) => text, levels: BURST_LEVELS, passWpm: BURST_PASS_WPM, rhythmPassages: RHYTHM_PASSAGES, commonWords: COMMON_EXAM_WORDS, commonDrill: () => commonWordsDrill(30) };
export const hindiKit = (input: HindiInput): Kit => ({
  lang: "hi",
  fontFamily: input === "kruti" ? '"Kruti Dev 010", sans-serif' : MANGAL,
  display: input === "kruti" ? unicodeToKrutiDev : (text) => text,
  decode: input === "kruti" ? (text) => krutiDevToUnicode(text).normalize("NFC") : (text) => text.normalize("NFC"),
  levels: HINDI_BURST_LEVELS,
  passWpm: HINDI_PASS_WPM,
  rhythmPassages: HINDI_RHYTHM_PASSAGES,
  commonWords: HINDI_COMMON_WORDS,
  commonDrill: () => hindiCommonWordsDrill(25),
});

export function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-blue-50 p-3"><p className="text-xs font-bold uppercase text-blue-700">{label}</p><p className="text-2xl font-black text-slate-950">{value}</p></div>;
}

// ---------------------------------------------------------------- Typing drill engine

export type DrillDone = { result: TypingResult; typed: string; wordTimes: number[] }; // typed: decoded to Unicode

export function TypingDrill({ target, kit, timeLimitSec, readAhead = false, metronomeWpm = 0, onDone, hint, ownFullScreen = true, fill = false }: {
  target: string; kit: Kit; timeLimitSec?: number; readAhead?: boolean; metronomeWpm?: number; onDone: (done: DrillDone) => void; hint?: string;
  ownFullScreen?: boolean; // false: the page puts a bigger box (drill + result + next round) in full screen itself
  fill?: boolean; // the page's full-screen box: text and typing area share the height equally, each with its own scroll bar
}) {
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [finished, setFinished] = useState(false);
  const wordTimes = useRef<number[]>([]);
  const typedRef = useRef("");
  const startedRef = useRef<number | null>(null); // also set when a whole word arrives in one input event
  const finishRef = useRef<(value: string) => void>(() => {});
  const lastBoundary = useRef(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const targetWords = useMemo(() => target.trim().split(/\s+/u), [target]);
  const displayWords = useMemo(() => kit.display(target).trim().split(/\s+/u), [kit, target]);

  const finish = useCallback((value: string) => {
    if (finished || startedRef.current === null) return;
    setFinished(true);
    const elapsed = Date.now() - startedRef.current;
    const decoded = kit.decode(value);
    onDone({ result: scoreTyping(target, decoded, elapsed), typed: decoded, wordTimes: wordTimes.current });
  }, [finished, onDone, target, kit]);

  useEffect(() => { finishRef.current = finish; }, [finish]);
  // The clock: updates the time shown and ends a timed burst when its time is up.
  useEffect(() => {
    if (startedAt === null || finished) return;
    const timer = window.setInterval(() => {
      const time = Date.now(); setNow(time);
      if (timeLimitSec && time - startedAt >= timeLimitSec * 1000) finishRef.current(typedRef.current.trimEnd());
    }, 200);
    return () => window.clearInterval(timer);
  }, [startedAt, finished, timeLimitSec]);

  // Metronome: one soft click per word at the chosen speed.
  useEffect(() => {
    if (!metronomeWpm || startedAt === null || finished) return;
    let context: AudioContext | null = null;
    try { context = new AudioContext(); } catch { return; }
    const click = () => {
      if (!context) return;
      const oscillator = context.createOscillator(); const gain = context.createGain();
      oscillator.frequency.value = 880; gain.gain.setValueAtTime(0.15, context.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.05);
      oscillator.connect(gain).connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + 0.06);
    };
    const timer = window.setInterval(click, 60000 / metronomeWpm);
    return () => { window.clearInterval(timer); void context?.close(); };
  }, [metronomeWpm, startedAt, finished]);

  const change = (value: string) => {
    if (finished) return;
    const time = Date.now();
    if (startedRef.current === null) { startedRef.current = time; setStartedAt(time); setNow(time); lastBoundary.current = time; }
    if (value.endsWith(" ") && !typed.endsWith(" ") && value.length > typed.length) { wordTimes.current.push(time - lastBoundary.current); lastBoundary.current = time; }
    setTyped(value); typedRef.current = value;
    const typedWords = value.trim().split(/\s+/u).filter(Boolean);
    // Done when every word is typed: a space after the last word, or the last word typed exactly.
    if (typedWords.length >= targetWords.length && (value.endsWith(" ") || kit.decode(typedWords.at(-1) ?? "") === targetWords.at(-1))) finish(value.trimEnd());
  };

  const reset = () => { setTyped(""); typedRef.current = ""; startedRef.current = null; setStartedAt(null); setFinished(false); wordTimes.current = []; inputRef.current?.focus(); };
  const elapsedSec = startedAt === null ? 0 : ((finished ? now : now || startedAt) - startedAt) / 1000;
  const live = startedAt !== null && elapsedSec > 1 ? scoreTyping(target, kit.decode(typed), elapsedSec * 1000) : null;
  const typedWords = typed.split(/\s+/u);
  // "the ca" -> ["the", "ca"] and "the cat " -> ["the", "cat", ""]: the word being typed is always the last entry.
  const currentIndex = typed.trim() ? typedWords.length - 1 : 0;
  const startedCurrent = !typed.endsWith(" ") && typed.length > 0;
  const hindi = kit.lang === "hi";
  const { ref: fullRef, isFull: fullIsFull, toggle: fullToggle, boxClass: fullBoxClass } = useFullScreenBox();
  const tall = fill || fullIsFull; // text and typing area split the screen, like the typing test
  // Keep the word being typed in view inside the text box (owner, 7 Dec 2026: long drills ran out of sight).
  const passageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = passageRef.current;
    const word = box?.querySelector<HTMLElement>("[data-current='true']");
    if (!box || !word) return;
    if (word.offsetTop < box.scrollTop || word.offsetTop + word.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = Math.max(0, word.offsetTop - box.clientHeight / 3);
  }, [currentIndex]);

  return <div ref={fullRef} lang={hindi ? "hi" : "en"} className={`${fullBoxClass} ${tall ? "flex h-full min-h-0 flex-col" : ""}`}>
    {ownFullScreen && <div className="mb-2 flex justify-end"><FullScreenButton isFull={fullIsFull} onToggle={() => { fullToggle(); window.setTimeout(() => inputRef.current?.focus(), 100); }} /></div>}
    <div ref={passageRef} className={`relative rounded-xl border border-slate-200 bg-white p-4 leading-10 text-slate-900 ${tall ? "min-h-0 flex-1 overflow-y-auto" : ""}`} style={{ fontFamily: kit.fontFamily, fontSize: hindi ? "24px" : "20px" }} aria-label="Text to type">
      {displayWords.map((word, index) => {
        const done = index < currentIndex || finished;
        const typedWord = typedWords[index];
        const isCurrent = index === currentIndex && !done;
        const currentWrong = isCurrent && startedCurrent && typedWord !== undefined && !(targetWords[index] ?? "").startsWith(kit.decode(typedWord));
        const color = done && typedWord !== undefined ? (kit.decode(typedWord) === targetWords[index] ? "text-green-700" : "bg-red-100 text-red-700") : "";
        const hidden = readAhead && isCurrent && startedCurrent;
        return <span key={index}><span data-current={isCurrent ? "true" : undefined} className={`${color} ${isCurrent ? (currentWrong ? "rounded bg-red-200 px-0.5 text-red-800 underline decoration-2" : "rounded bg-yellow-100 px-0.5 underline decoration-2") : ""}`}>
          {hidden ? <span style={{ fontFamily: ARIAL }}>{"•".repeat(Math.max(2, [...(targetWords[index] ?? word)].length))}</span> : word}</span>{" "}</span>;
      })}
    </div>
    {hint && <p className="mt-2 text-xs font-bold text-slate-500">{hint}</p>}
    <textarea ref={inputRef} autoFocus value={typed} disabled={finished} onChange={(event) => change(event.target.value)}
      onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); finish(typed.trimEnd()); } }}
      onPaste={(event) => event.preventDefault()} spellCheck={false} aria-label="Type here" rows={3}
      placeholder={hindi ? "यहाँ टाइप करें -- पहली कुंजी दबाते ही समय शुरू होगा। जल्दी समाप्त करने के लिए Enter दबाएँ।" : "Start typing -- the timer starts with your first key. Press Enter to finish early."}
      className={`mt-3 w-full resize-none overflow-y-auto rounded-xl border-2 border-blue-300 p-3 outline-none focus:border-blue-600 ${tall ? "min-h-0 flex-1" : ""}`} style={{ fontFamily: kit.fontFamily, fontSize: hindi ? "22px" : "18px" }} />
    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm font-bold text-slate-700">
      <span>Time: {elapsedSec.toFixed(1)}s{timeLimitSec ? ` / ${timeLimitSec}s` : ""}</span>
      {live && <span>Speed: <strong className="text-blue-700">{live.netWpm} WPM</strong></span>}
      {live && <span>Mistakes: {live.mistakes}</span>}
      <button type="button" onClick={reset} className="ml-auto rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-black hover:bg-slate-50">Restart</button>
    </div>
  </div>;
}

export function ResultBox({ result, extra }: { result: TypingResult; extra?: React.ReactNode }) {
  return <div className="mt-4 rounded-xl bg-blue-50 p-4" role="status">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Stat label="Net speed" value={`${result.netWpm} WPM`} />
      <Stat label="Gross speed" value={`${result.grossWpm} WPM`} />
      <Stat label="Accuracy" value={`${result.accuracy}%`} />
      <Stat label="Mistakes" value={String(result.mistakes)} />
    </div>
    {extra}
  </div>;
}

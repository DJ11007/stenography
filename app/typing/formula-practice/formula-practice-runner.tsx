"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { computedCellValue, serialToDate } from "@/lib/excel-formula";
import { checkPracticeAnswer, sampleCells, DATE_COLUMN, type CheckResult, type PracticeFormat, type PracticeQuestion, type PracticeSection } from "@/lib/formula-practice-check";
import { saveFormulaPracticeSolved } from "./actions";

const GRID_COLUMNS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
const GRID_ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const pad = (n: number) => String(n).padStart(2, "0");

function showValue(value: number | string | null, format?: PracticeFormat): string {
  if (value === null) return "";
  if (typeof value === "string") return value;
  if (format === "date") { const d = serialToDate(value); return `${pad(d.getUTCDate())}-${pad(d.getUTCMonth() + 1)}-${d.getUTCFullYear()}`; }
  if (format === "time") { const secs = Math.round((value % 1) * 86400), h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`; }
  return String(Math.round(value * 1e9) / 1e9);
}
const showSample = (ref: string, value: number | string | null) => (typeof value === "number" && ref.startsWith(DATE_COLUMN) && ref !== `${DATE_COLUMN}1` ? showValue(value, "date") : showValue(value));

const ERROR_MEANING: Record<string, string> = {
  "#NAME?": "function का नाम ग़लत है, या text बिना quotes के है",
  "#VALUE!": "number की जगह text है, या ranges की size अलग है",
  "#N/A": "lookup वाली value नहीं मिली",
  "#REF!": "column / row number table से बाहर है",
  "#DIV/0!": "0 से भाग हो रहा है",
  "#NUM!": "number सही नहीं है",
  "#ERROR!": "brackets या commas ठीक नहीं हैं",
};

function feedback(result: CheckResult, question: PracticeQuestion): { tone: "ok" | "bad"; text: string } {
  if (result.ok) return { tone: "ok", text: `✔ सही! Result: ${showValue(result.value, question.format)}` };
  switch (result.reason) {
    case "empty": return { tone: "bad", text: "पहले formula लिखें।" };
    case "not-formula": return { tone: "bad", text: "Formula हमेशा = से शुरू होता है। Answer सीधे type न करें — formula लिखें।" };
    case "missing-function": return { tone: "bad", text: `इस सवाल में ${result.detail} function लगाना है।` };
    case "missing-operator": return { tone: "bad", text: `इस सवाल में ${result.detail} operator लगाना है।` };
    case "no-reference": return { tone: "bad", text: "Values सीधे न लिखें — sheet के cells (जैसे E2 या E2:E9) से formula बनाएँ।" };
    case "error": return { tone: "bad", text: `Formula ने ${result.value} दिया — ${ERROR_MEANING[String(result.value)] ?? "formula फिर से देखें"}।` };
    default: return { tone: "bad", text: `Result ${showValue(result.value ?? "", question.format) || "(खाली)"} आया — यह सही नहीं है। Range, column number और quotes फिर से देखें।` };
  }
}

export function FormulaPracticeRunner({ section, questions, initialSolved, canSave, nextSection }: {
  section: PracticeSection;
  questions: PracticeQuestion[];
  initialSolved: string[];
  canSave: boolean;
  nextSection?: { id: string; title: string };
}) {
  const baseCells = useMemo(() => sampleCells(), []);
  const [solved, setSolved] = useState(() => new Set(initialSolved));
  const firstOpen = Math.max(0, questions.findIndex((q) => !initialSolved.includes(q.id)));
  const [index, setIndex] = useState(firstOpen);
  const [formulas, setFormulas] = useState<Record<string, string>>({});
  const [tries, setTries] = useState<Record<string, number>>({});
  const [results, setResults] = useState<Record<string, CheckResult>>({});
  const [hintOpen, setHintOpen] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [saveNote, setSaveNote] = useState("");
  const [, startSaving] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const question = questions[index];
  const formula = formulas[question.id] ?? "";
  const result = results[question.id];
  const wrongTries = tries[question.id] ?? 0;
  const solvedCount = questions.filter((q) => solved.has(q.id)).length;
  const allDone = solvedCount === questions.length;

  // Practice-test timer: counts up from opening the section until every question is solved.
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!section.timed || allDone) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [section.timed, allDone]);

  useEffect(() => { inputRef.current?.focus(); }, [index]);

  const go = (to: number) => { setIndex(Math.max(0, Math.min(questions.length - 1, to))); setHintOpen(false); setAnswerOpen(false); setSaveNote(""); };

  function check() {
    const outcome = checkPracticeAnswer(question, formula, baseCells);
    setResults((r) => ({ ...r, [question.id]: outcome }));
    const attempt = (tries[question.id] ?? 0) + 1;
    setTries((t) => ({ ...t, [question.id]: attempt }));
    if (!outcome.ok || solved.has(question.id)) return;
    setSolved((s) => new Set(s).add(question.id));
    if (!canSave) return;
    const id = question.id;
    startSaving(async () => {
      const saved = await saveFormulaPracticeSolved(id, formula, attempt);
      setSaveNote(saved.saved ? "Progress saved" : saved.error ? `Progress not saved: ${saved.error}` : "");
    });
  }

  // Clicking a sheet cell while writing a formula puts its address in the formula, as in Excel.
  function pickCell(ref: string) {
    const input = inputRef.current;
    if (!input || !formula.startsWith("=")) return;
    const at = input.selectionStart ?? formula.length, end = input.selectionEnd ?? at;
    const next = formula.slice(0, at) + ref + formula.slice(end);
    setFormulas((f) => ({ ...f, [question.id]: next }));
    requestAnimationFrame(() => { input.focus(); input.setSelectionRange(at + ref.length, at + ref.length); });
  }

  const shownCell = (ref: string): string => {
    if (ref === question.cell) {
      if (!result || !formula.startsWith("=")) return "";
      const value = computedCellValue(ref, { ...baseCells, [ref]: { value: null, formula } });
      return showValue(value, question.format);
    }
    return showSample(ref, baseCells[ref]?.value ?? null);
  };
  const message = result ? feedback(result, question) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/typing/formula-practice" className="text-sm font-black text-violet-700 hover:underline">← All sections</Link>
        <div className="flex items-center gap-3 text-sm font-black">
          {section.timed && <span className="rounded-lg bg-slate-900 px-3 py-1.5 tabular-nums text-white">⏱ {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}</span>}
          <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-800">{solvedCount} / {questions.length} solved</span>
        </div>
      </div>
      {!canSave && <p className="rounded-xl bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900">Admin view: you can practise and teach from here; progress is saved only for students.</p>}

      <div className="flex flex-wrap gap-1.5" aria-label="Questions">
        {questions.map((q, i) => (
          <button key={q.id} type="button" onClick={() => go(i)} aria-current={i === index}
            className={`h-9 min-w-9 rounded-lg px-2 text-sm font-black transition ${i === index ? "bg-violet-700 text-white" : solved.has(q.id) ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
            {solved.has(q.id) && i !== index ? "✓" : i + 1}
          </button>
        ))}
      </div>

      <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-black">
          <span className="text-slate-500">Question {index + 1} of {questions.length}</span>
          <span className="rounded-full border border-emerald-400 bg-emerald-50 px-2 py-0.5 text-emerald-800">✔ Excel 2013+</span>
          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-violet-800">Booklet page {question.page}</span>
          {solved.has(question.id) && <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-white">Solved</span>}
        </div>
        <h2 className="mt-3 text-xl font-black leading-8 text-slate-950">{question.prompt}</h2>
        <p className="mt-1 text-sm font-bold text-slate-500">Cell <b className="text-violet-700">{question.cell}</b> में formula लिखें और Check दबाएँ (Enter भी चलेगा)।</p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-300">
          <div className="flex items-stretch border-b border-slate-300 bg-slate-50 font-mono text-sm">
            <span className="flex w-14 shrink-0 items-center justify-center border-r border-slate-300 font-bold text-slate-700">{question.cell}</span>
            <span className="flex w-10 shrink-0 items-center justify-center border-r border-slate-300 italic text-slate-500">fx</span>
            <input ref={inputRef} value={formula} spellCheck={false} autoComplete="off" aria-label={`Formula for cell ${question.cell}`}
              onChange={(e) => setFormulas((f) => ({ ...f, [question.id]: e.target.value }))}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); check(); } }}
              placeholder="=" className="min-w-0 flex-1 bg-white px-3 py-2.5 outline-none focus:bg-violet-50/40" />
          </div>
          <table className="w-full min-w-[720px] border-collapse text-[13px]">
            <thead><tr><th className="w-9 border border-slate-200 bg-slate-100" />{GRID_COLUMNS.map((c) => <th key={c} className={`border border-slate-200 px-2 py-1 font-semibold ${c === question.cell[0] ? "bg-violet-100 text-violet-800" : "bg-slate-100 text-slate-600"}`}>{c}</th>)}</tr></thead>
            <tbody>
              {GRID_ROWS.map((row) => (
                <tr key={row}>
                  <td className={`border border-slate-200 text-center font-semibold ${String(row) === question.cell.slice(1) ? "bg-violet-100 text-violet-800" : "bg-slate-100 text-slate-600"}`}>{row}</td>
                  {GRID_COLUMNS.map((col) => {
                    const ref = `${col}${row}`, target = ref === question.cell, value = shownCell(ref);
                    const numeric = typeof baseCells[ref]?.value === "number" || (target && value !== "" && !Number.isNaN(Number(value)));
                    return (
                      <td key={ref} onMouseDown={(e) => { if (formula.startsWith("=") && !target) { e.preventDefault(); pickCell(ref); } }}
                        title={formula.startsWith("=") && !target ? `Click to add ${ref} to the formula` : undefined}
                        className={`h-8 whitespace-pre border px-2 ${col === "J" ? "min-w-36" : ""} ${row === 1 && col <= "H" ? "bg-emerald-50 font-bold" : ""} ${target ? "border-2 border-violet-600 bg-violet-50 font-bold" : "border-slate-200"} ${numeric ? "text-right" : ""} ${formula.startsWith("=") && !target ? "cursor-cell hover:bg-sky-50" : ""}`}>
                        {value}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs font-semibold text-slate-500">Formula लिखते समय sheet के किसी cell पर click करें — उसका address formula में आ जाएगा। B4 में जान-बूझकर फ़ालतू spaces हैं।</p>

        {message && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm font-black ${message.tone === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>{message.text}{saveNote && message.tone === "ok" && <span className="ml-2 font-bold text-emerald-700/80">· {saveNote}</span>}</p>}
        {hintOpen && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900">💡 {question.uses.length ? <>Function: <b>{question.uses.join(", ")}</b>. </> : null}{question.hint ?? "Booklet में इसी function का example देखें।"} <span className="text-amber-800/80">(Booklet page {question.page})</span></p>}
        {answerOpen && <p className="mt-3 rounded-xl bg-slate-900 px-4 py-3 font-mono text-sm text-white">Answer: {question.answer}</p>}

        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={check} className="rounded-xl bg-violet-700 px-6 py-3 font-black text-white shadow hover:bg-violet-800">Check</button>
          <button type="button" onClick={() => setHintOpen((v) => !v)} className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-3 font-black text-amber-900 hover:bg-amber-100">Hint</button>
          <button type="button" disabled={wrongTries < 2 && !solved.has(question.id)} onClick={() => setAnswerOpen(true)}
            title={wrongTries < 2 && !solved.has(question.id) ? "2 बार try करने के बाद answer दिखेगा" : undefined}
            className="rounded-xl border border-slate-300 px-5 py-3 font-black text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">Show answer</button>
          <span className="flex-1" />
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="rounded-xl border border-slate-300 px-4 py-3 font-black text-slate-700 hover:bg-slate-50 disabled:opacity-40">← Previous</button>
          <button type="button" onClick={() => go(index + 1)} disabled={index === questions.length - 1} className="rounded-xl bg-slate-900 px-5 py-3 font-black text-white hover:bg-slate-800 disabled:opacity-40">Next →</button>
        </div>
      </article>

      {allDone && (
        <div className="rounded-3xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-900">
          <p className="text-lg font-black">🎉 यह section पूरा हो गया!{section.timed ? ` समय: ${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}` : ""}</p>
          <p className="mt-1 text-sm font-bold">अब यही formulas Excel में अपनी sheet पर भी लगाकर देखें।</p>
          {nextSection && <Link href={`/typing/formula-practice?section=${nextSection.id}`} className="mt-4 inline-flex rounded-xl bg-emerald-700 px-5 py-3 font-black text-white hover:bg-emerald-800">Next: {nextSection.id}. {nextSection.title} →</Link>}
        </div>
      )}
    </div>
  );
}

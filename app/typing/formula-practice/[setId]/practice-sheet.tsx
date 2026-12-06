"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RichSheetEditor, type ExcelDocument } from "@/app/typing/excel-efficiency/[language]/[testId]/workspace/rich-sheet-editor";
import { ConfirmDialog, FullscreenButton } from "@/components/efficiency/exam-chrome";
import { checkPracticeSet, modelValues, type PracticeSetKind, type SetCheck, type SetQuestion } from "@/lib/formula-practice-set-check";
import type { SheetCells } from "@/lib/excel-formula";
import { saveFormulaPracticeSet } from "../actions";

// Formula Practice on the full Excel screen (the Excel Efficiency workspace): the student works on the sheet as in
// the test -- Tab, Enter, formula suggestions, fill handle, Ctrl+D -- and presses Check. Each question is checked
// like the test: a column question is right only when every row of its column is. The sheet is kept in this browser
// (localStorage), not on the server; only the solved questions are saved to the student's progress.
type SetProps = { id: string; title: string; kind: PracticeSetKind; intro: string; timed?: boolean; questions: SetQuestion[]; document: ExcelDocument };

const pad = (n: number) => String(n).padStart(2, "0");
const show = (value: number | string | null | undefined) => (value === null || value === undefined || value === "" ? "(खाली)" : typeof value === "number" ? String(Math.round(value * 1e6) / 1e6) : `"${value}"`);
const rowOf = (ref: string) => ref.replace(/^[A-Z]+/, "");
const ERROR_MEANING: Record<string, string> = {
  "#NAME?": "function का नाम ग़लत है, या text बिना quotes के है",
  "#VALUE!": "number की जगह text है, या ranges की size अलग है",
  "#N/A": "lookup वाली value नहीं मिली",
  "#REF!": "column / row number table से बाहर है",
  "#DIV/0!": "0 से भाग हो रहा है",
  "#NUM!": "number सही नहीं है",
  "#ERROR!": "brackets या commas ठीक नहीं हैं",
};

function feedback(result: SetCheck, question: SetQuestion): string {
  const column = question.range.includes(":");
  if (result.ok) return column ? `✔ सही! पूरा column (${result.cells} rows) सही है।` : "✔ सही!";
  const where = column ? `Row ${rowOf(result.ref)} (${result.ref})` : result.ref;
  const tally = column && result.right ? ` — ${result.right} / ${result.cells} rows सही हैं।` : "";
  switch (result.reason) {
    case "empty": return `${column ? `Column ${question.range}` : `Cell ${result.ref}`} में अभी कुछ नहीं लिखा।`;
    case "partial": return `${where} खाली है — formula पूरे ${question.range} में fill करें (fill handle पर double-click या Ctrl+D)।${tally}`;
    case "not-formula": return `${where} में answer सीधे type किया है — formula (=) से निकालें।${tally}`;
    case "missing-function": return `${where}: इस सवाल में ${result.detail} function लगाना है।${tally}`;
    case "missing-operator": return `${where}: इस सवाल में ${result.detail} लगाना है।${tally}`;
    case "no-reference": return `${where}: values सीधे न लिखें — sheet के cells से formula बनाएँ।${tally}`;
    case "error": return `${where} में ${result.value} आया — ${ERROR_MEANING[String(result.value)] ?? "formula फिर से देखें"}।${tally}`;
    default: return column
      ? `${where} में ${show(result.value)} आया, सही है ${show(result.expected)}। Range को $ से lock किया? शर्त / column फिर से देखें।${tally}`
      : `${where} में ${show(result.value)} आया — यह सही नहीं है। Range, शर्त और quotes फिर से देखें।`;
  }
}

const isEmpty = (r: SetCheck | undefined) => Boolean(r && !r.ok && r.reason === "empty");
const valuesOf = (document: ExcelDocument): SheetCells => Object.fromEntries(Object.entries(document.cells ?? {}).map(([ref, c]) => [ref, { value: c.value ?? null, formula: c.formula ?? null }]));

export function PracticeSheet({ set, initialSolved, canSave, storageKey, next }: { set: SetProps; initialSolved: string[]; canSave: boolean; storageKey: string; next?: { id: string; title: string } }) {
  const questions = set.questions;
  const original = useMemo(() => valuesOf(set.document), [set.document]);
  const expected = useMemo(() => modelValues(original, questions), [original, questions]);
  const [solved, setSolved] = useState(() => new Set(initialSolved));
  const [current, setCurrent] = useState(() => Math.max(0, questions.findIndex((q) => !initialSolved.includes(q.id))));
  const [results, setResults] = useState<Record<string, SetCheck>>({});
  const [tries, setTries] = useState<Record<string, number>>({});
  const [hintOpen, setHintOpen] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [saveNote, setSaveNote] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [sheetRun, setSheetRun] = useState(0); // a new number = a fresh sheet (Reset)
  const trigger = useRef<(() => void) | null>(null);

  // The sheet kept in this browser from last time (read after the first render: localStorage is browser-only).
  const [saved, setSaved] = useState<{ document: ExcelDocument | null } | null>(null);
  useEffect(() => {
    let document: ExcelDocument | null = null;
    try { const raw = localStorage.getItem(storageKey); document = raw ? (JSON.parse(raw) as ExcelDocument) : null; } catch { document = null; }
    setSaved({ document: document?.schemaVersion === "3" ? document : null }); // eslint-disable-line react-hooks/set-state-in-effect -- browser storage is read once, after mounting
  }, [storageKey]);

  const keep = useCallback(async (_id: string, document: unknown) => {
    try { localStorage.setItem(storageKey, JSON.stringify(document)); } catch { return { ok: false, error: "This browser could not keep the sheet (storage full)." }; }
    return { ok: true, error: "" };
  }, [storageKey]);

  const triesRef = useRef(tries), solvedRef = useRef(solved);
  useEffect(() => { triesRef.current = tries; solvedRef.current = solved; }, [tries, solved]);
  const check = useCallback(async (_id: string, raw: unknown) => {
    const document = raw as ExcelDocument;
    try { localStorage.setItem(storageKey, JSON.stringify(document)); } catch { /* storage unavailable */ }
    const cells = valuesOf(document);
    const outcome = checkPracticeSet(questions, original, cells, expected);
    setResults(outcome);
    const nextTries = { ...triesRef.current };
    for (const q of questions) if (!solvedRef.current.has(q.id) && outcome[q.id] && !isEmpty(outcome[q.id])) nextTries[q.id] = (nextTries[q.id] ?? 0) + 1;
    setTries(nextTries);
    const fresh = questions.filter((q) => outcome[q.id]?.ok && !solvedRef.current.has(q.id)).map((q) => q.id);
    if (fresh.length) {
      setSolved((s) => new Set([...s, ...fresh]));
      if (canSave) {
        setSaveNote("Saving progress…");
        saveFormulaPracticeSet(set.id, cells, fresh, nextTries)
          .then((r) => setSaveNote(r.error ? `Progress not saved: ${r.error}` : r.saved.length ? "Progress saved" : ""))
          .catch(() => setSaveNote("Progress not saved: check your internet connection and press Check again."));
      }
    } else setSaveNote("");
    return { ok: true, error: "" };
  }, [questions, original, expected, storageKey, canSave, set.id]);

  // Timed set (booklet page 16 test): the clock runs until every question is solved.
  const allDone = questions.every((q) => solved.has(q.id));
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!set.timed || allDone) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [set.timed, allDone]);

  const question = questions[current];
  const result = results[question.id];
  const wrongTries = tries[question.id] ?? 0;
  const go = useCallback((index: number) => { setCurrent(index); setHintOpen(false); setAnswerOpen(false); }, []);
  const solvedCount = questions.filter((q) => solved.has(q.id)).length;

  const panel = (
    <section aria-label="Questions" className="flex max-h-[38vh] min-h-0 flex-none flex-col border-b border-slate-300 bg-white px-3 py-1.5 text-slate-900">
      <div className="flex flex-none items-center gap-2">
        <nav aria-label="Question list" className="flex min-w-0 flex-1 gap-1 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
          {questions.map((q, i) => {
            const r = results[q.id], done = solved.has(q.id);
            return (
              <button key={q.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(i)} aria-current={i === current ? "step" : undefined}
                title={done ? "Solved" : r && !r.ok ? "Not right yet" : undefined}
                className={`h-7 min-w-10 flex-none rounded-md border px-2 text-xs font-black ${i === current ? "border-blue-700 bg-blue-700 text-white" : done ? "border-emerald-400 bg-emerald-50 text-emerald-800" : r && !r.ok && !isEmpty(r) ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50"}`}>
                {done ? "✓ " : ""}Q{i + 1}
              </button>
            );
          })}
        </nav>
        {set.timed && <span className="flex-none rounded-md bg-slate-900 px-2 py-1 font-mono text-xs font-black text-white">⏱ {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}</span>}
        <span className="flex-none whitespace-nowrap rounded-md bg-emerald-50 px-2 py-1 text-xs font-black text-emerald-800">{solvedCount} / {questions.length} solved</span>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => trigger.current?.()} className="h-7 flex-none rounded-md bg-emerald-700 px-3 text-xs font-black text-white shadow-sm hover:bg-emerald-800">✔ Check</button>
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setCollapsed((v) => !v)} aria-expanded={!collapsed}
          className="h-7 flex-none rounded-md border border-blue-700 bg-blue-700 px-2 text-xs font-black text-white hover:bg-blue-800">{collapsed ? "Show Questions" : "Hide Questions"}</button>
      </div>
      {!collapsed && (
        <div className="mt-1 min-h-0 overflow-y-auto text-sm leading-snug">
          <p><span className="font-black text-blue-800">Q{current + 1}.</span> {question.prompt}{" "}
            <span className="whitespace-nowrap rounded bg-amber-50 px-1.5 text-xs font-black text-amber-800">{question.range.includes(":") ? `Fill ${question.range}` : `Cell ${question.range}`}</span></p>
          {result && <p role="status" className={`mt-1 rounded-md px-2 py-1 text-[13px] font-bold ${result.ok ? "bg-emerald-50 text-emerald-800" : result.reason === "empty" ? "bg-slate-50 text-slate-600" : "bg-rose-50 text-rose-800"}`}>{feedback(result, question)}{result.ok && saveNote ? <span className="ml-2 font-semibold opacity-80">· {saveNote}</span> : null}</p>}
          {!result && solved.has(question.id) && <p className="mt-1 rounded-md bg-emerald-50 px-2 py-1 text-[13px] font-bold text-emerald-800">✔ यह सवाल पहले हल हो चुका है।</p>}
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {question.hint && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setHintOpen((v) => !v)} className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-black text-amber-900 hover:bg-amber-100">💡 Hint</button>}
            <button type="button" onMouseDown={(e) => e.preventDefault()} disabled={wrongTries < 2 && !solved.has(question.id)} onClick={() => setAnswerOpen(true)}
              title={wrongTries < 2 && !solved.has(question.id) ? "2 बार Check करने के बाद answer दिखेगा" : undefined}
              className="rounded-md border border-slate-300 px-2 py-0.5 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">Show answer</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} disabled={current === 0} onClick={() => go(current - 1)} className="rounded-md border border-slate-300 px-2 py-0.5 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:opacity-40">← Prev</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} disabled={current === questions.length - 1} onClick={() => go(current + 1)} className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-40">Next →</button>
            {saveNote && !result?.ok && <span className="text-xs font-semibold text-slate-500">{saveNote}</span>}
          </div>
          {hintOpen && question.hint && <p className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-[13px] font-bold text-amber-900">💡 {question.uses.length ? <>Function: <b>{question.uses.join(", ")}</b>. </> : null}{question.hint}</p>}
          {answerOpen && <p className="mt-1 rounded-md bg-slate-900 px-2 py-1 font-mono text-[13px] text-white">{question.range.split(":")[0]}: {question.answer}{question.range.includes(":") ? `  → फिर ${question.range} तक fill करें` : ""}</p>}
          {allDone && (
            <p className="mt-1 rounded-md bg-emerald-100 px-2 py-1 text-[13px] font-black text-emerald-900">🎉 यह set पूरा हो गया!{set.timed ? ` समय: ${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}` : ""}
              {next && <Link href={`/typing/formula-practice/${next.id}`} className="ml-2 underline">Next: {next.title} →</Link>}</p>
          )}
        </div>
      )}
    </section>
  );

  return (
    <main className="h-dvh overflow-hidden bg-slate-100">
      <header className="flex min-h-14 flex-wrap items-center justify-between gap-3 bg-slate-950 px-4 py-2 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/typing/formula-practice" className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-black hover:bg-white/10">← All sets</Link>
          <div className="min-w-0"><p className="text-xs font-black uppercase tracking-wider text-violet-300">Formula Practice · {set.kind === "exam" ? "Exam-style sheet" : "Booklet"}</p><h1 className="truncate font-black">{set.id}. {set.title}</h1></div>
        </div>
        <div className="flex items-center gap-2">
          {!canSave && <span className="rounded-lg bg-amber-400/20 px-2 py-1 text-xs font-bold text-amber-200">Admin view: progress not saved</span>}
          <button type="button" onClick={() => setResetOpen(true)} className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-black hover:bg-white/10">Reset sheet</button>
          <FullscreenButton />
        </div>
      </header>
      <div className="h-[calc(100dvh-3.5rem)] min-h-0">
        {saved && (
          <RichSheetEditor key={sheetRun} attemptId={`formula-practice-${set.id}`} mode="authoring" original={set.document} initialDocument={sheetRun ? null : saved.document} locked={false}
            questionBar={panel} autosaveAction={keep} submitAction={check} submitLabel="✔ Check" submitConfirmMessage={null} oneTimeSubmit={false} submitTriggerRef={trigger} />
        )}
      </div>
      <ConfirmDialog open={resetOpen} title="Start this sheet again?" message="Your formulas on this sheet will be removed and the starting sheet comes back. Solved questions stay solved." confirmLabel="Yes, reset" cancelLabel="Cancel"
        onCancel={() => setResetOpen(false)} onConfirm={() => { setResetOpen(false); try { localStorage.removeItem(storageKey); } catch { /* storage unavailable */ } setResults({}); setSheetRun((n) => n + 1); }} />
    </main>
  );
}

"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RichSheetEditor } from "@/app/typing/excel-efficiency/[language]/[testId]/workspace/rich-sheet-editor";
import { FullscreenButton } from "@/components/efficiency/exam-chrome";
import { detailedAnswer } from "@/lib/excel-formatting-answers";
import { EXCEL_FORMATTING_TABS, checkExcelFormattingTask, formattingTaskStart, formattingTasksOfTab, type CheckResult } from "@/lib/excel-formatting-tasks";
import { saveExcelFormattingTask } from "../actions";

// Excel Formatting on the Excel 2013 editor (the Excel Efficiency workspace): one booklet task at a time on a fresh
// copy of the sample fee record (with the task's own changes, if any). ✓ Check (the editor's own button, or the one in the task bar) reads the sheet the
// editor saves and says what is still missing; after 2 wrong tries the booklet's steps open. Only solved tasks go to
// the server (checked there again); the sheet itself is not kept. The admin can try every task; nothing is saved.
const noAutosave = async () => ({ ok: true, error: "" });

export function FormattingRunner({ tab, initialSolved, canSave }: { tab: string; initialSolved: string[]; canSave: boolean }) {
  const tasks = useMemo(() => formattingTasksOfTab(tab), [tab]);
  const info = EXCEL_FORMATTING_TABS.find((item) => item.id === tab)!;
  const next = EXCEL_FORMATTING_TABS[EXCEL_FORMATTING_TABS.findIndex((item) => item.id === tab) + 1];
  const [solved, setSolved] = useState(() => new Set(initialSolved));
  const [index, setIndex] = useState(() => Math.max(0, tasks.findIndex((task) => !initialSolved.includes(task.id))));
  const [tries, setTries] = useState<Record<string, number>>({});
  const [result, setResult] = useState<CheckResult | null>(null);
  const [showSteps, setShowSteps] = useState(false);
  const [run, setRun] = useState(0);
  const [saveError, setSaveError] = useState("");
  const trigger = useRef<(() => void) | null>(null);
  const task = tasks[index];
  // A Fix the Mistake task (and a few others) opens on its own copy of the sample, with the mistake already in it.
  const start = useMemo(() => formattingTaskStart(task), [task]);
  const attemptId = `excel-formatting-${task.id}-${run}`;

  const open = (to: number) => { setIndex(to); setResult(null); setShowSteps(false); setRun(run + 1); };
  const reset = () => { setResult(null); setRun(run + 1); };
  // The latest solved / tries for the check, which the editor may hold from an earlier render.
  const solvedRef = useRef(solved), triesRef = useRef(tries);
  useEffect(() => { solvedRef.current = solved; triesRef.current = tries; }, [solved, tries]);
  const navRef = useRef<HTMLElement>(null);
  // The open task's number stays in sight in the one-row task strip.
  useEffect(() => { navRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [index]);
  const check = useCallback(async (_id: string, document: unknown) => {
    // Development only: the sheet last checked, for testing the tasks by hand (window.__sheet).
    if (process.env.NODE_ENV === "development") (window as unknown as { __sheet?: unknown }).__sheet = document;
    const outcome = checkExcelFormattingTask(task, document);
    setResult(outcome);
    const count = (triesRef.current[task.id] ?? 0) + 1;
    setTries((value) => ({ ...value, [task.id]: count }));
    if (!outcome.ok) { if (count >= 2) setShowSteps(true); return { ok: true, error: "" }; }
    const first = !solvedRef.current.has(task.id);
    setSolved((value) => new Set(value).add(task.id));
    if (canSave && first) {
      const saved = await saveExcelFormattingTask(task.id, document, count);
      setSaveError(saved.error ?? "");
    }
    return { ok: true, error: "" };
  }, [task, canSave]);
  const done = tasks.filter((item) => solved.has(item.id)).length;

  const answer = detailedAnswer(task);
  const bar = <div className="border-b border-emerald-200 bg-emerald-50 px-3 py-1 text-slate-900">
    {/* Kept to one slim row so the sheet gets the height (owner, 12 Dec 2026). */}
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="rounded-md bg-emerald-700 px-2 py-0.5 text-xs font-black text-white">Task {task.number}</span>
      <p className="mr-auto min-w-[16rem] flex-1 text-sm font-bold leading-5">{task.prompt}</p>
      <button type="button" onClick={() => trigger.current?.()} className="rounded-md bg-emerald-700 px-3 py-1 text-xs font-black text-white hover:bg-emerald-800">✓ Check</button>
      <button type="button" onClick={reset} className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-50" title="Sample sheet फिर से शुरू से">↺ Reset</button>
      {/* The answer can be opened any time (owner, 12 Dec 2026); it also opens by itself after 2 wrong tries. */}
      <button type="button" onClick={() => setShowSteps((value) => !value)} aria-expanded={showSteps} className="rounded-md border border-amber-400 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 hover:bg-amber-100">{showSteps ? "Answer छिपाएँ" : "📖 Answer देखें"}</button>
      <button type="button" disabled={index === 0} onClick={() => open(index - 1)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 disabled:opacity-40">← Previous</button>
      <button type="button" disabled={index === tasks.length - 1} onClick={() => open(index + 1)} className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 disabled:opacity-40">Next →</button>
    </div>
    {result && <p role="status" className={`mt-1 rounded-md px-2.5 py-1 text-xs font-bold leading-5 ${result.ok ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"}`}>{result.ok ? `✓ सही! ${index < tasks.length - 1 ? "Next → से अगला task।" : next ? `इस tab के सब tasks हो गए — अब ${next.title}।` : "सब tasks हो गए!"}` : `✗ ${result.hint ?? "अभी सही नहीं।"}${(tries[task.id] ?? 0) === 1 ? ` Hint: ${task.hint}` : ""}`}{saveError && result.ok && <span className="ml-2 text-xs font-bold text-amber-800">(progress save नहीं हुई: {saveError})</span>}</p>}
    {showSteps && <div className="mt-1 max-h-36 overflow-y-auto rounded-md bg-amber-100 px-2.5 py-1.5 text-xs leading-5 text-amber-950">
      {/* The full answer (lib/excel-formatting-answers.ts, our own fixed text): numbered steps, then where each button is. */}
      <p className="font-black">Answer (step by step):</p>
      <ol className="ml-5 list-decimal">{answer.steps.map((step, at) => <li key={at} dangerouslySetInnerHTML={{ __html: step }} />)}</ol>
      {answer.notes.length > 0 && <ul className="mt-1 text-xs text-amber-900/80">{answer.notes.map((note, at) => <li key={at} dangerouslySetInnerHTML={{ __html: `📍 ${note}` }} />)}</ul>}
    </div>}
  </div>;

  return <main className="flex h-dvh flex-col overflow-hidden bg-slate-100">
    <header className="flex items-center gap-2 bg-slate-950 px-3 py-1 text-white">
      <Link href="/typing/excel-formatting" className="shrink-0 rounded-md bg-white/10 px-2 py-1 text-xs font-black hover:bg-white/20">← Excel Formatting</Link>
      <p className="shrink-0 text-xs font-black"><span className="text-emerald-300">{info.title}</span> · {done}/{tasks.length} solved</p>
      {/* One row: the task numbers scroll sideways instead of wrapping onto a second line. */}
      <nav ref={navRef} aria-label="Tasks" className="flex min-w-0 flex-1 gap-1 overflow-x-auto py-0.5 [scrollbar-width:thin]">{tasks.map((item, at) => <button key={item.id} type="button" onClick={() => open(at)} aria-current={at === index || undefined} title={item.prompt} className={`h-6 min-w-7 shrink-0 rounded px-1 text-[11px] font-black ${at === index ? "bg-white text-slate-950" : solved.has(item.id) ? "bg-emerald-600 text-white" : "bg-white/10 text-white hover:bg-white/20"}`}>{item.number}</button>)}</nav>
      {next && <Link href={`/typing/excel-formatting/${next.id}`} className="shrink-0 rounded-md bg-emerald-600 px-2 py-1 text-xs font-black hover:bg-emerald-500">{next.title} →</Link>}
      <FullscreenButton />
    </header>
    <div className="min-h-0 flex-1">
      <RichSheetEditor key={attemptId} attemptId={attemptId} mode="authoring" original={start} locked={false} questionBar={bar}
        autosaveAction={noAutosave} submitAction={check} submitLabel="✔ Check" submitConfirmMessage={null} oneTimeSubmit={false} submitTriggerRef={trigger} />
    </div>
  </main>;
}

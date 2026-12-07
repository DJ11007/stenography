"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { RichDocumentEditor } from "@/app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor";
import { FullscreenButton } from "@/components/efficiency/exam-chrome";
import { recommendedWordEditorCapabilities } from "@/lib/word-editor-capabilities";
import { WORD_PRACTICE_TABS, checkWordPracticeTask, taskStartDocument, tasksOfTab, type CheckResult } from "@/lib/word-practice-tasks";
import { saveWordPracticeTask } from "../actions";

// Word Practice on the Word 2013 editor (the Word Efficiency workspace): one booklet task at a time on a fresh copy of
// the booklet's Sample Document. Check reads the document the editor saves and says what is still missing; after 2
// wrong tries the booklet's steps open. Only solved tasks go to the server (checked there again); the document stays
// in the browser. The admin can try every task; nothing is saved for the admin.
const capabilities = recommendedWordEditorCapabilities();
const noAutosave = async () => ({ ok: true, error: "" });
// The editor keeps view settings (ruler, zoom...) per document in localStorage: each task starts with none.
const clearView = (attemptId: string) => { try { localStorage.removeItem(`word-editor-view:${attemptId}`); } catch {} };

export function PracticeRunner({ tab, initialSolved, canSave }: { tab: string; initialSolved: string[]; canSave: boolean }) {
  const tasks = useMemo(() => tasksOfTab(tab), [tab]);
  const info = WORD_PRACTICE_TABS.find((item) => item.id === tab)!;
  const next = WORD_PRACTICE_TABS[WORD_PRACTICE_TABS.findIndex((item) => item.id === tab) + 1];
  const [solved, setSolved] = useState(() => new Set(initialSolved));
  const [index, setIndex] = useState(() => Math.max(0, tasks.findIndex((task) => !initialSolved.includes(task.id))));
  const [tries, setTries] = useState<Record<string, number>>({});
  const [result, setResult] = useState<CheckResult | null>(null);
  const [showSteps, setShowSteps] = useState(false);
  // The first task opens with no view settings left from an earlier visit.
  const [run, setRun] = useState(() => { if (typeof window !== "undefined") clearView(`word-practice-${tasks[index].id}-0`); return 0; });
  const [saveError, setSaveError] = useState("");
  const snapshotRef = useRef<(() => unknown) | null>(null);
  // Development only: the document the editor would save, for checking the tasks by hand (window.__snap()).
  useEffect(() => { if (process.env.NODE_ENV === "development") (window as unknown as { __snap?: () => unknown }).__snap = () => snapshotRef.current?.(); }, []);
  const task = tasks[index];
  const start = useMemo(() => taskStartDocument(task), [task]);
  const attemptId = `word-practice-${task.id}-${run}`;

  const open = (to: number) => { clearView(`word-practice-${tasks[to].id}-${run + 1}`); setIndex(to); setResult(null); setShowSteps(false); setRun(run + 1); };
  const reset = () => { clearView(`word-practice-${task.id}-${run + 1}`); setResult(null); setRun(run + 1); };
  const check = async () => {
    const document = snapshotRef.current?.();
    const outcome = checkWordPracticeTask(task, document);
    setResult(outcome);
    const count = (tries[task.id] ?? 0) + 1;
    setTries((value) => ({ ...value, [task.id]: count }));
    if (!outcome.ok) { if (count >= 2) setShowSteps(true); return; }
    setSolved((value) => new Set(value).add(task.id));
    if (canSave && !solved.has(task.id)) {
      const saved = await saveWordPracticeTask(task.id, document, count);
      setSaveError(saved.error ?? "");
    }
  };
  const done = tasks.filter((item) => solved.has(item.id)).length;

  const bar = <div className="border-b border-violet-200 bg-violet-50 px-4 py-2.5 text-slate-900">
    <div className="flex flex-wrap items-center gap-2">
      <span className="rounded-lg bg-violet-700 px-2.5 py-1 text-xs font-black text-white">Task {task.number}</span>
      <p className="mr-auto min-w-[16rem] flex-1 text-[15px] font-bold leading-6">{task.prompt}</p>
      <button type="button" onClick={() => void check()} className="rounded-lg bg-emerald-700 px-4 py-1.5 text-sm font-black text-white hover:bg-emerald-800">✓ Check</button>
      <button type="button" onClick={reset} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-50" title="Sample document फिर से शुरू से">↺ Reset</button>
      {!showSteps && (tries[task.id] ?? 0) > 0 && <button type="button" onClick={() => setShowSteps(true)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-700">Answer देखें</button>}
      <button type="button" disabled={index === 0} onClick={() => open(index - 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-700 disabled:opacity-40">← Previous</button>
      <button type="button" disabled={index === tasks.length - 1} onClick={() => open(index + 1)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-700 disabled:opacity-40">Next →</button>
    </div>
    {result && <p role="status" className={`mt-2 rounded-lg px-3 py-1.5 text-sm font-bold ${result.ok ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"}`}>{result.ok ? `✓ सही! ${index < tasks.length - 1 ? "Next → से अगला task।" : next ? `इस tab के सब tasks हो गए — अब ${next.title}।` : "सब tasks हो गए!"}` : `✗ ${result.hint ?? "अभी सही नहीं।"}${(tries[task.id] ?? 0) === 1 ? ` Hint: ${task.hint}` : ""}`}{saveError && result.ok && <span className="ml-2 text-xs font-bold text-amber-800">(progress save नहीं हुई: {saveError})</span>}</p>}
    {showSteps && <p className="mt-2 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-bold text-amber-950">Answer (booklet page {task.number <= 25 ? 14 : 15}): {task.steps}</p>}
  </div>;

  return <main className="flex h-dvh flex-col overflow-hidden bg-slate-100">
    <header className="flex flex-wrap items-center gap-3 bg-slate-950 px-4 py-2.5 text-white">
      <Link href="/typing/word-practice" className="rounded-lg bg-white/10 px-3 py-1.5 text-sm font-black hover:bg-white/20">← Word Practice</Link>
      <div className="mr-auto"><p className="text-[11px] font-black uppercase tracking-wider text-violet-300">Word Practice · {info.title}</p><p className="text-sm font-black">{done} / {tasks.length} solved</p></div>
      <nav aria-label="Tasks" className="flex flex-wrap gap-1">{tasks.map((item, at) => <button key={item.id} type="button" onClick={() => open(at)} aria-current={at === index || undefined} title={item.prompt} className={`h-7 min-w-7 rounded-md px-1.5 text-xs font-black ${at === index ? "bg-white text-slate-950" : solved.has(item.id) ? "bg-emerald-600 text-white" : "bg-white/10 text-white hover:bg-white/20"}`}>{item.number}</button>)}</nav>
      {next && <Link href={`/typing/word-practice/${next.id}`} className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-black hover:bg-violet-500">{next.title} →</Link>}
      <FullscreenButton />
    </header>
    <div className="min-h-0 flex-1">
      <RichDocumentEditor key={attemptId} attemptId={attemptId} original={start} capabilities={capabilities} locked={false} mode="authoring" hideSubmit oneTimeSubmit={false} autosaveAction={noAutosave} snapshotRef={snapshotRef} fullHeight questionBar={bar} />
    </div>
  </main>;
}

"use client";
import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RichSheetEditor, type ExcelDocument } from "@/app/typing/excel-efficiency/[language]/[testId]/workspace/rich-sheet-editor";
import { ConfirmDialog, FullscreenButton } from "@/components/efficiency/exam-chrome";
import { checkPracticeSet, formulaParts, mistakeTip, modelValues, type PracticeSetKind, type SetCheck, type SetQuestion } from "@/lib/formula-practice-set-check";
import type { SheetCells } from "@/lib/excel-formula";
import { guideFor, guidePage, type GuideEntry } from "@/lib/formula-guide";
import { saveFormulaPracticeSet } from "../actions";

// Formula Practice on the full Excel screen (the Excel Efficiency workspace): the student works on the sheet as in
// the test -- Tab, Enter, formula suggestions, fill handle, Ctrl+D -- and presses Check. Each question is checked
// like the test: a column question is right only when every row of its column is. The answer cells are tinted on the
// sheet and the first wrong one is ringed in red, with a tip for the usual mistakes (missing $, quotes, VLOOKUP ...).
// Exam-style sets also have New sheet (fresh names and numbers, same questions) and a timed Test mode (marks /25,
// no hints until the end). The sheet is kept in this browser (localStorage); only solved questions go to the server.
type SetProps = { id: string; title: string; kind: PracticeSetKind; intro: string; timed?: boolean; questions: SetQuestion[]; document: ExcelDocument };
type TestResult = { score: number; seconds: number; results: Record<string, SetCheck> };

const pad = (n: number) => String(n).padStart(2, "0");
const clock = (s: number) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
const show = (value: number | string | null | undefined) => (value === null || value === undefined || value === "" ? "(खाली)" : typeof value === "number" ? String(Math.round(value * 1e6) / 1e6) : `"${value}"`);
const rowOf = (ref: string) => ref.replace(/^[A-Z]+/, "");
const newSeed = () => 1 + Math.floor(Math.random() * 999_999);
const read = <T,>(key: string): T | null => { try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T) : null; } catch { return null; } };
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
const ERROR_MEANING: Record<string, string> = {
  "#NAME?": "function का नाम ग़लत है, या text बिना quotes के है",
  "#VALUE!": "number की जगह text है, या ranges की size अलग है",
  "#N/A": "lookup वाली value नहीं मिली",
  "#REF!": "column / row number table से बाहर है",
  "#DIV/0!": "0 से भाग हो रहा है",
  "#NUM!": "number सही नहीं है",
  "#ERROR!": "brackets या commas ठीक नहीं हैं",
};
const isEmpty = (r: SetCheck | undefined) => Boolean(r && !r.ok && r.reason === "empty");

function feedback(result: SetCheck, question: SetQuestion): string {
  const column = question.range.includes(":");
  if (result.ok) return column ? `✔ सही! पूरा column (${result.cells} rows) सही है।` : "✔ सही!";
  const where = column ? `Row ${rowOf(result.ref)} (${result.ref})` : result.ref;
  const tally = column && result.right ? ` (${result.right} / ${result.cells} rows सही)` : "";
  switch (result.reason) {
    case "empty": return `${column ? `Column ${question.range}` : `Cell ${result.ref}`} में अभी कुछ नहीं लिखा।`;
    case "partial": return `${where} खाली है — formula पूरे ${question.range} में fill करें (fill handle पर double-click या Ctrl+D)।${tally}`;
    case "not-formula": return `${where} में answer सीधे type किया है — formula (=) से निकालें।${tally}`;
    case "missing-function": return `${where}: इस सवाल में ${result.detail} function लगाना है।${tally}`;
    case "missing-operator": return `${where}: इस सवाल में ${result.detail} लगाना है।${tally}`;
    case "no-reference": return `${where}: values सीधे न लिखें — sheet के cells से formula बनाएँ।${tally}`;
    case "error": return `${where} में ${result.value} आया — ${ERROR_MEANING[String(result.value)] ?? "formula फिर से देखें"}।${tally}`;
    default: return column ? `${where} में ${show(result.value)} आया, सही है ${show(result.expected)}।${tally}` : `${where} में ${show(result.value)} आया — यह सही नहीं है।`;
  }
}

const valuesOf = (document: ExcelDocument): SheetCells => Object.fromEntries(Object.entries(document.cells ?? {}).map(([ref, c]) => [ref, { value: c.value ?? null, formula: c.formula ?? null }]));

/** The clock redraws only itself, not the sheet: counting up (timed booklet set) or down to a deadline (test). */
const Clock = memo(function Clock({ startedAt, limitSeconds, stoppedAt, onExpire }: { startedAt: number; limitSeconds?: number; stoppedAt?: number | null; onExpire?: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const expired = useRef(false);
  useEffect(() => {
    if (stoppedAt != null) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [stoppedAt]);
  const elapsed = Math.max(0, Math.floor(((stoppedAt ?? now) - startedAt) / 1000));
  const left = limitSeconds === undefined ? null : Math.max(0, limitSeconds - elapsed);
  useEffect(() => { if (left === 0 && !expired.current && stoppedAt == null) { expired.current = true; onExpire?.(); } }, [left, stoppedAt, onExpire]);
  return <span className={`flex-none rounded-md px-2 py-1 font-mono text-xs font-black text-white ${left !== null && left < 120 && stoppedAt == null ? "bg-rose-600" : "bg-slate-900"}`}>⏱ {clock(left ?? elapsed)}</span>;
});

/** 📖 Description: the booklet card's meaning (हिंदी + English), when to use it, its syntax and "समझिए — ऐसा क्यों?".
 *  The text is the project's own (lib/formula-guide.ts), with simple <b> <code> <sup> markup as in the booklet. */
function GuidePanel({ entries }: { entries: GuideEntry[] }) {
  return (
    <div className="mt-1 space-y-2 rounded-md border border-violet-200 bg-violet-50/60 px-2.5 py-2 text-[13px] leading-snug text-slate-800">
      {entries.map((entry) => (
        <div key={entry.key} className="[&_code]:rounded [&_code]:bg-white [&_code]:px-1 [&_code]:font-mono [&_code]:text-[12px] [&_code]:text-indigo-900">
          <p className="font-black text-violet-900">{entry.card}{guidePage(entry) ? <span className="ml-2 text-xs font-bold text-violet-700">Booklet page {guidePage(entry)}</span> : null}</p>
          <p className="mt-0.5">{entry.hi}</p>
          <p className="mt-0.5 text-slate-600"><b>English:</b> {entry.en}</p>
          <p className="mt-0.5 rounded bg-emerald-50 px-1.5 py-0.5"><b>कब use करें:</b> <span dangerouslySetInnerHTML={{ __html: entry.use }} /></p>
          <p className="mt-1 inline-block rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[12px] text-indigo-100">{entry.syntax}</p>
          <p className="mt-1 font-black text-violet-800">समझिए — ऐसा क्यों?</p>
          <ul className="ml-4 list-disc space-y-0.5">{entry.why.map((line, i) => <li key={i} dangerouslySetInnerHTML={{ __html: line }} />)}</ul>
        </div>
      ))}
    </div>
  );
}

export function PracticeSheet({ set, seed, test, initialSolved, canSave, userKey, next }: { set: SetProps; seed: number; test?: { minutes: number; marks: number }; initialSolved: string[]; canSave: boolean; userKey: string; next?: { id: string; title: string } }) {
  const router = useRouter();
  const questions = set.questions;
  const exam = set.kind === "exam";
  const base = `formula-practice:${userKey}:${set.id}`;
  // The first sheet keeps the key used before New sheet existed, so sheets saved then come back.
  const sheetKey = test ? `${base}:test:${seed}` : seed ? `${base}:${seed}` : base;
  const lastSeedKey = `${base}:last-seed`, bestKey = `formula-test-best:${userKey}:${set.id}`;
  const original = useMemo(() => valuesOf(set.document), [set.document]);
  const expected = useMemo(() => modelValues(original, questions), [original, questions]);
  const marksEach = test ? test.marks / questions.length : 0;

  const [solved, setSolved] = useState(() => new Set(initialSolved));
  const [current, setCurrent] = useState(() => (test ? 0 : Math.max(0, questions.findIndex((q) => !initialSolved.includes(q.id)))));
  const [results, setResults] = useState<Record<string, SetCheck>>({});
  const [tries, setTries] = useState<Record<string, number>>({});
  const [hintOpen, setHintOpen] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [saveNote, setSaveNote] = useState("");
  const [dialog, setDialog] = useState<"reset" | "new" | "submit" | null>(null);
  const [sheetRun, setSheetRun] = useState(0); // a new number = a fresh sheet (Reset)
  const [doneAt, setDoneAt] = useState<number | null>(null); // timed booklet set: when the last question was solved
  const trigger = useRef<(() => void) | null>(null);
  const goTo = useRef<((ref: string) => void) | null>(null);

  // Browser storage is read once after mounting: the kept sheet, the test's start time and result, the best score.
  const [loaded, setLoaded] = useState<{ document: ExcelDocument | null; startedAt: number; finished: TestResult | null; best: TestResult | null } | null>(null);
  useEffect(() => {
    if (exam && !test && !seed) {
      const last = Number(read<number>(lastSeedKey));
      if (last > 0) { router.replace(`/typing/formula-practice/${set.id}?seed=${last}`); return; }
    }
    const document = read<ExcelDocument>(sheetKey);
    let startedAt = Date.now();
    if (test) { startedAt = read<number>(`${sheetKey}:start`) ?? startedAt; write(`${sheetKey}:start`, startedAt); }
    setLoaded({ document: document?.schemaVersion === "3" ? document : null, startedAt, finished: test ? read<TestResult>(`${sheetKey}:result`) : null, best: test ? read<TestResult>(bestKey) : null }); // eslint-disable-line react-hooks/set-state-in-effect -- browser storage is read once, after mounting
  }, [sheetKey, lastSeedKey, bestKey, exam, test, seed, set.id, router]);
  const finished = loaded?.finished ?? null;
  const shownResults = finished?.results ?? results;

  const keep = useCallback(async (_id: string, document: unknown) => (write(sheetKey, document) ? { ok: true, error: "" } : { ok: false, error: "This browser could not keep the sheet (storage full)." }), [sheetKey]);

  const triesRef = useRef(tries), solvedRef = useRef(solved), loadedRef = useRef(loaded);
  useEffect(() => { triesRef.current = tries; solvedRef.current = solved; loadedRef.current = loaded; }, [tries, solved, loaded]);
  const saveSolved = useCallback((cells: SheetCells, outcome: Record<string, SetCheck>, nextTries: Record<string, number>) => {
    const fresh = questions.filter((q) => outcome[q.id]?.ok && !solvedRef.current.has(q.id)).map((q) => q.id);
    if (!fresh.length) { setSaveNote(""); return; }
    const all = new Set([...solvedRef.current, ...fresh]);
    setSolved(all);
    if (questions.every((q) => all.has(q.id))) setDoneAt(Date.now());
    if (!canSave) return;
    setSaveNote("Saving progress…");
    saveFormulaPracticeSet(set.id, seed, cells, fresh, nextTries)
      .then((r) => setSaveNote(r.error ? `Progress not saved: ${r.error}` : r.saved.length ? "Progress saved" : ""))
      .catch(() => setSaveNote("Progress not saved: check your internet connection and press Check again."));
  }, [questions, canSave, set.id, seed]);

  const check = useCallback(async (_id: string, raw: unknown) => {
    const document = raw as ExcelDocument;
    write(sheetKey, document);
    const cells = valuesOf(document);
    const outcome = checkPracticeSet(questions, original, cells, expected);
    const nextTries = { ...triesRef.current };
    for (const q of questions) if (!solvedRef.current.has(q.id) && outcome[q.id] && !isEmpty(outcome[q.id])) nextTries[q.id] = (nextTries[q.id] ?? 0) + 1;
    setTries(nextTries);
    if (test) {
      // Test: one hand-in. Marks for each question right in every row; the result is kept for this sheet.
      const now = loadedRef.current;
      if (!now || now.finished) return { ok: true, error: "" };
      const score = Math.round(questions.filter((q) => outcome[q.id]?.ok).length * marksEach * 100) / 100;
      const result: TestResult = { score, seconds: Math.min(test.minutes * 60, Math.round((Date.now() - now.startedAt) / 1000)), results: outcome };
      write(`${sheetKey}:result`, result);
      const best = now.best && (now.best.score > score || (now.best.score === score && now.best.seconds <= result.seconds)) ? now.best : result;
      write(bestKey, best);
      setLoaded({ ...now, finished: result, best });
      setCurrent(Math.max(0, questions.findIndex((q) => !outcome[q.id]?.ok)));
    } else setResults(outcome);
    saveSolved(cells, outcome, nextTries);
    return { ok: true, error: "" };
  }, [questions, original, expected, sheetKey, bestKey, test, marksEach, saveSolved]);

  const submitTest = useCallback(() => trigger.current?.(), []);
  const question = questions[current];
  const result = shownResults[question.id];
  const live = !test || Boolean(finished); // feedback, hints and answers: practice, or after the test
  const go = useCallback((index: number) => { setCurrent(index); setHintOpen(false); setAnswerOpen(false); setAboutOpen(false); }, []);
  const solvedCount = questions.filter((q) => solved.has(q.id)).length;
  const allDone = !test && questions.every((q) => solved.has(q.id));
  const tip = live && result ? mistakeTip(result, question) : null;
  // The booklet's explanation of the formulas this question uses (lib/formula-guide.ts, the same text as the booklet),
  // and the booklet page: the question's own card on booklet sets, the first card it needs on exam-style sheets.
  const guide = useMemo(() => guideFor(question.answer, { uses: question.uses, mustContain: question.mustContain, section: exam ? undefined : set.id }).slice(0, 3), [question, exam, set.id]);
  const bookletPage = question.page ?? (guide[0] ? guidePage(guide[0]) : undefined);
  const marks = useMemo(() => ({ target: question.range, bad: live && result && !result.ok && !isEmpty(result) ? result.ref : null }), [question.range, live, result]);

  const panel = (
    <section aria-label="Questions" className="flex max-h-[40vh] min-h-0 flex-none flex-col border-b border-slate-300 bg-white px-3 py-1.5 text-slate-900">
      <div className="flex flex-none items-center gap-2">
        <nav aria-label="Question list" className="flex min-w-0 flex-1 gap-1 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
          {questions.map((q, i) => {
            const r = shownResults[q.id], right = test ? Boolean(finished && r?.ok) : solved.has(q.id), wrong = live && r && !r.ok && !isEmpty(r);
            return (
              <button key={q.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(i)} aria-current={i === current ? "step" : undefined}
                className={`h-7 min-w-10 flex-none rounded-md border px-2 text-xs font-black ${i === current ? "border-blue-700 bg-blue-700 text-white" : right ? "border-emerald-400 bg-emerald-50 text-emerald-800" : wrong || (finished && !r?.ok) ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-300 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50"}`}>
                {right ? "✓ " : finished ? "✘ " : ""}Q{i + 1}
              </button>
            );
          })}
        </nav>
        {loaded && (test || set.timed) && <Clock startedAt={loaded.startedAt} limitSeconds={test ? test.minutes * 60 : undefined} stoppedAt={finished ? loaded.startedAt + finished.seconds * 1000 : doneAt} onExpire={test ? submitTest : undefined} />}
        {test
          ? finished
            ? <span className="flex-none rounded-md bg-emerald-600 px-2 py-1 text-xs font-black text-white">Score {finished.score} / {test.marks}</span>
            : <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setDialog("submit")} className="h-7 flex-none rounded-md bg-emerald-700 px-3 text-xs font-black text-white shadow-sm hover:bg-emerald-800">Submit test</button>
          : <>
            <span className="flex-none whitespace-nowrap rounded-md bg-emerald-50 px-2 py-1 text-xs font-black text-emerald-800">{solvedCount} / {questions.length} solved</span>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => trigger.current?.()} className="h-7 flex-none rounded-md bg-emerald-700 px-3 text-xs font-black text-white shadow-sm hover:bg-emerald-800">✔ Check</button>
          </>}
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setCollapsed((v) => !v)} aria-expanded={!collapsed}
          className="h-7 flex-none rounded-md border border-blue-700 bg-blue-700 px-2 text-xs font-black text-white hover:bg-blue-800">{collapsed ? "Show Questions" : "Hide Questions"}</button>
      </div>
      {!collapsed && (
        <div className="mt-1 min-h-0 overflow-y-auto text-sm leading-snug">
          {finished && test && (
            <div className="mb-1 flex flex-wrap items-center gap-2 rounded-md bg-emerald-50 px-2 py-1.5 text-[13px] font-bold text-emerald-900">
              <span className="font-black">Test result: {finished.score} / {test.marks}</span>
              <span>· {questions.filter((q) => finished.results[q.id]?.ok).length} of {questions.length} right · time {clock(finished.seconds)}</span>
              {loaded?.best && <span>· best {loaded.best.score} in {clock(loaded.best.seconds)}</span>}
              <span className="flex-1" />
              <Link href={`/typing/formula-practice/${set.id}?mode=test`} className="rounded-md bg-emerald-700 px-2 py-0.5 text-xs font-black text-white hover:bg-emerald-800">New test (new sheet)</Link>
              <Link href={`/typing/formula-practice/${set.id}`} className="rounded-md border border-emerald-600 px-2 py-0.5 text-xs font-black text-emerald-800 hover:bg-emerald-100">Practice mode</Link>
            </div>
          )}
          <p><span className="font-black text-blue-800">Q{current + 1}.</span> {question.prompt}{" "}
            <span className="whitespace-nowrap rounded bg-amber-50 px-1.5 text-xs font-black text-amber-800">{question.range.includes(":") ? `Fill ${question.range}` : `Cell ${question.range}`}</span>
            {test && <span className="ml-1 whitespace-nowrap rounded bg-slate-100 px-1.5 text-xs font-black text-slate-600">{Math.round(marksEach * 100) / 100} marks</span>}
            {live && bookletPage && <span className="ml-1 whitespace-nowrap rounded bg-violet-50 px-1.5 text-xs font-black text-violet-800" title="Samradhi Excel Formula Sheet (booklet) का page">📖 Booklet p. {bookletPage}{exam ? "" : ` · Set ${set.id} Q${current + 1}`}</span>}</p>
          {live && result && (
            <p role="status" className={`mt-1 rounded-md px-2 py-1 text-[13px] font-bold ${result.ok ? "bg-emerald-50 text-emerald-800" : isEmpty(result) ? "bg-slate-50 text-slate-600" : "bg-rose-50 text-rose-800"}`}>
              {feedback(result, question)}
              {!result.ok && !isEmpty(result) && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => goTo.current?.(result.ref)} className="ml-2 rounded border border-rose-300 bg-white px-1.5 text-xs font-black text-rose-700 hover:bg-rose-100">Go to {result.ref}</button>}
              {result.ok && saveNote ? <span className="ml-2 font-semibold opacity-80">· {saveNote}</span> : null}
            </p>
          )}
          {tip && <p className="mt-1 rounded-md bg-sky-50 px-2 py-1 text-[13px] font-bold text-sky-900">🧑‍🏫 {tip}</p>}
          {live && result?.ok && formulaParts(question).length > 0 && <p className="mt-1 text-xs font-semibold text-slate-600">इस formula में: {formulaParts(question).join(" · ")}</p>}
          {!test && !result && solved.has(question.id) && <p className="mt-1 rounded-md bg-emerald-50 px-2 py-1 text-[13px] font-bold text-emerald-800">✔ यह सवाल पहले हल हो चुका है।</p>}
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {live && guide.length > 0 && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setAboutOpen((v) => !v)} aria-expanded={aboutOpen}
              className="rounded-md border border-violet-300 bg-violet-50 px-2 py-0.5 text-xs font-black text-violet-900 hover:bg-violet-100">📖 {aboutOpen ? "Hide description" : "Description"}</button>}
            {live && question.hint && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setHintOpen((v) => !v)} className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-black text-amber-900 hover:bg-amber-100">💡 Hint</button>}
            {live && <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setAnswerOpen((v) => !v)} aria-expanded={answerOpen}
              className="rounded-md border border-slate-300 px-2 py-0.5 text-xs font-black text-slate-700 hover:bg-slate-50">{answerOpen ? "Hide answer" : "Show answer"}</button>}
            <button type="button" onMouseDown={(e) => e.preventDefault()} disabled={current === 0} onClick={() => go(current - 1)} className="rounded-md border border-slate-300 px-2 py-0.5 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:opacity-40">← Prev</button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} disabled={current === questions.length - 1} onClick={() => go(current + 1)} className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-40">Next →</button>
            {test && !finished && <span className="text-xs font-semibold text-slate-500">Test: hints और answers आख़िर में दिखेंगे। समय ख़त्म होने पर test अपने-आप submit होगा।</span>}
            {saveNote && !result?.ok && <span className="text-xs font-semibold text-slate-500">{saveNote}</span>}
          </div>
          {hintOpen && live && question.hint && <p className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-[13px] font-bold text-amber-900">💡 {question.uses.length ? <>Function: <b>{question.uses.join(", ")}</b>. </> : null}{question.hint}</p>}
          {aboutOpen && live && <GuidePanel entries={guide} />}
          {answerOpen && live && <p className="mt-1 rounded-md bg-slate-900 px-2 py-1 font-mono text-[13px] text-white">{question.range.split(":")[0]}: {question.answer}{question.range.includes(":") ? `  → फिर ${question.range} तक fill करें` : ""}</p>}
          {allDone && (
            <p className="mt-1 rounded-md bg-emerald-100 px-2 py-1 text-[13px] font-black text-emerald-900">🎉 यह set पूरा हो गया!{exam ? " अब New sheet पर दोबारा करें, या Test mode में समय के साथ।" : ""}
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
          <div className="min-w-0"><p className="text-xs font-black uppercase tracking-wider text-violet-300">Formula Practice · {test ? `Test · ${test.minutes} min · ${test.marks} marks` : exam ? "Exam-style sheet" : "Booklet"}</p><h1 className="truncate font-black">{set.id}. {set.title}</h1></div>
        </div>
        <div className="flex items-center gap-2">
          {!canSave && <span className="rounded-lg bg-amber-400/20 px-2 py-1 text-xs font-bold text-amber-200">Admin view: progress not saved</span>}
          {exam && !test && <>
            <Link href={`/typing/formula-practice/${set.id}?mode=test`} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-black hover:bg-emerald-700">⏱ Test mode</Link>
            <button type="button" onClick={() => setDialog("new")} className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-black hover:bg-white/10">New sheet</button>
          </>}
          {!test && <button type="button" onClick={() => setDialog("reset")} className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-black hover:bg-white/10">Reset sheet</button>}
          {test && <Link href={`/typing/formula-practice/${set.id}`} className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-black hover:bg-white/10">Practice mode</Link>}
          <FullscreenButton />
        </div>
      </header>
      <div className="h-[calc(100dvh-3.5rem)] min-h-0">
        {loaded && (
          <RichSheetEditor key={sheetRun} attemptId={`formula-practice-${set.id}`} mode="authoring" original={set.document} initialDocument={sheetRun ? null : loaded.document} locked={false}
            questionBar={panel} autosaveAction={keep} submitAction={check} submitLabel={test ? "Submit test" : "✔ Check"} submitConfirmMessage={null} oneTimeSubmit={false}
            submitTriggerRef={trigger} goToRef={goTo} practiceMarks={marks} />
        )}
      </div>
      <ConfirmDialog open={dialog === "reset"} title="Start this sheet again?" message="Your formulas on this sheet will be removed and the starting sheet comes back. Solved questions stay solved." confirmLabel="Yes, reset" cancelLabel="Cancel"
        onCancel={() => setDialog(null)} onConfirm={() => { setDialog(null); try { localStorage.removeItem(sheetKey); } catch { /* storage unavailable */ } setResults({}); setSheetRun((n) => n + 1); }} />
      <ConfirmDialog open={dialog === "new"} title="Practise on a new sheet?" message="Same questions, new names and numbers — so you practise the formulas, not the answers. This sheet stays saved until you open another new one." confirmLabel="New sheet" cancelLabel="Cancel"
        onCancel={() => setDialog(null)} onConfirm={() => { setDialog(null); const fresh = newSeed(); write(lastSeedKey, fresh); router.push(`/typing/formula-practice/${set.id}?seed=${fresh}`); }} />
      <ConfirmDialog open={dialog === "submit"} title="Submit the test?" message="Your sheet will be marked now. You can still look at it afterwards, with the right answers." confirmLabel="Yes, submit" cancelLabel="Not yet"
        onCancel={() => setDialog(null)} onConfirm={() => { setDialog(null); trigger.current?.(); }} />
    </main>
  );
}

"use client";
import { useMemo, useRef, useState } from "react";
import { RichSheetEditor, type ExcelDocument } from "../../../[language]/[testId]/workspace/rich-sheet-editor";
import { BackButton } from "@/app/_components/back-button";
import { QuestionBar } from "@/components/efficiency/question-bar";
import { AnswerMistakes, marksByNumber } from "@/components/efficiency/answer-mistakes";
import type { QuestionReasons } from "@/lib/mark-reasons";
import { FullScreenButton, useFullScreenBox } from "@/app/typing/_components/full-screen-box";
import type { HeaderFooter } from "@/lib/excel-document";

type Question = { id: string; number: number; display_order: number; instruction: string | null; marks: number; section: string | null; is_visible: boolean };
export type ExcelAnswerSnapshot = { title: string; language: string; questions?: Question[] };

// Read-only: `locked` is the sheet's own submitted state (no editing, no autosave, no submit).
export function ExcelAnswerReview({ attemptId, snapshot, original, document, questionMarks, reasons }: {
  attemptId: string; snapshot: ExcelAnswerSnapshot; original: ExcelDocument; document: ExcelDocument | null;
  questionMarks: { number: number; awardedMarks: number | null; maximumMarks: number }[]; reasons: QuestionReasons[] | null;
}) {
  const [current, setCurrent] = useState(0);
  const questions = useMemo(() => (snapshot.questions ?? []).filter((question) => question.is_visible !== false), [snapshot.questions]);
  const marks = useMemo(() => marksByNumber(questionMarks), [questionMarks]);
  const reasonMap = useMemo(() => (reasons ? new Map(reasons.map((item) => [item.number, item])) : null), [reasons]);
  const number = questions[current]?.number;
  // Picking a question that lost marks moves the sheet to the first cell its marking found wrong.
  const goToRef = useRef<((ref: string) => void) | null>(null);
  const select = (index: number) => {
    setCurrent(index);
    const failed = reasonMap?.get(questions[index]?.number ?? -1)?.checks.find((check) => check.passed === false)?.criterion;
    const target = typeof failed?.cell === "string" ? failed.cell : typeof failed?.range === "string" ? failed.range.split(":")[0] : null;
    if (target && /^[A-Z]{1,3}\d+$/i.test(target)) goToRef.current?.(target.toUpperCase());
  };
  const full = useFullScreenBox<HTMLElement>();
  const questionBar = questions.length ? <>
    <QuestionBar questions={questions} current={current} onSelect={select} language={snapshot.language} />
    {marks.size > 0 && <AnswerMistakes kind="excel" number={number} marks={marks} reasons={reasonMap} />}
  </> : null;
  return (
    <main ref={full.ref} className={`flex h-dvh flex-col overflow-hidden bg-slate-950 ${full.isFull ? "fixed inset-0 z-[60]" : ""}`}>
      <header className="flex flex-wrap items-center gap-3 px-4 py-3 text-white">
        <BackButton href={`/typing/excel-efficiency/results/${attemptId}`} label="Result" dark />
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[.2em] text-emerald-300">Your answer · read only</p>
          <h1 className="truncate text-lg font-black">{snapshot.title}</h1>
        </div>
        <p className="ml-auto text-sm text-slate-300">This is the sheet you submitted. Pick a question: its marks, what is wrong and how to do it show under it.</p>
        <FullScreenButton isFull={full.isFull} onToggle={full.toggle} className="bg-white/15 hover:bg-white/25" />
      </header>
      <HeaderFooterStrip document={document ?? original} />
      <div className="min-h-0 flex-1 bg-slate-100">
        <RichSheetEditor attemptId={attemptId} original={original} initialDocument={document} locked questionBar={questionBar} goToRef={goToRef} />
      </div>
    </main>
  );
}

// The header and footer the student saved (owner, 13 Dec 2026: "excel copy do not showing header footer, how student
// will check why marks cut"). The sheet view shows no page header/footer, so each of the six sections is listed here,
// with Excel's codes named (&[Date] -> [Current Date]).
const CODE_NAMES: [RegExp, string][] = [[/&\[Page\]/gi, "[Page Number]"], [/&\[Pages\]/gi, "[Number of Pages]"], [/&\[Date\]/gi, "[Current Date]"],
  [/&\[Time\]/gi, "[Current Time]"], [/&\[Path\]/gi, "[File Path]"], [/&\[File\]/gi, "[File Name]"], [/&\[Tab\]/gi, "[Sheet Name]"]];
const named = (text: string) => CODE_NAMES.reduce((value, [code, name]) => value.replace(code, name), text);

function HeaderFooterStrip({ document }: { document: ExcelDocument | null }) {
  const sheet = (document as { sheet?: { header?: HeaderFooter; footer?: HeaderFooter } } | null)?.sheet;
  const rows: ["Header" | "Footer", HeaderFooter][] = [["Header", sheet?.header ?? {}], ["Footer", sheet?.footer ?? {}]];
  return (
    <div className="grid gap-1 border-y border-slate-700 bg-slate-900 px-4 py-2 text-xs text-slate-200" data-testid="excel-copy-header-footer">
      {rows.map(([part, values]) => (
        <div key={part} className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="w-14 font-black uppercase tracking-wider text-emerald-300">{part}</span>
          {(["left", "center", "right"] as const).map((side) => (
            <span key={side} className="min-w-0"><span className="text-slate-400">{side === "left" ? "Left" : side === "center" ? "Centre" : "Right"}: </span>
              {values[side] ? <b className="text-white">{named(values[side] as string)}</b> : <i className="text-slate-500">empty</i>}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

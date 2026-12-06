"use client";
import { useMemo, useRef, useState } from "react";
import { RichSheetEditor, type ExcelDocument } from "../../../[language]/[testId]/workspace/rich-sheet-editor";
import { BackButton } from "@/app/_components/back-button";
import { QuestionBar } from "@/components/efficiency/question-bar";
import { AnswerMistakes, marksByNumber } from "@/components/efficiency/answer-mistakes";
import type { QuestionReasons } from "@/lib/mark-reasons";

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
  const questionBar = questions.length ? <>
    <QuestionBar questions={questions} current={current} onSelect={select} language={snapshot.language} />
    {marks.size > 0 && <AnswerMistakes kind="excel" number={number} marks={marks} reasons={reasonMap} />}
  </> : null;
  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-slate-950">
      <header className="flex flex-wrap items-center gap-3 px-4 py-3 text-white">
        <BackButton href={`/typing/excel-efficiency/results/${attemptId}`} label="Result" dark />
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[.2em] text-emerald-300">Your answer · read only</p>
          <h1 className="truncate text-lg font-black">{snapshot.title}</h1>
        </div>
        <p className="ml-auto text-sm text-slate-300">This is the sheet you submitted. Pick a question: its marks, what is wrong and how to do it show under it.</p>
      </header>
      <div className="min-h-0 flex-1 bg-slate-100">
        <RichSheetEditor attemptId={attemptId} original={original} initialDocument={document} locked questionBar={questionBar} goToRef={goToRef} />
      </div>
    </main>
  );
}

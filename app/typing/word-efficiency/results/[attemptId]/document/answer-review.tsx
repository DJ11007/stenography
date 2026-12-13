"use client";
import { useMemo, useState } from "react";
import type { QuestionReasons } from "@/lib/mark-reasons";
import { AnswerMistakes, marksByNumber } from "@/components/efficiency/answer-mistakes";
import { RichDocumentEditor } from "../../../[language]/[testId]/workspace/rich-document-editor";
import { BackButton } from "@/app/_components/back-button";
import { QuestionBar } from "@/components/efficiency/question-bar";
import { FullScreenButton, useFullScreenBox } from "@/app/typing/_components/full-screen-box";
import type { WorkingMatterSnapshot } from "@/lib/word-docx";

type Question = { id: string; question_version_id: string; number: number; display_order: number; instruction: string | null; marks: number; section: string | null; is_visible: boolean };
export type AnswerReviewSnapshot = { title: string; language: string; questions?: Question[]; working_matter: WorkingMatterSnapshot; editor_capabilities: Record<string, unknown> };

// Read-only: `locked` is the editor's own submitted state (no typing, no formatting, no autosave), so
// the page shows the submitted document exactly as the student left it -- header, borders, shading,
// indents, bullets, page border, table formatting -- and the student can scroll and zoom through it.
export function AnswerReview({ attemptId, snapshot, document, questionMarks = [], reasons = null }: { attemptId: string; snapshot: AnswerReviewSnapshot; document: unknown; questionMarks?: { number: number; awardedMarks: number | null; maximumMarks: number }[]; reasons?: QuestionReasons[] | null }) {
  const [current, setCurrent] = useState(0);
  const full = useFullScreenBox<HTMLElement>();
  const questions = (snapshot.questions ?? []).filter(question => question.is_visible !== false);
  const marks = useMemo(() => marksByNumber(questionMarks), [questionMarks]);
  const reasonMap = useMemo(() => (reasons ? new Map(reasons.map(item => [item.number, item])) : null), [reasons]);
  return (
    <main ref={full.ref} className={`flex min-h-screen flex-col bg-slate-950 ${full.isFull ? "fixed inset-0 z-[60] overflow-auto" : ""}`}>
      <header className="flex flex-wrap items-center gap-3 px-4 py-3 text-white">
        <BackButton href={`/typing/word-efficiency/results/${attemptId}`} label="Result" dark />
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-[.2em] text-cyan-300">Your answer · read only</p>
          <h1 className="truncate text-lg font-black">{snapshot.title}</h1>
        </div>
        <p className="ml-auto text-sm text-slate-300">This is the document you submitted. Pick a question: its marks, what is wrong and how to do it show under it.</p>
        <FullScreenButton isFull={full.isFull} onToggle={full.toggle} className="bg-white/15 hover:bg-white/25" />
      </header>
      <div className="min-h-0 flex-1">
        <RichDocumentEditor
          attemptId={attemptId}
          original={snapshot.working_matter}
          capabilities={snapshot.editor_capabilities}
          initialDocument={document}
          locked
          hideSubmit
          documentLanguage={snapshot.language.toLowerCase() === "hindi" ? "Hindi" : "English (U.S.)"}
          questionBar={questions.length ? <>
            <QuestionBar questions={questions} current={current} onSelect={setCurrent} language={snapshot.language} />
            {marks.size > 0 && <AnswerMistakes kind="word" number={questions[current]?.number} marks={marks} reasons={reasonMap} />}
          </> : undefined}
        />
      </div>
    </main>
  );
}

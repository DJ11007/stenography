"use client";

import type { QuestionReasons } from "@/lib/mark-reasons";
import { MarkReasons } from "./mark-reasons";

// Under the question bar of a student's own answer copy (Word / Excel "View your answer", owner 6 Dec 2026): for the
// question picked, the marks it got and -- when it lost marks -- what is wrong in this copy and how it should be done,
// so the student reads the mistake right beside their own document or sheet. Live exam attempts get this once the
// student's own result opens -- every part handed in (migration 202612061900; reasons = null until then).
export type QuestionMarks = { number: number; awarded: number | null; maximum: number };

export function AnswerMistakes({ kind, number, marks, reasons }: { kind: "word" | "excel"; number: number | undefined; marks: Map<number, QuestionMarks>; reasons: Map<number, QuestionReasons> | null }) {
  if (number === undefined) return null;
  const mark = marks.get(number);
  const reason = reasons?.get(number);
  const full = mark?.awarded != null && mark.awarded >= mark.maximum;
  return (
    <div className="max-h-[26vh] flex-none overflow-y-auto border-b border-slate-300 bg-slate-50 px-3 py-1.5 text-slate-900">
      <p className="text-xs font-black">
        Q{number}:{" "}
        {mark?.awarded == null ? <span className="text-slate-600">not marked yet</span>
          : <span className={full ? "text-emerald-700" : mark.awarded > 0 ? "text-amber-700" : "text-rose-700"}>{mark.awarded} / {mark.maximum} marks{full ? " -- all correct ✔" : ""}</span>}
      </p>
      {!full && mark?.awarded != null && (reason ? <MarkReasons kind={kind} reasons={reason} />
        : reasons === null ? <p className="mt-1 text-xs font-bold text-amber-800">What is wrong here, and how to do it, shows once your live exam result opens (all parts submitted). / सभी भाग जमा होने पर जब आपका रिज़ल्ट खुलेगा, तब यहाँ दिखेगा कि क्या गलत है और सही तरीका क्या है।</p>
        : <p className="mt-1 text-xs text-slate-600">Compare your work with the question above.</p>)}
    </div>
  );
}

// The result RPC's questions -> marks by question number.
export function marksByNumber(questions: { number: number; awardedMarks: number | null; maximumMarks: number }[] | undefined) {
  return new Map((questions ?? []).map((question) => [question.number, { number: question.number, awarded: question.awardedMarks, maximum: question.maximumMarks }]));
}

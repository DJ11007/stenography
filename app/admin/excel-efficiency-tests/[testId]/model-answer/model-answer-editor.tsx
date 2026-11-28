"use client";
import Link from "next/link";
import { useConfirmBox } from "@/app/_components/use-confirm-box";
import { useState } from "react";
import { resetExcelQuestion } from "@/lib/model-answer-reset";
import { isStaleServerActionError } from "@/lib/pending-attempts";
import { RichSheetEditor, type ExcelDocument } from "@/app/typing/excel-efficiency/[language]/[testId]/workspace/rich-sheet-editor";
import { diffExcelDocuments, excelQuestionRules, excelRuleGroups, requireFormulas } from "@/lib/excel-document-diff";
import { checkExcelEfficiencySheet, resetExcelEfficiencyModelAnswer, saveExcelEfficiencyModelAnswer, saveExcelEfficiencyQuestionRules } from "../../actions";
import { CheckMarks } from "@/components/efficiency/check-marks";

type Question = { id: string; number: number; instruction: string; marks: number; graded: boolean; handWritten?: boolean; criteria?: unknown[] };

// The admin solves the paper in the real Excel sheet, one question at a time, and presses "Save answer for Q<n>".
// What changed since the question was opened (formatting, typed values and formulas' results, merged cells, page
// settings...) becomes that question's marking rules, with the question's marks shared between the things it asks.
// Questions are answered in order: the sheet as it stood when a question was opened is that question's "before".
export function ModelAnswerEditor({ versionId, original, initialDocument, questions, autoGradingHref, startQuestion = null }: { versionId: string; original: ExcelDocument; initialDocument: unknown; questions: Question[]; autoGradingHref: string; startQuestion?: number | null }) {
  const firstOpen = (startQuestion !== null && questions.some((question) => question.number === startQuestion) ? startQuestion : null) ?? questions.find((question) => !question.graded)?.number ?? null;
  const [latest, setLatest] = useState<unknown>(initialDocument ?? null);
  const [checkpoints, setCheckpoints] = useState<Record<number, unknown>>(() => (initialDocument != null && firstOpen !== null ? { [firstOpen]: initialDocument } : {}));
  const [graded, setGraded] = useState<Set<number>>(() => new Set(questions.filter((question) => question.graded).map((question) => question.number)));
  const [activeNumber, setActiveNumber] = useState<number | null>(firstOpen);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [showQuestion, setShowQuestion] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [resettingQuestion, setResettingQuestion] = useState(false);
  // An on-page "Are you sure?" box instead of the browser's confirm() (see useConfirmBox).
  const [ask, confirmBox] = useConfirmBox();

  const ready = latest !== null;
  const active = questions.find((question) => question.number === activeNumber) ?? null;
  const hasProgress = graded.size > 0 || Boolean(initialDocument);

  const handleReset = async () => {
    if (!(await ask("Reset the model answer for this test? This clears every question's saved answer and auto-grading rule here — it does not change any student's already-graded result. This can't be undone.", "Reset all"))) return;
    setResetting(true); setMessage(null);
    const result = await resetExcelEfficiencyModelAnswer(versionId).catch((error: unknown) => ({ ok: false, error: isStaleServerActionError(error) ? "This page was updated on the server. Refresh the page, then press Reset again." : "Could not reset. Check your internet connection and try again." }));
    if (!result.ok) { setResetting(false); setMessage({ text: result.error, ok: false }); return; }
    window.location.reload();
  };

  // "Reset Q<n>": only this question's answer is undone in the sheet (the cells, merges and sheet settings its marking
  // checks look at go back to the starting sheet) and its rules are cleared, so it can be solved again. Other questions
  // keep their answers and rules. Rules written by hand for the paper are kept.
  const handleResetQuestion = async () => {
    if (!active || latest === null) return;
    const handWritten = Boolean(active.handWritten);
    if (!(await ask(`Reset Q${active.number} only? Its answer is undone in the sheet and ${handWritten ? "you can solve it again (its marking was written by hand and is kept)" : "its marking rules are cleared, so you can solve it again"}. Other questions are not changed. Changes in the sheet that were not saved yet are lost.`, `Reset Q${active.number}`))) return;
    const { document, undone } = resetExcelQuestion(latest, original, active.criteria ?? []);
    if (!undone) {
      setMessage({ text: `Q${active.number} has no saved answer to undo. Undo it by hand in the sheet, then press "Save answer for Q${active.number}".`, ok: false });
      return;
    }
    setResettingQuestion(true); setMessage(null);
    const fail = (error: unknown) => ({ ok: false, error: isStaleServerActionError(error) ? "This page was updated on the server. Refresh the page, then try again." : "Could not reset. Check your internet connection and try again." });
    const saved = await saveExcelEfficiencyModelAnswer(versionId, document).catch(fail);
    if (!saved.ok) { setResettingQuestion(false); setMessage({ text: saved.error, ok: false }); return; }
    if (!handWritten) {
      const cleared = await saveExcelEfficiencyQuestionRules(versionId, active.number, []).catch(fail);
      if (!cleared.ok) { setResettingQuestion(false); setMessage({ text: cleared.error, ok: false }); return; }
    }
    // A full reload, as "Reset all" does: the editor must rebuild the paper from the saved answer.
    window.location.assign(`?question=${active.number}`); // eslint-disable-line @next/next/no-location-assign-relative-destination
  };

  const selectQuestion = (number: number) => {
    if (!ready) return;
    setCheckpoints((current) => (number in current ? current : { ...current, [number]: latest }));
    setActiveNumber(number);
    setMessage(null);
  };

  // Nothing saved yet: the sheet as first drawn is the "before" state of the question that starts open.
  const handleReady = (sheet: ExcelDocument) => {
    if (latest === null) {
      setLatest(sheet);
      if (activeNumber !== null) setCheckpoints((current) => (activeNumber in current ? current : { ...current, [activeNumber]: sheet }));
    }
  };

  const saveActiveAnswer = async (_id: string, document: unknown): Promise<{ ok: boolean; error: string }> => {
    // The rules come from the sheet on this computer, so the sheet and the question's rules are saved at the same
    // time rather than one after the other.
    const before = activeNumber !== null ? checkpoints[activeNumber] ?? document : document;
    const { changes, unsupported } = diffExcelDocuments(before, document);
    // A question marked by hand-written rules keeps them: only the sheet is saved.
    const rules = active && !active.handWritten ? requireFormulas(excelQuestionRules(active.marks, excelRuleGroups(document, changes), active.instruction), document as ExcelDocument, active.instruction) : [];
    const [saved, result] = await Promise.all([
      saveExcelEfficiencyModelAnswer(versionId, document),
      activeNumber !== null && rules.length ? saveExcelEfficiencyQuestionRules(versionId, activeNumber, rules) : Promise.resolve({ ok: true, error: "" }),
    ]);
    if (!saved.ok) return saved;
    setLatest(document);
    if (activeNumber === null || !active) return { ok: true, error: "" };
    if (active.handWritten) {
      setMessage({ text: `Q${activeNumber}'s answer was saved. Its marking was written by hand for this paper, so it was kept as it is.`, ok: true });
      return { ok: true, error: "" };
    }
    if (!rules.length) {
      setMessage({ text: `No change was detected for Q${activeNumber}${unsupported.length ? ` that can be marked automatically (${unsupported.join(", ")} cannot be)` : ""} — nothing was changed in the sheet, so this question keeps its old rules and otherwise needs manual marking.`, ok: false });
      return { ok: true, error: "" };
    }
    if (!result.ok) return { ok: false, error: result.error };
    const nextGraded = new Set(graded); nextGraded.add(activeNumber); setGraded(nextGraded);
    setMessage(unsupported.length
      ? { text: `Q${activeNumber} is graded, but these changes cannot be marked automatically and are not part of its rules: ${unsupported.join(", ")}.`, ok: false }
      : { text: `Saved. Q${activeNumber} is now auto-graded from your answer (${rules.length} part${rules.length === 1 ? "" : "s"}).`, ok: true });
    const upcoming = questions.find((question) => !nextGraded.has(question.number));
    if (upcoming) {
      setCheckpoints((current) => (upcoming.number in current ? current : { ...current, [upcoming.number]: document }));
      setActiveNumber(upcoming.number);
    } else setActiveNumber(null);
    return { ok: true, error: "" };
  };

  if (!questions.length) return <p className="mt-6 rounded-2xl bg-amber-50 p-5 text-sm font-bold text-amber-900">Add at least one question to this test (in the question editor) before authoring a model answer.</p>;

  return (
    <div className="mt-2">
      {confirmBox}
      <div className="rounded-2xl bg-white px-3 py-2 shadow">
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
            {questions.map((question) => {
              const done = graded.has(question.number), current = activeNumber === question.number;
              return (
                <button key={question.id} type="button" disabled={!ready} onClick={() => selectQuestion(question.number)} aria-pressed={current}
                  aria-label={`Question ${question.number}, ${question.marks} marks, ${done ? "graded" : "not graded"}`} title={`Q${question.number} · ${question.marks} marks · ${done ? "graded" : "not graded"}`}
                  className={`flex h-7 flex-none items-center gap-1 rounded-md border px-2 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50 ${current ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"}`}>
                  Q{question.number}
                  <span aria-hidden className={`text-[13px] leading-none ${current ? (done ? "text-green-300" : "text-red-300") : done ? "text-green-600" : "text-red-600"}`}>{done ? "✓" : "✗"}</span>
                </button>
              );
            })}
          </div>
          <button type="button" onClick={() => setShowQuestion((open) => !open)} aria-expanded={showQuestion} aria-label={showQuestion ? "Hide the question text" : "Show the question text"} title={showQuestion ? "Hide the question text" : "Show the question text"}
            className="flex h-7 w-7 flex-none items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100">
            <svg viewBox="0 0 24 24" aria-hidden className={`h-4 w-4 transition-transform ${showQuestion ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
          </button>
          <Link href={autoGradingHref} className="h-7 flex-none rounded-md border border-emerald-300 px-2 py-1 text-xs font-black text-emerald-800 hover:bg-emerald-50">Auto-grading</Link>
          <CheckMarks disabled={!ready} run={() => checkExcelEfficiencySheet(versionId, latest)} />
          {active && <button type="button" disabled={resettingQuestion || !ready} onClick={handleResetQuestion} title={`Undo only Q${active.number}'s answer and solve it again; the other questions keep theirs`}
            className="h-7 flex-none rounded-md border border-amber-300 px-2 text-xs font-black text-amber-800 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40">{resettingQuestion ? "Resetting…" : `Reset Q${active.number}`}</button>}
          <button type="button" disabled={resetting || !hasProgress} onClick={handleReset} title={hasProgress ? "Clear every saved answer and start this paper over" : "Nothing to reset yet"}
            className="h-7 flex-none rounded-md border border-red-200 px-2 text-xs font-black text-red-700 disabled:cursor-not-allowed disabled:opacity-40">{resetting ? "Resetting…" : "Reset all"}</button>
        </div>
        {!ready && <p className="mt-1 text-xs text-slate-500">Loading the sheet…</p>}
        {active && showQuestion && <p className="mt-1.5 text-sm text-slate-900"><span className="font-black text-emerald-800">Q{active.number}.</span> {active.instruction} <span className="whitespace-nowrap text-[11px] font-bold text-slate-500">({active.marks} marks)</span></p>}
        {!active && ready && <p className="mt-1.5 rounded-md bg-green-50 px-2 py-1 text-xs font-bold text-green-900">✓ Model Answer saved: all {questions.length} questions are auto-graded. Click a question to redo it, or open Auto-grading to check them and turn on automatic publishing.</p>}
        {message && <p role={message.ok ? "status" : "alert"} className={`mt-1.5 rounded-md px-2 py-1 text-xs font-bold ${message.ok ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-900"}`}>{message.text}</p>}
      </div>
      <section className="mt-2 h-[calc(100dvh-8.5rem)] min-h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow">
        <RichSheetEditor attemptId={versionId} original={original} initialDocument={initialDocument as ExcelDocument | null} locked={false} mode="authoring" oneTimeSubmit={false}
          submitLabel={active ? `Save answer for Q${active.number}` : "Save Model Answer"} submitConfirmMessage={null}
          autosaveAction={saveExcelEfficiencyModelAnswer} submitAction={saveActiveAnswer} onReady={handleReady} />
      </section>
    </div>
  );
}

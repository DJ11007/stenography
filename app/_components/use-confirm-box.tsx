"use client";

import { useRef, useState, type ReactNode } from "react";

// An on-page "Are you sure?" box to use instead of the browser's confirm(): some browsers (the app's own browser
// pane, embedded views) answer confirm() with Cancel without showing it, so a Reset button did nothing (28 Nov 2026).
//   const [ask, confirmBox] = useConfirmBox();
//   if (!(await ask("Reset?", "Reset"))) return;   ...and render {confirmBox} somewhere in the page.
export function useConfirmBox(): [(text: string, yes?: string) => Promise<boolean>, ReactNode] {
  const [question, setQuestion] = useState<{ text: string; yes: string } | null>(null);
  const answer = useRef<((value: boolean) => void) | null>(null);
  const ask = (text: string, yes = "OK") => new Promise<boolean>((resolve) => { answer.current = resolve; setQuestion({ text, yes }); });
  const close = (value: boolean) => { setQuestion(null); answer.current?.(value); answer.current = null; };
  const box = question && (
    <div role="presentation" className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/40 p-4" onMouseDown={() => close(false)}>
      <div role="alertdialog" aria-modal="true" aria-label="Please confirm" onMouseDown={(event) => event.stopPropagation()} onKeyDown={(event) => { if (event.key === "Escape") close(false); }} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
        <p className="text-sm font-bold text-slate-800">{question.text}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" autoFocus onClick={() => close(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-black text-slate-700">Cancel</button>
          <button type="button" onClick={() => close(true)} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-black text-white">{question.yes}</button>
        </div>
      </div>
    </div>
  );
  return [ask, box];
}

"use client";

import { useActionState } from "react";
import { resetStudentAppDevice, setStudentAppAccess, type StudentActionState } from "./actions";

const initial: StudentActionState = {};

// B14: the SCTyping desktop app unlocks on this student's account (1 PC) until the chosen date. See actions.ts.
export function AppAccessControls({ studentId, accessUntil, boundAt, lastSeenAt }: { studentId: string; accessUntil: string | null; boundAt: string | null; lastSeenAt: string | null }) {
  const [state, action, pending] = useActionState(setStudentAppAccess, initial);
  const [resetState, resetAction, resetPending] = useActionState(resetStudentAppDevice, initial);
  const istDate = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
  const show = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  const active = accessUntil ? new Date(accessUntil).getTime() > new Date().getTime() : false;

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
      <h3 className="text-xs font-black uppercase tracking-wide text-emerald-800">SCTyping desktop app</h3>
      <p className="mt-1 text-sm text-slate-700">
        {accessUntil ? (active ? <>Unlocked until <b>{show(accessUntil)}</b></> : <>Ended on <b>{show(accessUntil)}</b></>) : "No app access (free trial tests only)."}
        {" · "}{boundAt ? <>PC linked {show(boundAt)}{lastSeenAt ? `, last check ${show(lastSeenAt)}` : ""}</> : "No PC linked yet"}
      </p>
      <form action={action} className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="studentId" value={studentId} />
        <label className="text-xs font-bold text-slate-600">App access until
          <input name="appAccessUntil" type="date" defaultValue={accessUntil ? istDate(accessUntil) : ""} className="input mt-1 block" />
        </label>
        <button disabled={pending} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-black text-white disabled:opacity-60">{pending ? "Saving…" : "Save app access"}</button>
      </form>
      <p className="mt-1 text-[11px] text-slate-500">Set when the student pays for the app; clear the date to remove access. They sign in inside the app with this website account, and the first PC they sign in on is their app PC.</p>
      {state.error && <p role="alert" className="mt-2 text-xs font-bold text-red-700">{state.error}</p>}
      {state.success && <p className="mt-2 text-xs font-bold text-green-700">{state.success}</p>}
      {boundAt && (
        <form action={resetAction} className="mt-3" onSubmit={(event) => { if (!confirm("Free this student's app PC so they can sign in on a different PC?")) event.preventDefault(); }}>
          <input type="hidden" name="studentId" value={studentId} />
          <button disabled={resetPending} className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-black text-slate-800 hover:bg-slate-300 disabled:opacity-60">{resetPending ? "Freeing…" : "Change PC (free the linked PC)"}</button>
        </form>
      )}
      {resetState.error && <p role="alert" className="mt-2 text-xs font-bold text-red-700">{resetState.error}</p>}
      {resetState.success && <p className="mt-2 text-xs font-bold text-green-700">{resetState.success}</p>}
    </div>
  );
}

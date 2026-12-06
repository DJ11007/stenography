"use client";

import { useActionState } from "react";
import { setStenoStudent, type StudentActionState } from "./actions";

// Admin > Students > [id]: the "Steno student" tick. A steno student sees the steno parts of My Improvement Plan;
// a Stenography plan or 3+ steno tests count too, without the tick.
export function StenoStudentToggle({ studentId, ticked, stenoStudent }: { studentId: string; ticked: boolean | null; stenoStudent: boolean | null }) {
  const [state, action, pending] = useActionState<StudentActionState, FormData>(setStenoStudent, {});
  return <form action={action} className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-4">
    <input type="hidden" name="studentId" value={studentId} />
    <input type="hidden" name="steno" value={ticked ? "false" : "true"} />
    <div className="mr-auto">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Steno student</p>
      <p className="mt-1 text-sm text-slate-700">{stenoStudent === null ? "Not known yet (apply migration 202612061800)." : stenoStudent ? "Yes -- the Improvement Plan shows the steno parts." : "No -- the Improvement Plan shows typing only."} <span className="text-slate-500">(A Stenography plan, this tick, or 3+ steno tests.)</span></p>
      {state.error && <p className="mt-1 text-sm font-bold text-red-700">{state.error}</p>}
      {state.success && <p className="mt-1 text-sm font-bold text-green-700">{state.success}</p>}
    </div>
    <button type="submit" disabled={pending || ticked === null} className={`rounded-lg px-4 py-2 text-sm font-black ${ticked ? "border border-slate-300 bg-white text-slate-800" : "bg-emerald-700 text-white"} disabled:opacity-50`}>{pending ? "Saving..." : ticked ? "Remove steno tick" : "Tick as steno student"}</button>
  </form>;
}

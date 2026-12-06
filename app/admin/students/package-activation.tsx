"use client";

import { useActionState } from "react";
import { activateStudentPackage, type StudentActionState } from "./actions";

const initial: StudentActionState = {};

export type PackageOption = { id: string; title: string; duration_label: string; price_label: string; modules: string[] };
export type PackageActivationRow = { id: string; package_title: string; days: number; new_end: string; created_at: string };

const show = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

// The one-click plan: pick the package the student paid for, click Activate. Website + app follow the plan's end date.
export function PackageActivation({ studentId, packages, history, validityEnd }: { studentId: string; packages: PackageOption[]; history: PackageActivationRow[]; validityEnd: string | null }) {
  const [state, action, pending] = useActionState(activateStudentPackage, initial);
  const running = validityEnd ? new Date(validityEnd).getTime() > new Date().getTime() : false;

  return (
    <div className="rounded-xl border border-purple-200 bg-purple-50 p-4">
      <h3 className="text-xs font-black uppercase tracking-wide text-purple-800">Paid plan (one click)</h3>
      <p className="mt-1 text-sm text-slate-700">
        {validityEnd ? (running ? <>Plan active until <b>{show(validityEnd)}</b> (website + app).</> : <>Plan ended on <b>{show(validityEnd)}</b>: website locked until renewed.</>) : "No paid plan: free limits apply."}
      </p>
      <form action={action} className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(event) => { if (!confirm(running ? "Renew: add this package's days to the current end date?" : "Activate this package for the student?")) event.preventDefault(); }}>
        <input type="hidden" name="studentId" value={studentId} />
        <label className="text-xs font-bold text-slate-600">Package
          <select name="packageId" required defaultValue={packages[0]?.id ?? ""} className="input mt-1 block min-w-64">
            {packages.map((p) => <option key={p.id} value={p.id}>{p.title} · {p.duration_label} · {p.price_label} ({p.modules.join(", ")})</option>)}
          </select>
        </label>
        <button disabled={pending || packages.length === 0} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-black text-white hover:bg-purple-800 disabled:opacity-60">{pending ? "Activating…" : running ? "Renew" : "Activate"}</button>
      </form>
      <p className="mt-1 text-[11px] text-slate-500">Opens the package&apos;s modules, removes the free test limits and unlocks the SCTyping app (same end date). Renewing before the end adds the days to the current end. Packages and durations: Admin &gt; Homepage &gt; course packages (write the duration like &quot;1 month&quot;, &quot;3 months&quot;, &quot;1 year&quot;).</p>
      {state.error && <p role="alert" className="mt-2 text-xs font-bold text-red-700">{state.error}</p>}
      {state.success && <p className="mt-2 text-xs font-bold text-green-700">{state.success}</p>}
      {history.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-slate-600">
          {history.map((h) => <li key={h.id}>{show(h.created_at)}: {h.package_title} ({h.days} days) → until {show(h.new_end)}</li>)}
        </ul>
      )}
    </div>
  );
}

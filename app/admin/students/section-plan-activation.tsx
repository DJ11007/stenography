"use client";

import { useActionState, useState } from "react";
import { activateStudentPlans, endStudentSectionPlan, type StudentActionState } from "./actions";
import { PLAN_SECTIONS, SECTION_LABELS, daysLabel, plansBySection, purchaseTotals, rupees, showDate, type SectionPlan, type SectionPlanStatus } from "@/lib/section-plans";

const initial: StudentActionState = {};

export type PlanPurchaseRow = { id: string; items: { section: string; title: string; price: number; new_end: string }[]; total: number; discount: number; net: number; created_at: string };

// Plans the student paid for: pick one plan per section (or leave "—"), check the amount, Activate. Each section gets
// its own end date; renewing a running section adds the days to its end. Migration 202612061200.
export function SectionPlanActivation({ studentId, plans, status, history }: { studentId: string; plans: SectionPlan[]; status: SectionPlanStatus[]; history: PlanPurchaseRow[] }) {
  const [state, action, pending] = useActionState(activateStudentPlans, initial);
  const [endState, endAction, endPending] = useActionState(endStudentSectionPlan, initial);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const grouped = plansBySection(plans);
  const chosen = plans.filter((plan) => Object.values(picked).includes(plan.id));
  const totals = purchaseTotals(chosen);
  const newRules = status[0]?.plan_rules ?? false;

  return (
    <div className="rounded-xl border border-purple-200 bg-purple-50 p-4">
      <h3 className="text-xs font-black uppercase tracking-wide text-purple-800">Plans (Typing · Stenography · Efficiency)</h3>
      <p className="mt-1 text-xs text-slate-600">{newRules ? "New student: without a plan only the free tests are open." : "Existing student: keeps the free access they had before plans (a plan adds to it)."}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {PLAN_SECTIONS.map((section) => {
          const s = status.find((row) => row.section === section);
          return (
            <div key={section} className="rounded-lg bg-white p-3 text-sm">
              <p className="font-black text-slate-800">{SECTION_LABELS[section]}</p>
              {s?.active && s.access_until ? <p className="text-emerald-700"><b>{s.plan_title}</b><br />until {showDate(s.access_until)}</p>
                : s?.access_until ? <p className="text-slate-500">Ended {showDate(s.access_until)}</p> : <p className="text-slate-500">No plan</p>}
              {s?.demo_used && <p className="text-[11px] text-slate-400">Demo already used</p>}
              {s?.active && (
                <form action={endAction} className="mt-1" onSubmit={(event) => { if (!confirm(`End the ${SECTION_LABELS[section]} plan now?`)) event.preventDefault(); }}>
                  <input type="hidden" name="studentId" value={studentId} /><input type="hidden" name="section" value={section} />
                  <button disabled={endPending} className="text-[11px] font-bold text-red-700 underline">End now</button>
                </form>
              )}
            </div>
          );
        })}
      </div>
      <form action={action} className="mt-3" onSubmit={(event) => { if (!confirm(`Activate ${chosen.map((p) => `${SECTION_LABELS[p.section]}: ${p.title}`).join(", ")} — net ${rupees(totals.net)}?`)) event.preventDefault(); }}>
        <input type="hidden" name="studentId" value={studentId} />
        <div className="grid gap-2 sm:grid-cols-3">
          {PLAN_SECTIONS.map((section) => (
            <label key={section} className="text-xs font-bold text-slate-600">{SECTION_LABELS[section]}
              <select name="planId" value={picked[section] ?? ""} onChange={(event) => setPicked({ ...picked, [section]: event.target.value })} className="input mt-1 block w-full">
                <option value="">—</option>
                {grouped[section].map((plan) => <option key={plan.id} value={plan.id}>{plan.title}{plan.title === daysLabel(plan.days) ? "" : ` · ${daysLabel(plan.days)}`} · {rupees(plan.price)}{plan.is_published ? "" : " (hidden)"}</option>)}
              </select>
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-slate-700">Total {rupees(totals.total)}{totals.discount ? <> · combo −{rupees(totals.discount)}</> : null} · <b>Net {rupees(totals.net)}</b></p>
          <button disabled={pending || chosen.length === 0} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-black text-white hover:bg-purple-800 disabled:opacity-60">{pending ? "Activating…" : "Activate"}</button>
        </div>
        <input name="note" placeholder="Note (optional, e.g. UPI ref)" className="input mt-2 w-full max-w-sm text-xs" />
      </form>
      <p className="mt-1 text-[11px] text-slate-500">Renewing a running section adds the days to its end. The ₹5 demo is 24 hours, once per section. Plans and amounts: Admin &gt; Plans.</p>
      {state.error && <p role="alert" className="mt-2 text-xs font-bold text-red-700">{state.error}</p>}
      {state.success && <p className="mt-2 text-xs font-bold text-green-700">{state.success}</p>}
      {endState.error && <p role="alert" className="mt-2 text-xs font-bold text-red-700">{endState.error}</p>}
      {endState.success && <p className="mt-2 text-xs font-bold text-green-700">{endState.success}</p>}
      {history.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-slate-600">
          {history.map((h) => <li key={h.id}>{showDate(h.created_at)}: {h.items.map((i) => `${SECTION_LABELS[i.section as keyof typeof SECTION_LABELS] ?? i.section} ${i.title}`).join(" + ")} — {rupees(h.net)}{h.discount ? ` (after ${rupees(h.discount)} combo)` : ""}</li>)}
        </ul>
      )}
    </div>
  );
}

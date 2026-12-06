"use client";

import { useActionState } from "react";
import { saveSectionPlan, type PlanActionState } from "./actions";
import type { PlanSection, SectionPlan } from "@/lib/section-plans";

const initial: PlanActionState = {};

export function PlanEditor({ plan, section }: { plan?: SectionPlan; section: PlanSection }) {
  const [state, action, pending] = useActionState(saveSectionPlan, initial);
  return (
    <form action={action} className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-6">
      <input type="hidden" name="id" value={plan?.id ?? ""} />
      <input type="hidden" name="section" value={section} />
      <label className="font-bold text-slate-600 sm:col-span-2">Name<input name="title" required defaultValue={plan?.title ?? ""} className="input mt-1 block w-full" /></label>
      <label className="font-bold text-slate-600">Days<input name="days" type="number" min={1} required defaultValue={plan?.days ?? 30} className="input mt-1 block w-full" /></label>
      <label className="font-bold text-slate-600">Amount ₹<input name="price" type="number" min={0} required defaultValue={plan?.price ?? 0} className="input mt-1 block w-full" /></label>
      <label className="font-bold text-slate-600">Order<input name="displayOrder" type="number" defaultValue={plan?.display_order ?? 0} className="input mt-1 block w-full" /></label>
      <div className="flex flex-col justify-end gap-1 font-bold text-slate-600">
        <label><input type="checkbox" name="isPublished" defaultChecked={plan?.is_published ?? true} /> Shown</label>
        <label><input type="checkbox" name="isRecommended" defaultChecked={plan?.is_recommended ?? false} /> Recommended</label>
        <label><input type="checkbox" name="isDemo" defaultChecked={plan?.is_demo ?? false} /> 1-day demo (once)</label>
      </div>
      {section === "efficiency" && (
        <>
          <label className="font-bold text-slate-600">Word tests (blank = all)<input name="wordTests" type="number" min={1} defaultValue={plan?.word_tests ?? ""} className="input mt-1 block w-full" /></label>
          <label className="font-bold text-slate-600">Excel tests (blank = all)<input name="excelTests" type="number" min={1} defaultValue={plan?.excel_tests ?? ""} className="input mt-1 block w-full" /></label>
          <label className="flex items-end gap-1 font-bold text-slate-600 sm:col-span-2"><input type="checkbox" name="formulaPractice" defaultChecked={plan?.formula_practice ?? false} /> Formula Practice + booklet PDF</label>
        </>
      )}
      <div className="flex items-end gap-2 sm:col-span-2">
        <button disabled={pending} className="rounded-lg bg-blue-700 px-4 py-2 font-black text-white disabled:opacity-60">{pending ? "Saving…" : plan ? "Save" : "Add plan"}</button>
        {state.error && <span role="alert" className="font-bold text-red-700">{state.error}</span>}
        {state.success && <span className="font-bold text-green-700">{state.success}</span>}
      </div>
    </form>
  );
}

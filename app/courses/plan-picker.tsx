"use client";

import { useState } from "react";
import Image from "next/image";
import { COMBO_DISCOUNT_PERCENT, PLAN_SECTIONS, SECTION_LABELS, daysLabel, plansBySection, purchaseTotals, rupees, type PlanSection, type SectionPlan } from "@/lib/section-plans";

const SUPPORT_PHONE = "917014371324";

const THEME: Record<PlanSection, { head: string; ring: string; text: string; icon: string; note: string }> = {
  typing: { head: "from-blue-600 to-cyan-500", ring: "ring-blue-500", text: "text-blue-700", icon: "⌨", note: "English + Hindi typing tests, exam simulators" },
  stenography: { head: "from-violet-600 to-fuchsia-500", ring: "ring-violet-500", text: "text-violet-700", icon: "🎙", note: "All dictations: Court, Books, exams" },
  efficiency: { head: "from-emerald-600 to-teal-500", ring: "ring-emerald-500", text: "text-emerald-700", icon: "📊", note: "MS Word + Excel efficiency tests" },
};

function planNote(plan: SectionPlan) {
  if (plan.is_demo) return "Full access for 24 hours · once only";
  const parts: string[] = [];
  if (plan.word_tests || plan.excel_tests) parts.push(`First ${plan.word_tests ?? "all"} Word + ${plan.excel_tests ?? "all"} Excel tests`);
  else parts.push("Every test in this section");
  if (plan.formula_practice) parts.push("Formula Practice + booklet PDF");
  return parts.join(" · ");
}

// Pick one plan in any section; 2+ sections = combo 5% off. Pay by UPI QR, then send the screenshot on WhatsApp and the
// teacher activates the same plans on the account (Admin > Students). The app shows this same list.
export function PlanPicker({ plans, email }: { plans: SectionPlan[]; email: string | null }) {
  const grouped = plansBySection(plans);
  const [picked, setPicked] = useState<Partial<Record<PlanSection, string>>>({});
  const [paying, setPaying] = useState(false);
  const chosen = PLAN_SECTIONS.flatMap((section) => plans.filter((plan) => plan.id === picked[section]));
  const totals = purchaseTotals(chosen);
  const toggle = (plan: SectionPlan) => setPicked((now) => ({ ...now, [plan.section]: now[plan.section] === plan.id ? undefined : plan.id }));

  const message = `Hi Samradhi Classes, I have paid ${rupees(totals.net)} for: ${chosen.map((p) => `${SECTION_LABELS[p.section]} – ${p.title} (${rupees(p.price)})`).join(", ")}${totals.discount ? ` [combo ${COMBO_DISCOUNT_PERCENT}% off: −${rupees(totals.discount)}]` : ""}. My sctyping.com account: ${email ?? "(write your email)"}. Payment screenshot attached — please activate.`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="grid gap-5 md:grid-cols-3">
        {PLAN_SECTIONS.map((section) => (
          <section key={section} aria-labelledby={`plans-${section}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <header className={`bg-gradient-to-r ${THEME[section].head} p-4 text-white`}>
              <h2 id={`plans-${section}`} className="text-lg font-black"><span aria-hidden>{THEME[section].icon}</span> {SECTION_LABELS[section]}</h2>
              <p className="text-xs text-white/85">{THEME[section].note}</p>
            </header>
            <div className="space-y-2 p-3">
              {grouped[section].length === 0 && <p className="p-3 text-sm text-slate-500">Plans coming soon.</p>}
              {grouped[section].map((plan) => {
                const on = picked[section] === plan.id;
                return (
                  <button key={plan.id} type="button" onClick={() => toggle(plan)} aria-pressed={on}
                    className={`relative w-full rounded-xl border p-3 text-left transition ${on ? `border-transparent bg-slate-50 ring-2 ${THEME[section].ring}` : "border-slate-200 hover:border-slate-300"}`}>
                    {plan.is_recommended && <span className="absolute -top-2 right-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black uppercase text-amber-950">⭐ Most popular</span>}
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-slate-900"><span aria-hidden className="mr-1.5">{on ? "◉" : "○"}</span>{plan.title}</span>
                      <span className={`text-lg font-black ${THEME[section].text}`}>{rupees(plan.price)}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">{daysLabel(plan.days)} · {planNote(plan)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
        <h2 className="text-lg font-black text-slate-950">Your order</h2>
        {chosen.length === 0 ? <p className="mt-2 text-sm text-slate-500">Pick a plan in one or more sections. Two or more sections together get <b>{COMBO_DISCOUNT_PERCENT}% off</b>.</p> : (
          <>
            <ul className="mt-3 space-y-1.5 text-sm">
              {chosen.map((plan) => <li key={plan.id} className="flex justify-between gap-2"><span>{SECTION_LABELS[plan.section]} · {plan.title}</span><b>{rupees(plan.price)}</b></li>)}
            </ul>
            <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
              <p className="flex justify-between"><span>Total</span><span>{rupees(totals.total)}</span></p>
              {totals.discount > 0
                ? <p className="flex justify-between rounded-lg bg-emerald-50 px-2 py-1 font-black text-emerald-700"><span>🎉 Combo discount {COMBO_DISCOUNT_PERCENT}%</span><span>−{rupees(totals.discount)}</span></p>
                : chosen.length === 1 && <p className="text-xs text-emerald-700">Add a plan from another section to get {COMBO_DISCOUNT_PERCENT}% off.</p>}
              <p className="flex justify-between pt-1 text-xl font-black text-slate-950"><span>Net payable</span><span>{rupees(totals.net)}</span></p>
            </div>
            <button type="button" onClick={() => setPaying(true)} className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-black text-white shadow hover:bg-blue-800">Pay {rupees(totals.net)} →</button>
            {!email && <p className="mt-2 text-xs text-slate-500">Have an account? <a href="/login"className="font-bold text-blue-700 underline">Sign in</a> so your email goes in the message. New? <a href="/signup" className="font-bold text-blue-700 underline">Create an account</a> first — the plan is added to it.</p>}
          </>
        )}
      </aside>

      {paying && (
        <div role="dialog" aria-modal="true" aria-label="Scan and pay" className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/70 p-3 sm:p-6">
          <div className="mx-auto mt-6 max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-950">Scan &amp; pay {rupees(totals.net)}</h2>
              <button type="button" aria-label="Close" onClick={() => setPaying(false)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-lg font-black text-slate-700">×</button>
            </div>
            <p className="text-xs text-slate-600">{chosen.map((p) => `${SECTION_LABELS[p.section]}: ${p.title}`).join(" · ")}</p>
            <div className="mt-3 flex justify-center"><Image src="/payment-qr.jpg" alt="UPI payment QR code for Samradhi Classes" width={220} height={220} className="rounded-xl border border-slate-200" /></div>
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-slate-600">
              <li>Open any UPI app (PhonePe, Google Pay, Paytm…) and scan the QR.</li>
              <li>Pay exactly <b>{rupees(totals.net)}</b>.</li>
              <li>Take a screenshot of the successful payment.</li>
              <li>Tap the button below and attach the screenshot in WhatsApp.</li>
            </ol>
            <a href={`https://wa.me/${SUPPORT_PHONE}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="mt-4 block rounded-xl bg-[#25D366] px-4 py-2.5 text-center text-sm font-black text-white shadow-sm">Send receipt on WhatsApp</a>
            <p className="mt-2 text-center text-xs text-slate-400">We check the payment and open your plan on your account — website and SCTyping app.</p>
          </div>
        </div>
      )}
    </div>
  );
}

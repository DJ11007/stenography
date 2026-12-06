import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BackButton } from "../../_components/back-button";
import { PLAN_SECTIONS, SECTION_LABELS, plansBySection, type SectionPlan } from "@/lib/section-plans";
import { PlanEditor } from "./plan-editor";

export const metadata = { title: "Plans | Admin" };

// Section plans (migration 202612061200): the amounts students see on /courses and in the SCTyping app.
export default async function AdminPlansPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("section_plans").select("*");
  const grouped = plansBySection((data ?? []) as SectionPlan[]);
  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-5xl">
        <BackButton href="/admin" label="Admin panel" />
        <h1 className="mt-4 text-2xl font-black">Plans &amp; amounts</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">What students can buy, per section. The same list shows on the website (Courses page) and in the SCTyping app. 2 or more sections bought together get 5% off. Changing an amount does not change plans already activated.</p>
        {PLAN_SECTIONS.map((section) => (
          <section key={section} className="mt-6 rounded-2xl bg-white p-5 shadow">
            <h2 className="text-lg font-black">{SECTION_LABELS[section]}</h2>
            <div className="mt-3 space-y-3">
              {grouped[section].map((plan) => <PlanEditor key={plan.id} plan={plan} section={section} />)}
              <details className="rounded-xl border border-dashed border-slate-300 p-3"><summary className="cursor-pointer text-sm font-bold text-blue-700">+ Add a {SECTION_LABELS[section]} plan</summary><PlanEditor section={section} /></details>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}

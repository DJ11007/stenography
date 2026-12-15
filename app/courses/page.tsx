import { sessionUser } from "@/lib/auth";
import type { Metadata } from "next";
import { SiteHeader } from "../_components/site-header";
import { SiteFooter } from "../_components/site-footer";
import { createClient } from "@/lib/supabase/server";
import type { SectionPlan } from "@/lib/section-plans";
import { PlanPicker } from "./plan-picker";
import { BackButton } from "../_components/back-button";

export const metadata: Metadata = {
  title: "Typing, Stenography & Efficiency Plans – Fees",
  description: "Pick a Typing, Stenography or MS Word/Excel Efficiency plan by days for SSC, Railway, High Court and state exams (Hindi & English). Two or more sections together get 5% off. Pay by UPI.",
  alternates: { canonical: "/courses" },
};

// Plans and amounts come from Admin > Plans (migration 202612061200); the SCTyping app shows the same list.
export default async function CoursesPage() {
  const supabase = await createClient();
  const [{ data: plans }, { data: { user } }] = await Promise.all([
    supabase.from("section_plans").select("*").eq("is_published", true),
    sessionUser(supabase).then((user) => ({ data: { user } })),
  ]);

  return (
    <main className="min-h-screen bg-slate-50">
      <SiteHeader />
      <section className="bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 px-4 py-12 text-white">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mb-4 text-left"><BackButton dark label="Back" fallbackHref="/" /></div>
          <p className="text-xs font-black uppercase tracking-[.25em] text-indigo-300">Samradhi Classes</p>
          <h1 className="mt-3 text-3xl font-black sm:text-4xl">Choose your plan</h1>
          <p className="mx-auto mt-3 max-w-2xl text-slate-300">Pick a plan in Typing, Stenography or Efficiency — one, two or all three. <b className="text-amber-300">Two or more sections together: 5% off.</b> The same plan opens on the website and in the SCTyping app.</p>
          <p className="mt-2 text-sm text-slate-400">पक्का नहीं? सिर्फ़ <b className="text-white">₹5</b> में 24 घंटे पूरा section चलाकर देखें।</p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-10">
        <PlanPicker plans={(plans ?? []) as SectionPlan[]} email={user?.email ?? null} />
      </div>
      <SiteFooter />
    </main>
  );
}

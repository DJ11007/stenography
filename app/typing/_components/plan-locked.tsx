import Link from "next/link";
import { TypingBrandHeader } from "./typing-brand";

// Shown instead of a test that is not in the student's plan (section plans, migration 202612061200).
export function PlanLocked({ section, backHref, backLabel, detail }: { section: "Typing" | "Stenography" | "Efficiency"; backHref: string; backLabel: string; detail?: string }) {
  return (
    <main className="min-h-screen bg-slate-100">
      <TypingBrandHeader backHref={backHref} backLabel={backLabel} />
      <section className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center">
        <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-xl sm:p-12">
          <span className="text-5xl" aria-hidden>🔒</span>
          <h1 className="mt-5 text-3xl font-black text-slate-900">This test is in the {section} plan</h1>
          <p className="mx-auto mt-3 max-w-xl text-slate-600">{detail ?? `Your free ${section.toLowerCase()} tests are open. Buy a ${section} plan to open every test.`} Try it for 24 hours for just ₹5.</p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/courses" className="rounded-xl bg-blue-700 px-5 py-3 font-black text-white hover:bg-blue-800">See plans</Link>
            <Link href={backHref} className="rounded-xl border border-slate-300 px-5 py-3 font-black text-slate-700 hover:bg-slate-50">{backLabel}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

/** The lock page for a Word / Excel test that is not in the student's plan, else null. Live attempts are never locked. */
export async function efficiencyPlanLock(kind: "word" | "excel", testId: string, languageSlug: string, live = false) {
  if (live) return null;
  const { createClient } = await import("@/lib/supabase/server");
  const allowed = await allowedTestIds(await createClient(), kind, [testId]);
  if (allowed.has(testId)) return null;
  const name = kind === "word" ? "Word" : "Excel";
  return <PlanLocked section="Efficiency" backHref={`/typing/${kind}-efficiency/${languageSlug}`} backLabel={`${name} tests`} detail={`Without a plan the first ${name} test is free; the 10 / 20-test plans open the first 10 / 20 tests, the complete plan opens all.`} />;
}

/** Ids of the tests this student may open, from my_allowed_tests() (every id when the migration is not applied yet). */
export async function allowedTestIds(supabase: { rpc: (fn: string, args: object) => PromiseLike<{ data: unknown; error: unknown }> }, kind: "steno" | "word" | "excel", ids: string[]) {
  if (!ids.length) return new Set<string>();
  const { data, error } = await supabase.rpc("my_allowed_tests", { p_kind: kind, p_test_ids: ids });
  if (error || !Array.isArray(data)) return new Set(ids);
  return new Set((data as { test_id: string; allowed: boolean }[]).filter((row) => row.allowed).map((row) => row.test_id));
}

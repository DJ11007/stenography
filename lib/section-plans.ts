// Section plans (owner, 6 Dec 2026; migration 202612061200). Shared by the /courses plan picker, the admin student page
// and (copied) the desktop app, so every screen adds up a purchase the same way as admin_activate_section_plans().

export type PlanSection = "typing" | "stenography" | "efficiency";
export const PLAN_SECTIONS: PlanSection[] = ["typing", "stenography", "efficiency"];
export const SECTION_LABELS: Record<PlanSection, string> = { typing: "Typing", stenography: "Stenography", efficiency: "Efficiency" };

export type SectionPlan = {
  id: string;
  section: PlanSection;
  title: string;
  days: number;
  price: number;
  is_demo: boolean;
  word_tests: number | null;
  excel_tests: number | null;
  formula_practice: boolean;
  is_recommended: boolean;
  is_published: boolean;
  display_order: number;
};

export type SectionPlanStatus = {
  section: PlanSection;
  plan_rules: boolean;
  plan_title: string | null;
  access_until: string | null;
  active: boolean;
  word_tests: number | null;
  excel_tests: number | null;
  formula_practice: boolean;
  demo_used: boolean;
};

/** 2 or more sections in one purchase = 5% off (rounded to the rupee), the same rule as the database. */
export const COMBO_DISCOUNT_PERCENT = 5;
export function purchaseTotals(plans: Pick<SectionPlan, "price">[]) {
  const total = plans.reduce((sum, plan) => sum + plan.price, 0);
  const discount = plans.length >= 2 ? Math.round((total * COMBO_DISCOUNT_PERCENT) / 100) : 0;
  return { total, discount, net: total - discount };
}

export function plansBySection(plans: SectionPlan[]) {
  const sorted = [...plans].sort((a, b) => a.display_order - b.display_order || a.days - b.days);
  return Object.fromEntries(PLAN_SECTIONS.map((section) => [section, sorted.filter((plan) => plan.section === section)])) as Record<PlanSection, SectionPlan[]>;
}

/** "30 days", "3 months" -- the length shown under a plan. */
export function daysLabel(days: number) {
  if (days === 1) return "1 day";
  if (days % 30 === 0 && days >= 60) return `${days / 30} months`;
  return `${days} days`;
}

export function rupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function showDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

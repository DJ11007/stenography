"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type PlanActionState = { error?: string; success?: string };

const whole = (value: FormDataEntryValue | null) => {
  const text = String(value ?? "").trim();
  return text === "" ? null : Math.round(Number(text));
};

export async function saveSectionPlan(_: PlanActionState, formData: FormData): Promise<PlanActionState> {
  await requireAdmin();
  const days = whole(formData.get("days"));
  const price = whole(formData.get("price"));
  if (!days || days < 1) return { error: "Days must be 1 or more." };
  if (price == null || price < 0) return { error: "Enter the amount." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_save_section_plan", {
    p_id: String(formData.get("id") ?? "") || null,
    p_section: String(formData.get("section") ?? ""),
    p_title: String(formData.get("title") ?? ""),
    p_days: days,
    p_price: price,
    p_is_demo: formData.get("isDemo") === "on",
    p_word_tests: whole(formData.get("wordTests")),
    p_excel_tests: whole(formData.get("excelTests")),
    p_formula_practice: formData.get("formulaPractice") === "on",
    p_is_recommended: formData.get("isRecommended") === "on",
    p_is_published: formData.get("isPublished") === "on",
    p_display_order: whole(formData.get("displayOrder")) ?? 0,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/plans");
  revalidatePath("/courses");
  return { success: "Saved." };
}

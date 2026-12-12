import { sessionUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Who may open Formula Practice: a signed-in, approved student whose access is not locked and who has Efficiency
// access in their package (the same rule as the Word and Excel tests), or the admin (to see and teach from it).
export type FormulaPracticeAccess =
  | { state: "signin" }
  | { state: "locked"; message: string }
  | { state: "ok"; userId: string; isAdmin: boolean; name: string };

// Word Practice (the Word booklet) follows the same rule; only the messages name it.
export async function formulaPracticeAccess(product: "Formula Practice" | "Word Practice" | "Excel Formatting" = "Formula Practice"): Promise<FormulaPracticeAccess> {
  const supabase = await createClient();
  const user = await sessionUser(supabase);
  if (!user) return { state: "signin" };
  const { data: profile } = await supabase.from("profiles").select("role, full_name, is_active, approved").eq("id", user.id).maybeSingle();
  const name = profile?.full_name?.trim() || "Student";
  if (profile?.role === "admin") return { state: "ok", userId: user.id, isAdmin: true, name };
  if (profile?.role !== "student" || profile.is_active === false || profile.approved === false) {
    return { state: "locked", message: "Your account is not active yet. Contact your teacher." };
  }
  const { data: rows } = await supabase.rpc("student_access_status");
  const access = (rows ?? [])[0] as { status?: string; telegram_locked?: boolean; can_access_efficiency?: boolean } | undefined;
  if (!access) return { state: "locked", message: "Your access could not be checked. Contact your teacher." };
  if (access.status === "locked") {
    return { state: "locked", message: access.telegram_locked ? "Join our Telegram channel and tap \"I've Joined\" on your dashboard to unlock." : "Your access is locked. Contact your teacher to renew it." };
  }
  if (access.can_access_efficiency === false) return { state: "locked", message: `${product} comes with the Efficiency (Word / Excel) package. Contact your teacher to add it.` };
  // Section plans (migration 202612061200): a new student needs the complete Efficiency plan (or its ₹5 demo).
  const { data: plans } = await supabase.rpc("student_plan_status");
  const efficiency = ((plans ?? []) as { section: string; plan_rules: boolean; active: boolean; formula_practice: boolean }[]).find((row) => row.section === "efficiency");
  if (efficiency?.plan_rules && !(efficiency.active && efficiency.formula_practice)) {
    return { state: "locked", message: `${product} and the booklet PDF come with the complete Efficiency plan. See Plans (Courses page) — or try it for 1 day for ₹5.` };
  }
  return { state: "ok", userId: user.id, isAdmin: false, name };
}

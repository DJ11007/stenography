"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type StudentActionState = { error?: string; success?: string };

async function studentEmail(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("email").eq("id", studentId).maybeSingle();
  return data?.email ?? null;
}

export async function resendStudentConfirmation(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const email = await studentEmail(studentId);
  if (!email) return { error: "Student not found." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) return { error: error.message };
  return { success: `Confirmation email resent to ${email}.` };
}

export async function confirmStudentEmailManually(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const admin = createAdminClient();
  if (!admin) return { error: "Admin email tools are not configured on this server." };

  const { error } = await admin.auth.admin.updateUserById(studentId, { email_confirm: true });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  return { success: "Email confirmed manually. The student can sign in now." };
}

export async function sendStudentPasswordReset(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const email = await studentEmail(studentId);
  if (!email) return { error: "Student not found." };

  const origin = (await headers()).get("origin") || process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) return { error: "Could not determine the site URL." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin.replace(/\/$/, "")}/auth/callback?next=/update-password`,
  });
  if (error) return { error: error.message };
  return { success: `Password reset link sent to ${email}.` };
}

export async function setStudentApproved(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const approved = formData.get("approved") === "true";
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ approved }).eq("id", studentId);
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  return { success: approved ? "Account approved. The student can sign in now." : "Approval revoked. The student can no longer sign in." };
}

export async function setStudentActive(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const active = formData.get("active") === "true";
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ is_active: active }).eq("id", studentId);
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  return { success: active ? "Account reactivated." : "Account deactivated." };
}

function optionalNonNegativeInt(formData: FormData, name: string): number | null {
  const raw = String(formData.get(name) ?? "").trim();
  if (raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? Math.trunc(value) : null;
}

export async function setStudentAccessPackage(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const testLimit = optionalNonNegativeInt(formData, "testLimit");
  const validityDays = optionalNonNegativeInt(formData, "validityDays");
  const graceDays = optionalNonNegativeInt(formData, "graceDays") ?? 0;
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_student_access", { p_student_id: studentId, p_test_limit: testLimit, p_validity_days: validityDays, p_grace_days: graceDays, p_locked: false });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  revalidatePath("/admin/track");
  return { success: "Access package saved. Usage count resets from now." };
}

export async function setStudentAccessLocked(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const locked = formData.get("locked") === "true";
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_student_locked", { p_student_id: studentId, p_locked: locked });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  revalidatePath("/admin/track");
  return { success: locked ? "Test access locked." : "Test access unlocked." };
}

// Per-module access: Typing, Stenography and Efficiency (Word + Excel
// combined) can each be independently granted, so a package can match what
// a real exam actually needs -- e.g. Typing + Stenography only for an SSC
// Stenographer post, or all three for RHC. Independent of the existing
// test-limit/validity/lock package above; a student can be "active" there
// and still be missing a module. Checkboxes default to checked (see the
// migration's own default-true columns), so an admin only unchecks what a
// student's purchase explicitly excludes.
export async function setStudentModuleAccess(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const typing = formData.get("typing") === "true";
  const stenography = formData.get("stenography") === "true";
  const efficiency = formData.get("efficiency") === "true";
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_student_module_access", { p_student_id: studentId, p_typing: typing, p_stenography: stenography, p_efficiency: efficiency });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  revalidatePath("/admin/track");
  return { success: "Module access saved." };
}

// Students who haven't self-reported joining Telegram by the platform-wide
// deadline (public.telegram_requirement) are automatically locked -- see
// derive_student_access_status(). This is the manual override: exempting a
// specific student lets them through regardless of the deadline, independent
// of the access-package lock/limit above.
export async function setStudentTelegramExempt(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const exempt = formData.get("exempt") === "true";
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_student_telegram_exempt", { p_student_id: studentId, p_exempt: exempt });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  revalidatePath("/admin/track");
  return { success: exempt ? "Student exempted from the Telegram join requirement." : "Telegram join requirement re-enabled for this student." };
}

// "Clear seat" -- a defined, non-destructive reset of the access package
// back to its blank/default state (unlimited tests, no expiry, no grace,
// but locked so the seat isn't silently usable again until an admin
// re-configures it). Deliberately does NOT touch the account itself
// (profiles row, auth user, results history) -- that stays exactly this
// codebase's established pattern of keeping destructive account actions
// separate and explicitly confirmed elsewhere, not folded into this.
export async function clearStudentAccessPackage(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_student_access", { p_student_id: studentId, p_test_limit: null, p_validity_days: null, p_grace_days: 0, p_locked: true });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  revalidatePath("/admin/track");
  return { success: "Access package cleared and locked. The account itself was not touched -- re-configure a new package to reactivate this seat." };
}

export async function setStudentClassInfo(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const classInfo = String(formData.get("classInfo") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_student_class_info", { p_student_id: studentId, p_class_info: classInfo });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  return { success: "Class info saved." };
}

// B14: "App access until <date>" -- the SCTyping desktop app unlocks on this student's account (1 PC) until the end
// of that day, India time. Blank = no app access. See migration 202612051000 and app/offline-app/account/route.ts.
export async function setStudentAppAccess(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const raw = String(formData.get("appAccessUntil") ?? "").trim();
  if (raw && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return { error: "Pick a date, or leave it blank for no app access." };
  const until = raw ? new Date(`${raw}T23:59:59+05:30`) : null;
  if (until && Number.isNaN(until.getTime())) return { error: "Pick a valid date." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_app_access", { p_student_id: studentId, p_until: until?.toISOString() ?? null });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  return { success: until ? `App unlocked until ${until.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}. The student signs in inside the app.` : "App access removed." };
}

// Section plans the student paid for (one per section). Migration 202612061200.
export async function activateStudentPlans(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const planIds = formData.getAll("planId").map(String).filter(Boolean);
  if (!planIds.length) return { error: "Pick at least one plan." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_activate_section_plans", { p_student_id: studentId, p_plan_ids: planIds, p_note: String(formData.get("note") ?? "") });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  const result = data as { net: number; items: { section: string; title: string; new_end: string }[] };
  const show = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  return { success: `Activated (net ₹${result.net}): ${result.items.map((i) => `${i.section} ${i.title} until ${show(i.new_end)}`).join("; ")}.` };
}

export async function endStudentSectionPlan(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_end_section_plan", { p_student_id: studentId, p_section: String(formData.get("section") ?? "") });
  if (error) return { error: error.message };
  revalidatePath(`/admin/students/${studentId}`);
  return { success: "Plan ended." };
}

export async function resetStudentAppDevice(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_reset_app_device", { p_student_id: studentId });
  if (error) return { error: error.message };
  revalidatePath(`/admin/students/${studentId}`);
  return { success: "PC freed. The next PC the student signs in on becomes their app PC." };
}

// The platform-wide default is 50 free "Take Tests" (practice-mode)
// attempts before the Buy Now paywall -- this lets an admin raise, lower,
// or clear (blank = unlimited) that allowance for one student.
export async function setStudentFreePracticeLimit(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const raw = String(formData.get("freePracticeLimit") ?? "").trim();
  const limit = raw === "" ? null : Number(raw);
  if (limit !== null && (!Number.isFinite(limit) || limit < 0)) return { error: "Enter a non-negative number, or leave it blank for unlimited." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_practice_free_limit", { p_student_id: studentId, p_limit: limit });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  return { success: "Free practice test limit saved." };
}

// Same pattern, separate allowance: the platform-wide default is 20 free
// Typing Exam Simulator (mode='exam') attempts before the Buy Now paywall.
// Applies identically to English and Hindi exam attempts.
export async function setStudentFreeExamLimit(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const raw = String(formData.get("freeExamLimit") ?? "").trim();
  const limit = raw === "" ? null : Number(raw);
  if (limit !== null && (!Number.isFinite(limit) || limit < 0)) return { error: "Enter a non-negative number, or leave it blank for unlimited." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_exam_free_limit", { p_student_id: studentId, p_limit: limit });
  if (error) return { error: error.message };
  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${studentId}`);
  return { success: "Free exam test limit saved." };
}

// Sets a student's password directly, bypassing the "email a reset link"
// flow -- for the rare case a student is genuinely locked out of their
// email too, not routine use. The password is never stored or logged
// beyond the single call this makes.
//
// Primary path is the admin_set_student_password RPC, which runs on this
// admin's own AAL2 session and needs no SUPABASE_SERVICE_ROLE_KEY (that
// key throws "Invalid API key" once a project switches to the new
// sb_publishable_/sb_secret_ key format). The service-role admin API is
// kept as a fallback for deployments that have a valid key set.
export async function setStudentPassword(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "Enter a new password." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const done = () => {
    revalidatePath("/admin/students");
    revalidatePath(`/admin/students/${studentId}`);
    return { success: "Password updated -- copy it below and share it with the student through a secure channel." };
  };

  const supabase = await createClient();
  const { error: rpcError } = await supabase.rpc("admin_set_student_password", { p_student_id: studentId, p_password: password });
  if (!rpcError) return done();

  const admin = createAdminClient();
  if (admin) {
    const { error } = await admin.auth.admin.updateUserById(studentId, { password });
    if (!error) return done();
    return { error: `Could not set the password: ${error.message}` };
  }
  return { error: `Could not set the password: ${rpcError.message}` };
}

// "Steno student" tick (owner, 6 Dec 2026): the steno parts of My Improvement Plan are shown to steno students only --
// a Stenography plan, this tick, or 3+ steno tests (migration 202612061800).
export async function setStenoStudent(_: StudentActionState, formData: FormData): Promise<StudentActionState> {
  await requireAdmin();
  const studentId = String(formData.get("studentId") ?? "");
  const steno = formData.get("steno") === "true";
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_steno_student", { p_student_id: studentId, p_steno: steno });
  if (error) return { error: error.message.includes("admin_set_steno_student") ? "Apply migration 202612061800 first." : error.message };
  revalidatePath(`/admin/students/${studentId}`);
  revalidatePath(`/admin/students/${studentId}/plan`);
  return { success: steno ? "Ticked as a steno student." : "Steno student tick removed." };
}

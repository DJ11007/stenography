import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { StudentActionButtons } from "../student-action-buttons";
import { StudentAccessControls } from "../student-access-controls";
import { AppAccessControls } from "../app-access-controls";
import { StenoStudentToggle } from "../steno-student-toggle";
import { isStenoStudent } from "@/lib/student-progress";
import { SectionPlanActivation, type PlanPurchaseRow } from "../section-plan-activation";
import type { SectionPlan, SectionPlanStatus } from "@/lib/section-plans";
import { AccessStatusBadge, validityLabel, type StudentAccessStatus } from "../access-status-badge";
import { BackButton } from "../../../_components/back-button";
import { StudentPhotoUpload } from "@/components/student-photo-upload";
import { studentPhotoUrl } from "@/lib/student-photo";
import { allPracticeQuestionIds, practiceSets } from "@/lib/formula-practice-sets";
import { formatIST } from "@/lib/format-datetime";
import { WORD_PRACTICE_TABS, WORD_PRACTICE_TASKS, tasksOfTab } from "@/lib/word-practice-tasks";
import { EXCEL_FORMATTING_TABS, EXCEL_FORMATTING_TASKS, formattingTasksOfTab } from "@/lib/excel-formatting-tasks";

export const metadata: Metadata = { title: "Student Profile | Admin" };

export default async function AdminStudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: student, error: studentError } = await supabase.from("profiles").select("id,email,full_name,phone,role,is_active,approved,created_at,class_info,free_practice_test_limit,free_exam_test_limit").eq("id", id).maybeSingle();
  if (studentError) throw new Error(`Could not load student: ${studentError.message}`);
  if (!student) notFound();

  const admin = createAdminClient();
  let emailConfirmed = true, lastSignInAt: string | null = null, bannedUntil: string | null = null;
  if (admin) {
    const { data } = await admin.auth.admin.getUserById(id);
    emailConfirmed = Boolean(data.user?.email_confirmed_at);
    lastSignInAt = data.user?.last_sign_in_at ?? null;
    bannedUntil = data.user?.banned_until ?? null;
  }

  const { data: accessRows } = await supabase.rpc("student_access_status", { p_student_id: id });
  const access = ((accessRows ?? [])[0] ?? null) as StudentAccessStatus | null;
  // Missing table (migration 202612051000 not applied yet) just shows "no app access".
  const { data: appAccount } = await supabase.from("app_accounts").select("access_until,bound_at,last_seen_at").eq("user_id", id).maybeSingle();
  // Same: before migration 202612061000 the Formula Practice box shows no progress.
  const { data: formulaRows } = await supabase.from("formula_practice_progress").select("question_id,tries,solved_at").eq("student_id", id);
  // Same: before migration 202612071200 the Word Practice box shows no progress.
  const { data: wordRows } = await supabase.from("word_practice_progress").select("task_id,tries,solved_at").eq("student_id", id);
  // Same: before migration 202612121200 the Excel Formatting box shows no progress.
  const { data: formattingRows } = await supabase.from("excel_formatting_progress").select("task_id,tries,solved_at").eq("student_id", id);
  // Steno student tick (migration 202612061800; before it the box says "not known yet").
  const [{ data: stenoRow, error: stenoError }, stenoStudent] = await Promise.all([
    supabase.from("profiles").select("is_steno_student").eq("id", id).maybeSingle(),
    isStenoStudent(id),
  ]);
  const stenoTicked = stenoError ? null : Boolean(stenoRow?.is_steno_student);
  // Section plans (migration 202612061200; before it the box shows no plans).
  const [{ data: sectionPlans }, { data: planStatus }, { data: purchases }] = await Promise.all([
    supabase.from("section_plans").select("*"),
    supabase.rpc("student_plan_status", { p_student_id: id }),
    supabase.from("plan_purchases").select("id,items,total,discount,net,created_at").eq("student_id", id).order("created_at", { ascending: false }).limit(10),
  ]);

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3"><BackButton href="/admin/students" label="Students" /><div className="flex flex-wrap gap-2"><Link href={`/admin/students/${student.id}/plan`} className="rounded-lg bg-purple-700 px-4 py-2 text-sm font-black text-white hover:bg-purple-800">Improvement plan →</Link><Link href={`/admin/track/${student.id}`} className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-black text-white hover:bg-blue-800">View all test results →</Link></div></div>

        <section className="mt-4 rounded-2xl bg-white p-6 shadow">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black">{student.full_name || "(no name)"}</h1>
              <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
                <Field label="Email" value={student.email} />
                <Field label="Phone" value={student.phone || "Not provided"} />
                <Field label="Joined" value={date(student.created_at)} />
                <Field label="Last sign-in" value={lastSignInAt ? date(lastSignInAt) : "Never"} />
                <Field label="Account status" value={student.is_active ? "Active" : "Deactivated"} />
                <Field label="Admin approval" value={student.approved ? "Approved" : "Pending approval"} />
                <Field label="Email confirmation" value={emailConfirmed ? "Confirmed" : "Not confirmed"} />
                <Field label="Class info" value={student.class_info || "Not set"} />
                {bannedUntil && <Field label="Banned until" value={date(bannedUntil)} />}
                <div><dt className="text-xs font-bold uppercase tracking-wide text-slate-500">Test access</dt><dd className="mt-1 flex items-center gap-2"><AccessStatusBadge access={access} />{access?.test_limit != null && <span className="text-slate-600">{access.tests_remaining}/{access.test_limit} left</span>}</dd></div>
                <Field label="Validity" value={validityLabel(access)} />
              </dl>
              <p className="mt-4 max-w-md text-xs text-slate-500">Passwords are never stored or shown in plain text by this or any secure system — use &quot;Send password reset link&quot; below if this student is locked out.</p>
            </div>
            <StudentActionButtons studentId={student.id} emailConfirmed={emailConfirmed} isActive={student.is_active} approved={student.approved} />
          </div>
          <StenoStudentToggle studentId={student.id} ticked={stenoTicked} stenoStudent={stenoStudent} />
          <div className="mt-5 rounded-xl border border-slate-200 p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">Photo (shown on the live exam screen)</p>
            <StudentPhotoUpload studentId={student.id} photoUrl={await studentPhotoUrl(supabase, student.id)} initials={(student.full_name || "S").split(/\s+/u).slice(0, 2).map((part: string) => part[0]?.toUpperCase()).join("") || "S"} />
          </div>
          <div className="mt-5">
            <SectionPlanActivation studentId={student.id} plans={(sectionPlans ?? []) as SectionPlan[]} status={(planStatus ?? []) as SectionPlanStatus[]} history={(purchases ?? []) as PlanPurchaseRow[]} />
          </div>
          <div className="mt-5">
            <AppAccessControls studentId={student.id} accessUntil={appAccount?.access_until ?? null} boundAt={appAccount?.bound_at ?? null} lastSeenAt={appAccount?.last_seen_at ?? null} />
          </div>
          <div className="mt-5">
            <TaskPracticeProgress title="Word Practice (Word 2013)" tone="blue" total={WORD_PRACTICE_TASKS.length} tabs={WORD_PRACTICE_TABS} tasksOf={tasksOfTab} rows={(wordRows ?? []) as { task_id: string; tries: number; solved_at: string }[]} />
          </div>
          <div className="mt-5">
            <TaskPracticeProgress title="Excel Formatting (Excel 2013)" tone="emerald" total={EXCEL_FORMATTING_TASKS.length} tabs={EXCEL_FORMATTING_TABS} tasksOf={formattingTasksOfTab} rows={(formattingRows ?? []) as { task_id: string; tries: number; solved_at: string }[]} />
          </div>
          <div className="mt-5">
            <FormulaPracticeProgress rows={(formulaRows ?? []) as { question_id: string; tries: number; solved_at: string }[]} />
          </div>
          <div className="mt-5">
            <StudentAccessControls studentId={student.id} testLimit={access?.test_limit ?? null} validityDays={access?.validity_expires_at ? Math.max(0, Math.ceil((new Date(access.validity_expires_at).getTime() - Date.now()) / 86400000)) : null} graceDays={access?.grace_days ?? 0} accessLocked={access?.access_locked ?? false} classInfo={student.class_info} freePracticeLimit={student.free_practice_test_limit} freeExamLimit={student.free_exam_test_limit} canAccessTyping={access?.can_access_typing ?? true} canAccessStenography={access?.can_access_stenography ?? true} canAccessEfficiency={access?.can_access_efficiency ?? true} telegramJoined={access?.telegram_joined ?? false} telegramLockExempt={access?.telegram_lock_exempt ?? false} />
          </div>
        </section>
      </div>
    </main>
  );
}

/** Word Practice / Excel Formatting progress by ribbon tab (booklet tasks), and the tasks that needed many tries. */
function TaskPracticeProgress({ title, tone, total, tabs, tasksOf, rows }: { title: string; tone: "blue" | "emerald"; total: number; tabs: { id: string; title: string }[]; tasksOf: (tab: string) => { id: string; number: number }[]; rows: { task_id: string; tries: number; solved_at: string }[] }) {
  const byId = new Map(rows.map((row) => [row.task_id, row]));
  const last = rows.reduce<string | null>((latest, row) => (!latest || row.solved_at > latest ? row.solved_at : latest), null);
  return (
    <div className={`rounded-xl border p-4 ${tone === "blue" ? "border-blue-200" : "border-emerald-200"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className={`text-xs font-bold uppercase tracking-wide ${tone === "blue" ? "text-blue-700" : "text-emerald-700"}`}>{title}</p>
        <p className="text-sm font-black text-slate-800">{rows.length} / {total} solved{last ? ` · last ${formatIST(last)}` : ""}</p>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {tabs.map((tab) => {
          const list = tasksOf(tab.id);
          const done = list.filter((task) => byId.has(task.id));
          const hard = done.filter((task) => (byId.get(task.id)?.tries ?? 1) >= 3);
          return (
            <div key={tab.id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2"><span className="font-bold text-slate-700">{tab.title}</span><span className={`shrink-0 font-black ${done.length === list.length ? "text-emerald-700" : "text-slate-600"}`}>{done.length}/{list.length}</span></div>
              {hard.length > 0 && <p className="mt-0.5 text-xs font-semibold text-amber-700">Needed 3+ tries: {hard.map((task) => `Task ${task.number}`).join(", ")}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Formula Practice progress by set (booklet sections and exam-style sheets): where the student is, and where they needed many tries. */
function FormulaPracticeProgress({ rows }: { rows: { question_id: string; tries: number; solved_at: string }[] }) {
  const byId = new Map(rows.map((row) => [row.question_id, row]));
  const last = rows.reduce<string | null>((latest, row) => (!latest || row.solved_at > latest ? row.solved_at : latest), null);
  return (
    <div className="rounded-xl border border-violet-200 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-violet-700">Formula Practice (Excel)</p>
        <p className="text-sm font-black text-slate-800">{rows.length} / {allPracticeQuestionIds().length} solved{last ? ` · last ${formatIST(last)}` : ""}</p>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {practiceSets().map((section) => {
          const list = section.questionIds;
          const done = list.filter((id) => byId.has(id));
          const hard = done.filter((id) => (byId.get(id)?.tries ?? 1) >= 3);
          return (
            <div key={section.id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2"><span className="font-bold text-slate-700">{section.id}. {section.title}</span><span className={`shrink-0 font-black ${done.length === list.length ? "text-emerald-700" : "text-slate-600"}`}>{done.length}/{list.length}</span></div>
              {hard.length > 0 && <p className="mt-0.5 text-xs font-semibold text-amber-700">Needed 3+ tries: {hard.join(", ")}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</dt><dd className="font-bold text-slate-900">{value}</dd></div>;
}
function date(value: string | null) {
  return value ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value)) : "Unavailable";
}

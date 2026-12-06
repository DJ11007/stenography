import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { requireStudent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AccessStatusBadge, validityLabel, type StudentAccessStatus } from "@/app/admin/students/access-status-badge";
import { studentAttemptHistory } from "@/lib/student-attempt-history";
import { formatIST } from "@/lib/format-datetime";
import { TelegramJoinBanner } from "./_components/telegram-join-banner";
import { SECTION_LABELS, showDate, type SectionPlanStatus } from "@/lib/section-plans";

export default async function StudentPage() {
  const { user, profile } = await requireStudent();
  const firstName = profile.full_name?.trim().split(/\s+/u)[0] || "Student";
  const supabase = await createClient();
  const { data: accessRows } = await supabase.rpc("student_access_status");
  const access = ((accessRows ?? [])[0] ?? null) as StudentAccessStatus | null;
  // Section plans (migration 202612061200): each section's plan and end date.
  const { data: planRows } = await supabase.rpc("student_plan_status");
  const plans = (planRows ?? []) as SectionPlanStatus[];
  // Recent activity used to be placeholder text only; it now lists the latest attempts of every kind of test.
  const recent = await studentAttemptHistory(supabase, user.id, 6);
  return <main className="min-h-screen bg-[#f2f5fa]"><header className="relative overflow-hidden bg-slate-950 text-white"><div className="absolute -left-16 top-0 h-64 w-64 rounded-full bg-blue-600/25 blur-3xl"/><div className="absolute right-0 bottom-0 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl"/><div className="relative mx-auto max-w-6xl px-5 py-8"><div className="flex items-center justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Samradhi Classes</p><h1 className="mt-2 text-3xl font-black">Welcome, {firstName}</h1><p className="mt-1 text-sm text-slate-300">{user.email}</p></div><form action={signOut}><button className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-black backdrop-blur transition hover:bg-white hover:text-slate-900">Sign out</button></form></div></div></header><section className="mx-auto max-w-6xl px-5 py-8"><TelegramJoinBanner initiallyJoined={access?.telegram_joined ?? false} studentName={firstName} /><div className="grid gap-5 lg:grid-cols-[1.35fr_.65fr]"><Link href="/typing" className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-violet-700 p-7 text-white shadow-xl transition duration-300 hover:-translate-y-1 hover:shadow-2xl"><div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10"/><div className="relative"><span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-2xl font-black backdrop-blur">⌨</span><p className="mt-6 text-xs font-black uppercase tracking-[0.2em] text-blue-200">Your learning workspace</p><h2 className="mt-2 text-3xl font-black">Typing Hub</h2><p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">Learn English and Hindi typing, practise custom lessons, take tests, and track your accuracy and speed.</p><span className="mt-6 inline-flex items-center rounded-xl bg-white px-5 py-3 text-sm font-black text-blue-700 transition group-hover:translate-x-1">Open Typing Hub →</span></div></Link><aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-600">Membership</p><div className="mt-2 flex items-center gap-2"><h2 className="text-xl font-black text-slate-950">{access?.status === "locked" ? (access.telegram_locked ? "Telegram join required" : "Test access locked") : access?.status === "grace" ? "Grace period" : "Account active"}</h2><AccessStatusBadge access={access} /></div>{access?.status === "locked" && access.telegram_locked && <p className="mt-2 rounded-xl bg-sky-50 p-3 text-xs font-bold text-sky-900">You haven&apos;t joined our Telegram channel yet, so your test access is paused. Scroll up and tap &quot;I&apos;ve Joined&quot; after joining — it unlocks instantly, no need to wait for your teacher.</p>}<MyPlans plans={plans} /><div className="mt-5 space-y-3"><Status label="Tests today" value={access ? String(access.tests_today) : "—"}/><Status label="Tests remaining" value={access?.tests_remaining != null ? String(access.tests_remaining) : "Unlimited"}/><Status label="Validity" value={validityLabel(access)}/><Status label="Role" value="Student"/></div><Link href="/account/security" className="mt-6 block rounded-xl bg-slate-100 px-4 py-3 text-center text-sm font-black text-slate-700 hover:bg-slate-200">Account security</Link></aside></div><section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-black text-slate-950">Recent activity</h2>{recent.length ? <><ul className="mt-4 divide-y divide-slate-100">{recent.map(item => <li key={`${item.kind}-${item.id}`}><Link href={item.href} className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50"><span className="min-w-0"><span className="block truncate font-bold text-slate-900">{item.title}</span><span className="text-xs text-slate-500">{item.detail} · {formatIST(item.at)}</span></span><span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 text-sm font-black text-blue-800">{item.score}</span></Link></li>)}</ul><Link href="/student/results" className="mt-3 inline-block text-sm font-black text-blue-700 hover:underline">View all my results →</Link></> : <p className="mt-2 text-sm text-slate-500">Your completed tests and learning milestones will appear here as you practise.</p>}</section></section></main>;
}

// Section plans: what is running, and a renew note from 5 days before a plan ends (and after it ended).
function MyPlans({ plans }: { plans: SectionPlanStatus[] }) {
  const withPlan = plans.filter((plan) => plan.access_until);
  if (!withPlan.length) return plans[0]?.plan_rules ? <p className="mt-3 rounded-xl bg-blue-50 p-3 text-xs font-bold text-blue-900">You are on the free tests. <Link href="/courses" className="underline">See plans</Link> — Typing, Stenography, Efficiency (₹5 for a 1-day demo).</p> : null;
  const now = new Date().getTime();
  return (
    <div className="mt-3 space-y-1.5">
      {withPlan.map((plan) => {
        const daysLeft = Math.ceil((new Date(plan.access_until!).getTime() - now) / 86_400_000);
        const soon = daysLeft <= 5;
        return <p key={plan.section} className={`rounded-xl p-2.5 text-xs font-bold ${plan.active ? (soon ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900") : "bg-slate-100 text-slate-600"}`}>
          {SECTION_LABELS[plan.section]}: {plan.plan_title} — {plan.active ? `until ${showDate(plan.access_until!)}` : `ended ${showDate(plan.access_until!)}`}
          {(soon || !plan.active) && <> · <Link href="/courses" className="underline">Renew</Link> or WhatsApp <a href="https://wa.me/917014371324" className="underline">70143 71324</a></>}
        </p>;
      })}
    </div>
  );
}

function Status({label,value}:{label:string;value:string}) { return <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-3"><span className="text-xs font-bold text-slate-500">{label}</span><strong className="text-xs text-slate-900">{value}</strong></div>; }

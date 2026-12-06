import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { formatIST } from "@/lib/format-datetime";
import { examLengthSeconds, patternById } from "@/lib/live-exam";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Live Exam", robots: { index: false, follow: false } };

type Row = { id: string; title: string; pattern: string; starts_at: string; available_until: string | null; live_exam_sections: { duration_seconds: number; gap_after_seconds: number }[] };

// The published live exams (Live Exam Center): today's and upcoming ones first, then the last few that
// ended. An exam with available_until set (the newer per-student-clock mode -- see
// supabase/migrations/202611141500_live_exam_per_student_window.sql) stays "open" for any student who
// hasn't yet completed it until that admin-set date, regardless of the pattern's own fixed length; a
// student who has already completed every section of an exam finds it under "My results" instead.
export default async function LiveExamListPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile) redirect("/login");
  const { data } = await supabase.from("live_exams").select("id,title,pattern,starts_at,available_until,live_exam_sections(duration_seconds,gap_after_seconds)").eq("status", "published").is("practice_student_id", null).order("starts_at");
  const { data: myAttempts } = await supabase.from("live_exam_section_attempts").select("exam_id").eq("student_id", user.id);
  const attemptCountByExam = new Map<string, number>();
  for (const row of myAttempts ?? []) attemptCountByExam.set(row.exam_id, (attemptCountByExam.get(row.exam_id) ?? 0) + 1);

  const exams = ((data ?? []) as Row[])
    .map((exam) => {
      const lengthMs = examLengthSeconds(exam.live_exam_sections.map((s) => ({ durationSeconds: s.duration_seconds, gapAfterSeconds: s.gap_after_seconds }))) * 1000;
      const sectionCount = exam.live_exam_sections.length;
      const completed = sectionCount > 0 && (attemptCountByExam.get(exam.id) ?? 0) >= sectionCount;
      return { ...exam, legacyEndsAt: new Date(new Date(exam.starts_at).getTime() + lengthMs).toISOString(), minutes: Math.round(lengthMs / 60000), completed };
    })
    ;
  // Exams this student finished: listed under "My results" (owner, 6 Dec 2026 -- a finished exam vanished from this
  // page, so there was no way back to its result and the Word / Excel answer copies).
  const finished = exams.filter((exam) => exam.completed).reverse().slice(0, 20);
  const nowIso = new Date().toISOString();
  const isOpen = (exam: (typeof exams)[number]) => (exam.available_until ? exam.available_until >= nowIso : exam.legacyEndsAt >= nowIso);
  const notDone = exams.filter((exam) => !exam.completed);
  const open = notDone.filter(isOpen), ended = notDone.filter((exam) => !isOpen(exam)).reverse().slice(0, 10);
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm font-bold text-slate-600 hover:text-slate-900">← Home</Link>
        <h1 className="mt-3 text-3xl font-black text-slate-950">Live Exam</h1>
        <p className="mt-1 text-slate-600">Full exams in the real exam pattern. Some run on one shared clock for every candidate; others stay open for a window and start your own personal clock the moment you open them -- check each exam below for which. Log in again with your login ID and password if asked.</p>
        <Link href="/live-exam/practice" className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border-2 border-[#0b2e59] bg-white p-5 shadow-sm hover:bg-blue-50">
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-black uppercase tracking-widest text-[#0b2e59]">Any time · unlimited tries</span>
            <span className="block text-lg font-black text-slate-900">Hybrid Practice: past Live Exams, full paper in one sitting</span>
            <span className="block text-sm text-slate-600">Hindi + English typing, Word, Excel · 100 marks · result at once, with your weakest part</span>
          </span>
          <span className="rounded-xl bg-[#0b2e59] px-5 py-3 font-black text-white">Open →</span>
        </Link>
        <ul className="mt-6 grid gap-3">
          {!open.length && <li className="rounded-2xl bg-white p-6 text-slate-600 shadow-sm">No live exam is scheduled right now.</li>}
          {open.map((exam) => (
            <li key={exam.id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black uppercase tracking-widest text-red-700">{patternById(exam.pattern)?.name ?? "Live exam"}</p>
                <p className="text-lg font-black text-slate-900">{exam.title}</p>
                <p className="text-sm text-slate-600">
                  {exam.available_until ? <>Open until {formatIST(exam.available_until)} · your own {exam.minutes}-minute attempt starts the moment you open it</> : <>Starts {formatIST(exam.starts_at)}</>}
                  {" "}· {exam.live_exam_sections.length} parts · {exam.minutes} minutes
                </p>
              </div>
              <Link href={`/live-exam/${exam.id}`} className="rounded-xl bg-red-700 px-5 py-3 font-black text-white hover:bg-red-800">Open exam →</Link>
            </li>
          ))}
        </ul>
        {finished.length > 0 && <section className="mt-8">
          <h2 className="text-lg font-black text-slate-800">My results <span className="text-sm font-bold text-slate-500">/ मेरे परिणाम</span></h2>
          <p className="text-sm text-slate-600">Exams you finished: your marks, your Word and Excel answer copies, and what went wrong with how to do it.</p>
          <ul className="mt-3 grid gap-2">{finished.map((exam) => <li key={exam.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-sm">
            <span className="min-w-0 flex-1 text-sm text-slate-700"><span className="font-black text-slate-900">{exam.title}</span> · {formatIST(exam.starts_at)}</span>
            <Link href={`/live-exam/${exam.id}`} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-black text-white hover:bg-emerald-800">View my result →</Link>
          </li>)}</ul>
        </section>}
        <RssbMockInfo />
        {ended.length > 0 && <>
          <h2 className="mt-10 text-lg font-black text-slate-800">Ended</h2>
          <ul className="mt-3 grid gap-2">{ended.map((exam) => <li key={exam.id} className="rounded-xl bg-white px-4 py-3 text-sm text-slate-700 shadow-sm"><Link href={`/live-exam/${exam.id}`} className="font-bold hover:underline">{exam.title}</Link> · {formatIST(exam.starts_at)}</li>)}</ul>
        </>}
      </div>
    </main>
  );
}

// The board's own practice site for RSMSSB LDC 2026 Part-2 (owner shared it on 5 Dec 2026): what it looks like, so students
// know what to expect on exam day, and how our Live Exam prepares them for it.
function RssbMockInfo() {
  const steps = [
    "Login: Application No. + Date of Birth (DD-MM-YYYY), then an OTP on the mobile number of your online form → Verify.",
    "Hindi speed test first: the screen is split in two -- the Master paragraph on top, you type in the box below. 3 minutes.",
    "Then click “Mock English Typing Test”: an English paragraph, again 3 minutes.",
    "When the time ends (Remaining Time 00:00) the result shows your mistakes underlined in red.",
    "The font is fixed and cannot be changed: Hindi in Devlys_010 (download it from the board's site first), English in Calibri.",
    "You can take the mock as many times as you like. It is only practice -- the real exam can be different.",
  ];
  return (
    <section className="mt-8 rounded-2xl border-2 border-emerald-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-black uppercase tracking-widest text-emerald-700">RSSB official practice · LDC / Junior Assistant 2026, Part-2</p>
      <h2 className="mt-1 text-lg font-black text-slate-900">The board's own Typing Mock Test <span className="text-sm font-bold text-slate-500">/ बोर्ड का मॉक टेस्ट</span></h2>
      <p className="mt-1 text-sm text-slate-600">Rajasthan Staff Selection Board has opened a practice site that works like the real typing test. Try it once so nothing on exam day is new:</p>
      <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">{steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-950">
        <p className="font-black">How to prepare here</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>Devlys_010 uses the same Remington keys as Kruti Dev 010 -- practise the Hindi tests in Kruti Dev here.</li>
          <li>Our RSMSSB LDC Live Exam has the same parts (Hindi typing, English typing, Word, Excel) on one timed run.</li>
          <li>Many half mistakes in English (“and” → “nad”)? Use <Link href="/typing/speed-booster" className="font-bold underline">Speed Booster → Fix My Mistakes</Link>.</li>
        </ul>
      </div>
      <a href="https://k43sn34s.rtq3.in/" target="_blank" rel="noopener noreferrer" className="mt-4 inline-block rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-black text-white hover:bg-emerald-800">Open the board's mock test ↗</a>
    </section>
  );
}

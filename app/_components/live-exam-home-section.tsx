import Link from "next/link";
import { liveExamRunningNow } from "@/lib/live-exam";
import { displayName } from "@/lib/display-name";
import type { LiveExamTopRanker, UpcomingLiveExam } from "@/lib/live-test-results-server";
import { LiveExamCountdown } from "./live-exam-countdown";

const CROWN = ["🥇", "🥈", "🥉"];
// The same gold / silver / bronze rows as the typing Top Rankers (live-test-top-rankers.tsx).
const TONE = ["from-amber-400 to-yellow-500 text-amber-950", "from-slate-300 to-slate-400 text-slate-900", "from-orange-400 to-amber-600 text-orange-950"];
// Upcoming exams shown on the home page; the rest are on /live-exam (owner, 15 Dec 2026: no scrolling box).
const SHOWN = 3;
// "N students took this exam" only from 20: a small number (while an exam is still running) looks weak (owner, 15 Dec 2026).
const MIN_TAKERS_SHOWN = 20;

const IST = "Asia/Kolkata";
const istDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: IST, day: "numeric", month: "short", year: "numeric" });
const istDay = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: IST, day: "numeric", month: "short" });
const istTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: IST, hour: "numeric", minute: "2-digit" });
const istDayNumber = (ms: number) => Math.floor((ms + 5.5 * 3_600_000) / 86_400_000);

// "Starts today, 5:00 pm" / "Starts tomorrow" / "Starts in 3 days", by IST calendar day.
function startsLabel(startsAt: string, now: number): string {
  const days = istDayNumber(Date.parse(startsAt)) - istDayNumber(now);
  if (days <= 0) return `Starts today, ${istTime(startsAt)}`;
  if (days === 1) return "Starts tomorrow";
  return `Starts in ${days} days`;
}

export type MyLiveExamRank = { test_title: string; rank: number; total: number; max_total: number; takers: number };

// The home page's Live Exam section: the running exam and the next ones (3 in all, the rest on /live-exam), and the
// latest live exam's top rankers with how many sat it and, for a signed-in student, their own rank.
// Nothing shows when there is neither an exam nor a result.
export function LiveExamHomeSection({ upcoming, rankers, takers, signedIn, myRank }: {
  upcoming: UpcomingLiveExam[];
  rankers: LiveExamTopRanker[];
  takers: number;
  signedIn: boolean;
  myRank: MyLiveExamRank | null;
}) {
  if (!upcoming.length && !rankers.length) return null;
  const exam = rankers[0];
  const now = Date.now();
  const shown = upcoming.slice(0, SHOWN);
  const more = upcoming.length - shown.length;
  const mine = myRank && exam && myRank.test_title === exam.exam_title ? myRank : null;
  return (
    <section aria-labelledby="live-exam-heading" className="border-b border-red-100 bg-gradient-to-b from-red-50 to-white px-4 py-12">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-red-700">Live Exam</p>
            <h2 id="live-exam-heading" className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">Full-pattern live exams, like the real exam</h2>
            <p className="mt-1 text-sm font-semibold text-slate-700">असली परीक्षा जैसा माहौल — Hindi, English typing, Word और Excel एक साथ</p>
            <p className="mt-0.5 hidden text-sm text-slate-500 sm:block">Hindi typing, English typing, Word and Excel in one timed exam with breaks — the RSMSSB LDC pattern.</p>
          </div>
          <Link href="/live-exam" className="rounded-xl border-2 border-red-700 px-4 py-2 text-sm font-black text-red-700 hover:bg-red-50">All live exams →</Link>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">Upcoming live exams{upcoming.length > 1 ? ` (${upcoming.length})` : ""}</h3>
            {shown.length ? (
              <>
                <ul className="mt-3 space-y-3">
                  {shown.map((item) => {
                    const live = liveExamRunningNow(item.starts_at, item.ends_at, now);
                    const sameDay = istDate(item.starts_at) === istDate(item.ends_at);
                    return (
                      <li key={item.id} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3.5 ${live ? "border-red-300 bg-red-50 shadow-sm shadow-red-100" : "border-slate-200 bg-slate-50"}`}>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-2 font-black text-slate-900">
                            {live && <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-widest text-white"><span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />Live now</span>}
                            <span className="min-w-0 break-words">{item.title}</span>
                          </p>
                          <p className="mt-0.5 text-sm text-slate-600" title={item.part_names}>
                            {sameDay
                              ? `${istDay(item.starts_at)}, ${istTime(item.starts_at)} – ${istTime(item.ends_at)}`
                              : `${istDay(item.starts_at)}, ${istTime(item.starts_at)} → ${istDay(item.ends_at)}, ${istTime(item.ends_at)}`}
                          </p>
                          <p className="mt-1">
                            {live
                              ? <LiveExamCountdown endsAt={item.ends_at} />
                              : <span className="inline-flex rounded-full bg-blue-100 px-2 py-0.5 text-xs font-black text-blue-800">{startsLabel(item.starts_at, now)}</span>}
                          </p>
                        </div>
                        <Link href={`/live-exam/${item.id}`} className={`w-full shrink-0 rounded-xl px-4 py-2 text-center text-sm font-black sm:w-auto ${live ? "bg-red-700 text-white hover:bg-red-800" : "border-2 border-[#0b2e59] text-[#0b2e59] hover:bg-[#0b2e59] hover:text-white"}`}>{live ? "Join now" : "Details"}</Link>
                      </li>
                    );
                  })}
                </ul>
                {more > 0 && (
                  <Link href="/live-exam" className="mt-3 block rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-center text-sm font-black text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700">
                    +{more} more live exam{more > 1 ? "s" : ""} →
                  </Link>
                )}
              </>
            ) : <p className="mt-3 text-sm text-slate-500">No live exam is scheduled right now. Check back soon.</p>}
          </div>
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">Top rankers — latest live exam (all batches)</h3>
            {exam ? (
              <>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold text-slate-700">
                  <span>{exam.exam_title} · {istDate(exam.exam_date)}</span>
                  {takers >= MIN_TAKERS_SHOWN && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-black text-slate-700">👥 {takers} students took this exam</span>}
                </p>
                <div className="mt-3 space-y-2">
                  {rankers.map((ranker, index) => (
                    // Phones: top 3 only; the full list is one tap away.
                    <div key={`${ranker.rank}-${ranker.student_name}-${index}`} className={`${index >= 3 ? "hidden sm:flex" : "flex"} items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm ${ranker.rank <= 3 ? `bg-gradient-to-r ${TONE[ranker.rank - 1]}` : "bg-slate-50 text-slate-700"}`}>
                      <span className="flex min-w-0 flex-1 items-center gap-2 font-black">
                        {ranker.rank <= 3 ? <span aria-hidden="true">{CROWN[ranker.rank - 1]}</span>
                          : <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] text-slate-600">{ranker.rank}</span>}
                        <span className="truncate">{displayName(ranker.student_name)}</span>
                      </span>
                      <strong className="shrink-0">{Number(ranker.total).toFixed(2)} / {Number(ranker.max_total)}</strong>
                    </div>
                  ))}
                </div>
                {mine ? (
                  <p className="mt-3 flex items-center justify-between gap-2 rounded-xl border-2 border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm font-black text-blue-900">
                    <span>⭐ Your rank: #{mine.rank} of {mine.takers}</span>
                    <span>{Number(mine.total).toFixed(2)} / {Number(mine.max_total)}</span>
                  </p>
                ) : !signedIn ? (
                  <Link href="/login" className="mt-3 block rounded-xl border-2 border-dashed border-blue-200 px-3.5 py-2.5 text-center text-sm font-bold text-blue-800 hover:bg-blue-50">
                    🔒 Login to see your rank
                  </Link>
                ) : null}
                <Link href={`/live-exam-results?test=${encodeURIComponent(exam.exam_title)}`} className="mt-3 block rounded-xl bg-red-700 px-4 py-2.5 text-center text-sm font-black text-white hover:bg-red-800">View all results · Download PDF →</Link>
              </>
            ) : <p className="mt-3 text-sm text-slate-500">Results appear here after the live exam&apos;s results are open.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

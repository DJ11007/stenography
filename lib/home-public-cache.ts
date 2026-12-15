import "server-only";

import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { mapFeedbackRow, type StudentFeedback } from "./homepage-content";
import type { LeaderboardPeriod, LiveExamTopRanker, LiveTestTopRanker, TopRankersByPeriod, UpcomingLiveExam } from "./live-test-results-server";
import type { SiteStats } from "./site-stats-server";

// The home page's public lists (leaderboards, feedback, upcoming exams, site counters) are the
// same for every visitor, so they are read from the database at most once a minute for everyone, not on every visit.
// Live Exam 23 (8 Dec 2026): about 15 queries per home-page visit, 8 of them the heavy leaderboard, while a batch was
// sitting the exam; the database slowed to 20+ seconds a request, so parts opened late and Word / Excel hand-ins failed.
const HOME_CACHE_SECONDS = 60;

export type HomePublicData = {
  topRankersEnglish: TopRankersByPeriod;
  topRankersHindi: TopRankersByPeriod;
  feedback: StudentFeedback[];
  upcomingLiveExams: UpcomingLiveExam[];
  liveExamRankers: LiveExamTopRanker[];
  // How many students sat the latest live exam whose results are open (all batches), for "142 students took this exam".
  liveExamTakers: number;
  // Lowest published paid plan price per section (Typing / Stenography / Efficiency), for "Plans from ₹49".
  planFromPrice: Partial<Record<"typing" | "stenography" | "efficiency", number>>;
  siteStats: SiteStats | null;
};

// A client without the visitor's cookies (a cached result must not depend on who asked): the public, logged-out view.
function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function rows<T>(label: string, query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await query;
  if (error) { console.error(label, { message: error.message }); return []; }
  return (data ?? []) as T[];
}

async function loadHomePublicData(): Promise<HomePublicData> {
  const supabase = publicClient();
  const rankers = async (language: string): Promise<TopRankersByPeriod> => {
    const periods: LeaderboardPeriod[] = ["day", "week", "month", "all"];
    const lists = await Promise.all(periods.map((period) => rows<LiveTestTopRanker>(`Top rankers listing failed (${language}, ${period})`, supabase.rpc("published_live_test_top_rankers", { p_language: language, p_limit: 10, p_period: period }))));
    return { day: lists[0], week: lists[1], month: lists[2], all: lists[3] };
  };
  const [topRankersEnglish, topRankersHindi, feedback, upcomingLiveExams, liveExamRankers, stats, liveExamTakers, plans] = await Promise.all([
    rankers("English"),
    rankers("Hindi"),
    rows<Parameters<typeof mapFeedbackRow>[0]>("Feedback listing failed", supabase.rpc("list_approved_feedback", { p_limit: 30 })),
    rows<UpcomingLiveExam>("Upcoming live exams listing failed", supabase.rpc("public_live_exams_upcoming", { p_limit: 100 })),
    rows<LiveExamTopRanker>("Live exam top rankers listing failed", supabase.rpc("public_live_exam_top_rankers", { p_limit: 10 })),
    supabase.rpc("public_site_stats").then(({ data, error }) => (error || !data ? null : data as { students?: number; downloads?: number; tests?: number; tests_today?: number; joined_7d?: number }), () => null),
    supabase.rpc("public_live_exam_results", {}, { count: "exact", head: true }).then(({ count, error }) => (error ? 0 : count ?? 0), () => 0),
    rows<{ section: "typing" | "stenography" | "efficiency"; price: number; is_demo: boolean }>("Section plans listing failed", supabase.from("section_plans").select("section, price, is_demo").eq("is_published", true)),
  ]);
  const planFromPrice: HomePublicData["planFromPrice"] = {};
  for (const plan of plans) {
    if (plan.is_demo) continue;
    const price = Number(plan.price);
    if (!(plan.section in planFromPrice) || price < planFromPrice[plan.section]!) planFromPrice[plan.section] = price;
  }
  return {
    topRankersEnglish, topRankersHindi,
    feedback: feedback.map(mapFeedbackRow),
    upcomingLiveExams, liveExamRankers, liveExamTakers, planFromPrice,
    siteStats: stats ? { students: Number(stats.students ?? 0), downloads: Number(stats.downloads ?? 0), tests: Number(stats.tests ?? 0), testsToday: Number(stats.tests_today ?? 0), joinedThisWeek: Number(stats.joined_7d ?? 0) } : null,
  };
}

export const getHomePublicData = unstable_cache(loadHomePublicData, ["home-public-data-v8"], { revalidate: HOME_CACHE_SECONDS });

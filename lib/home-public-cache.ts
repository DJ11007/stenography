import "server-only";

import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { mapFeedbackRow, mapOfficialWebsiteRow, mapVacancyRow, type OfficialWebsite, type StudentFeedback, type Vacancy } from "./homepage-content";
import type { LeaderboardPeriod, LiveExamTopRanker, LiveTestTopRanker, PublicLiveResult, TopRankersByPeriod, UpcomingLiveExam } from "./live-test-results-server";
import type { SiteStats } from "./site-stats-server";

// The home page's public lists (live results, leaderboards, vacancies, feedback, upcoming exams, site counters) are the
// same for every visitor, so they are read from the database at most once a minute for everyone, not on every visit.
// Live Exam 23 (8 Dec 2026): about 15 queries per home-page visit, 8 of them the heavy leaderboard, while a batch was
// sitting the exam; the database slowed to 20+ seconds a request, so parts opened late and Word / Excel hand-ins failed.
const HOME_CACHE_SECONDS = 60;

export type HomePublicData = {
  liveResults: PublicLiveResult[];
  topRankersEnglish: TopRankersByPeriod;
  topRankersHindi: TopRankersByPeriod;
  vacancies: Vacancy[];
  feedback: StudentFeedback[];
  officialWebsites: OfficialWebsite[];
  upcomingLiveExams: UpcomingLiveExam[];
  liveExamRankers: LiveExamTopRanker[];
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
  const [liveResults, topRankersEnglish, topRankersHindi, vacancies, feedback, officialWebsites, upcomingLiveExams, liveExamRankers, stats] = await Promise.all([
    rows<PublicLiveResult>("Live results listing failed", supabase.rpc("published_live_results", { p_limit: 20 })),
    rankers("English"),
    rankers("Hindi"),
    rows<Parameters<typeof mapVacancyRow>[0]>("Vacancy notice listing failed", supabase.rpc("list_published_vacancy_notices", { p_category: null, p_limit: null })),
    rows<Parameters<typeof mapFeedbackRow>[0]>("Feedback listing failed", supabase.rpc("list_approved_feedback", { p_limit: 6 })),
    rows<Parameters<typeof mapOfficialWebsiteRow>[0]>("Official website listing failed", supabase.rpc("list_published_official_websites")),
    rows<UpcomingLiveExam>("Upcoming live exams listing failed", supabase.rpc("public_live_exams_upcoming", { p_limit: 100 })),
    rows<LiveExamTopRanker>("Live exam top rankers listing failed", supabase.rpc("public_live_exam_top_rankers", { p_limit: 10 })),
    supabase.rpc("public_site_stats").then(({ data, error }) => (error || !data ? null : data as { students?: number; downloads?: number }), () => null),
  ]);
  return {
    liveResults, topRankersEnglish, topRankersHindi,
    vacancies: vacancies.map(mapVacancyRow), feedback: feedback.map(mapFeedbackRow), officialWebsites: officialWebsites.map(mapOfficialWebsiteRow),
    upcomingLiveExams, liveExamRankers,
    siteStats: stats ? { students: Number(stats.students ?? 0), downloads: Number(stats.downloads ?? 0) } : null,
  };
}

export const getHomePublicData = unstable_cache(loadHomePublicData, ["home-public-data-v1"], { revalidate: HOME_CACHE_SECONDS });

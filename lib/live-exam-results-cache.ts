import "server-only";

import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { LiveExamResultRow, LiveExamWithResults } from "./live-test-results-server";

// /live-exam-results is the same for every visitor, so the list of tests and each test's result sheet are read from the
// database at most once a minute for everyone (as the home page does, lib/home-public-cache.ts). With 1000+ students
// opening their result at the same moment, that is one query a minute per test instead of one per visit.
const RESULTS_CACHE_SECONDS = 60;

function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function loadTests(): Promise<LiveExamWithResults[]> {
  const { data, error } = await publicClient().rpc("public_live_exams_with_results");
  if (error) { console.error("Live exams with results listing failed", { message: error.message }); throw new Error("not cached"); }
  return (data ?? []) as LiveExamWithResults[];
}

async function loadResults(test: string): Promise<LiveExamResultRow[]> {
  const { data, error } = await publicClient().rpc("public_live_exam_results", { p_test: test });
  if (error) { console.error("Live exam results listing failed", { message: error.message }); throw new Error("not cached"); }
  return (data ?? []) as LiveExamResultRow[];
}

// A failed read throws, so it is not cached; the page then shows an empty list for that visit only.
const cachedTests = unstable_cache(loadTests, ["live-exam-results-tests-v1"], { revalidate: RESULTS_CACHE_SECONDS });
const cachedResults = unstable_cache(loadResults, ["live-exam-results-sheet-v1"], { revalidate: RESULTS_CACHE_SECONDS });

export const getCachedLiveExamsWithResults = () => cachedTests().catch(() => [] as LiveExamWithResults[]);
export const getCachedLiveExamResults = (test: string) => cachedResults(test).catch(() => [] as LiveExamResultRow[]);

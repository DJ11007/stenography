import { createClient } from "@/lib/supabase/server";

// tests / joinedThisWeek come from migration 202612151700, testsToday from 202612151800 (0 until applied).
export type SiteStats = { students: number; downloads: number; tests: number; testsToday: number; joinedThisWeek: number };

// Homepage counters (see supabase/migrations/202611151100_site_stats.sql). Returns null on any
// failure so the homepage simply omits the strip rather than showing a misleading zero.
export async function getSiteStats(): Promise<SiteStats | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("public_site_stats");
    if (error || !data) return null;
    const stats = data as { students?: number; downloads?: number; tests?: number; tests_today?: number; joined_7d?: number };
    return { students: Number(stats.students ?? 0), downloads: Number(stats.downloads ?? 0), tests: Number(stats.tests ?? 0), testsToday: Number(stats.tests_today ?? 0), joinedThisWeek: Number(stats.joined_7d ?? 0) };
  } catch {
    return null;
  }
}

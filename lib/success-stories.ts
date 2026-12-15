import "server-only";

import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { FALLBACK_SUCCESS_STORIES, type SuccessStory } from "./success-stories-data";

// Published selected students from Admin > Selected students, read at most once a minute for all visitors (tag
// "success-stories" is cleared when the admin saves, so changes show at once). Falls back to the built-in list when
// the table is empty, missing (migration 202612151600 not applied) or unreadable.
export type SuccessStoryRow = { id: string; name: string; image_url: string; image_alt: string; selection: string; badge: string; stats: unknown; review: string };

export function mapSuccessStory(row: SuccessStoryRow): SuccessStory {
  const stats = Array.isArray(row.stats)
    ? row.stats.filter((pair): pair is [string, string] => Array.isArray(pair) && pair.length === 2 && pair.every((part) => typeof part === "string"))
    : [];
  return { id: row.id, name: row.name, image: row.image_url, imageAlt: row.image_alt || row.name, selection: row.selection, badge: row.badge, stats, review: row.review };
}

async function load(): Promise<SuccessStory[]> {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await supabase.from("success_stories").select("id,name,image_url,image_alt,selection,badge,stats,review").eq("is_published", true).order("sort_order").order("created_at").limit(60);
  if (error) throw new Error(error.message);
  return (data as SuccessStoryRow[]).map(mapSuccessStory);
}

const cached = unstable_cache(load, ["success-stories-v1"], { revalidate: 60, tags: ["success-stories"] });

export async function getSuccessStories(): Promise<readonly SuccessStory[]> {
  try {
    const stories = await cached();
    return stories.length ? stories : FALLBACK_SUCCESS_STORIES;
  } catch {
    return FALLBACK_SUCCESS_STORIES;
  }
}

import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BackButton } from "../../_components/back-button";
import { SuccessStoryManager, type AdminSuccessStory } from "./success-story-manager";

// Admin > Selected students (owner, 15 Dec 2026): add a student who got a job, with photo, post, marks and feedback;
// they appear on the home page carousel and the "Account created" page. Table success_stories (migration 202612151600).
export default async function AdminSuccessStoriesPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("success_stories").select("id,name,image_url,selection,badge,stats,review,sort_order,is_published").order("sort_order").order("created_at");
  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-4xl">
        <BackButton href="/admin" label="Admin panel" />
        <div className="mt-5 rounded-3xl bg-gradient-to-br from-emerald-700 via-teal-800 to-slate-900 p-7 text-white shadow-xl">
          <p className="text-xs font-black uppercase tracking-[.2em] text-emerald-200">Results & selections</p>
          <h1 className="mt-2 text-3xl font-black">Selected students</h1>
          <p className="mt-2 max-w-2xl text-sm text-emerald-50">When a student gets a job, add their photo, post, marks and feedback here.</p>
        </div>
        <div className="mt-6">
          {error
            ? <p className="rounded-2xl bg-amber-50 p-5 font-bold text-amber-900">The selected-students list is not ready yet: apply migration 202612151600_success_stories.sql first. ({error.message})</p>
            : <SuccessStoryManager stories={(data ?? []) as AdminSuccessStory[]} />}
        </div>
      </div>
    </main>
  );
}

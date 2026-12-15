"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { deleteSuccessStory, saveSuccessStory, type SuccessStoryActionState } from "./actions";

export type AdminSuccessStory = { id: string; name: string; image_url: string; selection: string; badge: string; stats: unknown; review: string; sort_order: number; is_published: boolean };

const statsText = (stats: unknown) => (Array.isArray(stats) ? stats.filter((pair) => Array.isArray(pair) && pair.length === 2).map(([label, value]) => `${label}: ${value}`).join("\n") : "");
const field = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const Status = ({ state }: { state: SuccessStoryActionState }) => (state.error || state.success ? <p role="status" className={`text-sm font-bold ${state.error ? "text-red-700" : "text-green-700"}`}>{state.error ?? state.success}</p> : null);

// One form for adding a new selected student or editing one (pre-filled).
function StoryForm({ story, onDone }: { story?: AdminSuccessStory; onDone?: () => void }) {
  const [state, action, pending] = useActionState(async (previous: SuccessStoryActionState, form: FormData) => {
    const result = await saveSuccessStory(previous, form);
    if (result.success && onDone) onDone();
    return result;
  }, {});
  const [preview, setPreview] = useState<string | null>(null);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2" key={story?.id ?? "new"}>
      {story && <input type="hidden" name="id" value={story.id} />}
      <label className="text-sm font-bold text-slate-700">Student name *<input name="name" required defaultValue={story?.name} className={field} placeholder="e.g. Ramesh Kumar" /></label>
      <label className="text-sm font-bold text-slate-700">Photo {story ? "(choose only to change it)" : "*"}
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required={!story} className={field}
          onChange={(event) => { const file = event.target.files?.[0]; setPreview(file ? URL.createObjectURL(file) : null); }} />
      </label>
      <label className="text-sm font-bold text-slate-700">Post / exam selected in<input name="selection" defaultValue={story?.selection} className={field} placeholder="e.g. RSSB Clerk Grade II, 2025" /></label>
      <label className="text-sm font-bold text-slate-700">Green badge on the photo (short)<input name="badge" maxLength={60} defaultValue={story?.badge} className={field} placeholder="e.g. High Court LDC" /></label>
      <label className="text-sm font-bold text-slate-700 sm:col-span-2">Marks & posting — one per line, as “Label: value”
        <textarea name="stats" rows={4} defaultValue={story ? statsText(story.stats) : ""} className={field} placeholder={"Final marks: 216\nSkill test: 74 marks\nDepartment: CMO Secretariat\nPosting: Jaipur"} />
      </label>
      <label className="text-sm font-bold text-slate-700 sm:col-span-2">Student&apos;s feedback / review (shown floating and in the carousel)
        <textarea name="review" rows={3} maxLength={1200} defaultValue={story?.review} className={field} placeholder="छात्र के अपने शब्द…" />
      </label>
      <label className="text-sm font-bold text-slate-700">Order (smaller shows first)<input name="sort_order" type="number" defaultValue={story?.sort_order ?? 5} className={field} /></label>
      <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold text-slate-700"><input name="is_published" type="checkbox" defaultChecked={story?.is_published ?? true} className="h-4 w-4" /> Show on website</label>
      {preview && <Image src={preview} alt="New photo preview" width={96} height={120} unoptimized className="h-28 w-24 rounded-lg object-cover object-top" />}
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="rounded-lg bg-blue-700 px-5 py-2 font-black text-white disabled:opacity-60">{pending ? "Saving…" : story ? "Save changes" : "Add selected student"}</button>
        {onDone && <button type="button" onClick={onDone} className="text-sm font-bold text-slate-600">Cancel</button>}
        <Status state={state} />
      </div>
    </form>
  );
}

function StoryRow({ story }: { story: AdminSuccessStory }) {
  const [editing, setEditing] = useState(false);
  const [deleteState, deleteAction, deleting] = useActionState(deleteSuccessStory, {});
  return (
    <li className="rounded-2xl bg-white p-4 shadow">
      <div className="flex gap-4">
        <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
          <Image src={story.image_url} alt={story.name} fill sizes="80px" unoptimized={!story.image_url.startsWith("/")} className="object-cover object-top" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-black text-slate-900">{story.name} {!story.is_published && <span className="ml-1 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-600">Hidden</span>}</p>
          <p className="text-sm font-bold text-blue-700">{story.selection}</p>
          {story.badge && <p className="text-xs font-bold text-green-700">✔ {story.badge}</p>}
          <p className="mt-1 line-clamp-2 text-xs text-slate-500">{story.review}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 text-sm">
          <span className="text-xs text-slate-400">Order {story.sort_order}</span>
          <button type="button" onClick={() => setEditing((value) => !value)} className="font-bold text-blue-700">{editing ? "Close" : "Edit"}</button>
          <form action={deleteAction} onSubmit={(event) => { if (!window.confirm(`Remove ${story.name} from the website? This cannot be undone.`)) event.preventDefault(); }}>
            <input type="hidden" name="id" value={story.id} />
            <button disabled={deleting} className="font-bold text-red-700 disabled:opacity-60">{deleting ? "Removing…" : "Remove"}</button>
          </form>
          <Status state={deleteState} />
        </div>
      </div>
      {editing && <div className="mt-4 border-t border-slate-200 pt-4"><StoryForm story={story} onDone={() => setEditing(false)} /></div>}
    </li>
  );
}

export function SuccessStoryManager({ stories }: { stories: AdminSuccessStory[] }) {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white p-5 shadow">
        <h2 className="text-lg font-black text-slate-900">➕ Add a newly selected student</h2>
        <p className="mb-4 text-sm text-slate-500">Shows at once on the home page carousel and on the “Account created” page (running photos and floating feedback).</p>
        <StoryForm />
      </section>
      <section>
        <h2 className="mb-3 text-lg font-black text-slate-900">On the website now ({stories.filter((story) => story.is_published).length} shown, {stories.length} in all)</h2>
        <ul className="space-y-3">{stories.map((story) => <StoryRow key={story.id} story={story} />)}</ul>
      </section>
    </div>
  );
}

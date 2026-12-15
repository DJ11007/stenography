"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type SuccessStoryActionState = { error?: string; success?: string };

const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

// "Final marks: 309" lines -> [["Final marks", "309"]] (at most 8).
function parseStats(text: string) {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 8).map((line) => {
    const at = line.search(/[:\-–=]/);
    return at > 0 ? [line.slice(0, at).trim(), line.slice(at + 1).trim()] : [line, ""];
  }).filter(([label, value]) => label && value);
}

function refresh() {
  updateTag("success-stories"); // home page carousel + "Account created" page show the change at once
  revalidatePath("/admin/success-stories");
  revalidatePath("/");
}

export async function saveSuccessStory(_: SuccessStoryActionState, form: FormData): Promise<SuccessStoryActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(form.get("id") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  if (name.length < 2) return { error: "Enter the student's name." };
  const row = {
    name: name.slice(0, 80),
    selection: String(form.get("selection") ?? "").trim().slice(0, 160),
    badge: String(form.get("badge") ?? "").trim().slice(0, 60),
    review: String(form.get("review") ?? "").trim().slice(0, 1200),
    stats: parseStats(String(form.get("stats") ?? "")),
    sort_order: Number.parseInt(String(form.get("sort_order") ?? "100"), 10) || 100,
    is_published: form.get("is_published") === "on",
    image_alt: `${name.slice(0, 80)}${String(form.get("selection") ?? "").trim() ? `, ${String(form.get("selection")).trim().slice(0, 100)}` : ""}`,
    updated_at: new Date().toISOString(),
  };

  let imageUrl: string | null = null;
  const photo = form.get("photo");
  if (photo instanceof File && photo.size) {
    const ext = PHOTO_TYPES[photo.type];
    if (!ext) return { error: "Photo must be a JPG, PNG or WebP image." };
    if (photo.size > MAX_PHOTO_BYTES) return { error: "Photo is too large: please use one under 3 MB." };
    const path = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await supabase.storage.from("success-story-photos").upload(path, new Uint8Array(await photo.arrayBuffer()), { contentType: photo.type, upsert: false });
    if (error) return { error: `Photo upload failed: ${error.message}` };
    imageUrl = supabase.storage.from("success-story-photos").getPublicUrl(path).data.publicUrl;
  }
  if (!id && !imageUrl) return { error: "Choose the student's photo." };

  const values = imageUrl ? { ...row, image_url: imageUrl } : row;
  const { error } = id
    ? await supabase.from("success_stories").update(values).eq("id", id)
    : await supabase.from("success_stories").insert(values);
  if (error) return { error: error.message };
  refresh();
  return { success: id ? `${name} updated.` : `${name} added — now showing on the website.` };
}

export async function deleteSuccessStory(_: SuccessStoryActionState, form: FormData): Promise<SuccessStoryActionState> {
  await requireAdmin();
  const supabase = await createClient();
  const id = String(form.get("id") ?? "");
  const { data } = await supabase.from("success_stories").select("image_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("success_stories").delete().eq("id", id);
  if (error) return { error: error.message };
  // An uploaded photo goes too (the first eight students' photos are the website's own files and stay).
  const marker = "/success-story-photos/";
  const url = (data as { image_url?: string } | null)?.image_url ?? "";
  if (url.includes(marker)) await supabase.storage.from("success-story-photos").remove([url.slice(url.indexOf(marker) + marker.length)]);
  refresh();
  return { success: "Removed." };
}

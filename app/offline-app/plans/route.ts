import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// The SCTyping app's purchase screen shows the same plans and amounts as the website's Courses page (owner, 6 Dec 2026).
// Public: only published plans (the section_plans read policy), nothing about any student.
export const dynamic = "force-dynamic";

const headers = { "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=300" };

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishable) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  const supabase = createClient(url, publishable, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data, error } = await supabase.from("section_plans")
    .select("id,section,title,days,price,is_demo,word_tests,excel_tests,formula_practice,is_recommended,display_order")
    .eq("is_published", true).order("display_order");
  if (error) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  return NextResponse.json({ plans: data ?? [] }, { headers });
}

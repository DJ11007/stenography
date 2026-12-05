import { createPublicKey, verify } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// B7 (owner, 5 Dec 2026): the desktop app (SCTyping 0.1.34+, stenography-offline/src/lib/efficiency-updates.ts)
// downloads new Word / Excel tests and marking fixes from here, so a fix no longer needs a reinstall on every lab PC.
//   GET /offline-app/efficiency                      -> { manifest: [{ kind, slug, fp }] }
//   GET /offline-app/efficiency?kind=word&slug=...   -> { test } in the app's content format
// Only for an ACTIVATED app: it sends its activation key (header x-sctyping-key), signed offline with the admin's
// private key; it is checked here with the same public key the app has, and a plan key must not have ended. The data
// comes from service-role-only database functions (migration 202612050200), so nobody can read it any other way.
const ACTIVATION_PUBLIC_KEY = createPublicKey({ key: Buffer.from("MCowBQYDK2VwAyEA30vNF7CoUZCbKT1Sedpr+pNqwnr1ozC+GT1HTMjPAGY=", "base64"), format: "der", type: "spki" });

function validKey(raw: string | null): boolean {
  if (!raw || raw.length > 2000) return false;
  const key = raw.trim();
  const dot = key.indexOf(".");
  if (dot < 1) return false;
  const payloadPart = key.slice(0, dot);
  try {
    if (!verify(null, Buffer.from(payloadPart, "utf8"), ACTIVATION_PUBLIC_KEY, Buffer.from(key.slice(dot + 1), "base64url"))) return false;
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8")) as { machineId?: unknown; expiresAt?: unknown };
    if (typeof payload.machineId !== "string") return false;
    // A plan key works for a week after its end, so a student renewing late still gets the latest marking.
    if (typeof payload.expiresAt === "string" && Date.parse(payload.expiresAt) + 7 * 86_400_000 < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

// The manifest changes only when an admin edits a test; keep it for 5 minutes so app starts don't each hit the database.
let manifestCache: { at: number; value: unknown } | null = null;

// The app calls from its own webview origin (like /offline-app/control), with the key in a header: CORS + preflight.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "x-sctyping-key", "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Max-Age": "86400" };

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function GET(request: NextRequest) {
  const headers = { ...CORS, "Cache-Control": "private, no-store" };
  if (!validKey(request.headers.get("x-sctyping-key"))) return NextResponse.json({ error: "activation required" }, { status: 401, headers });
  const supabase = createAdminClient();
  if (!supabase) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });

  const kind = request.nextUrl.searchParams.get("kind");
  const slug = request.nextUrl.searchParams.get("slug");
  if (kind || slug) {
    if ((kind !== "word" && kind !== "excel") || !slug || !/^[a-z0-9-]{1,80}$/.test(slug)) return NextResponse.json({ error: "bad request" }, { status: 400, headers });
    const { data, error } = await supabase.rpc("offline_efficiency_test", { p_kind: kind, p_slug: slug });
    if (error) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
    if (!data) return NextResponse.json({ error: "not found" }, { status: 404, headers });
    return NextResponse.json({ test: data }, { headers });
  }

  if (!manifestCache || Date.now() - manifestCache.at > 5 * 60_000) {
    const { data, error } = await supabase.rpc("offline_efficiency_manifest");
    if (error || !Array.isArray(data)) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
    manifestCache = { at: Date.now(), value: data };
  }
  return NextResponse.json({ manifest: manifestCache.value }, { headers });
}

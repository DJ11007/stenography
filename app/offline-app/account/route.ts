import { createPrivateKey, createPublicKey, sign, verify } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// B14 (owner, 5 Dec 2026): the SCTyping desktop app signs in with the student's sctyping.com account here.
//   POST { action: "signin", email, password, machineId }  -> first sign-in on a PC
//   POST { action: "refresh", accountToken, machineId }     -> later checks (app start, renewal), no password
// Answer: { status, name, email, accountToken, key?, accessUntil? }
//   status "ok": key = an activation key for this PC, signed like the WhatsApp keys (scripts/sign-key.mjs) and ending
//   on the account's "App access until" date, so the app's existing offline activation check accepts it.
//   Other statuses (no_access, expired, other_pc, pc_used) come from app_account_activate (migration 202612051000).
// accountToken is signed with the same private key but has no machineId field, so it can never pass as an
// activation key (the app and /offline-app/efficiency both require machineId); it lets the app re-check the account
// without keeping the password.
// The private key comes from the server env SCTYPING_ACTIVATION_PRIVATE_KEY (the base64 text in
// stenography-offline/scripts/.private-key.txt). Without it the route answers 503.
const ACTIVATION_PUBLIC_KEY = createPublicKey({ key: Buffer.from("MCowBQYDK2VwAyEA30vNF7CoUZCbKT1Sedpr+pNqwnr1ozC+GT1HTMjPAGY=", "base64"), format: "der", type: "spki" });

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400" };
const headers = { ...CORS, "Cache-Control": "private, no-store" };

type AccountToken = { kind: "account"; userId: string; device: string; issuedAt: string };

function privateKey() {
  const raw = process.env.SCTYPING_ACTIVATION_PRIVATE_KEY?.trim();
  if (!raw) return null;
  try {
    return createPrivateKey({ key: Buffer.from(raw, "base64"), format: "der", type: "pkcs8" });
  } catch {
    return null;
  }
}

function signPayload(payload: object, key: ReturnType<typeof createPrivateKey>) {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(null, Buffer.from(body, "utf8"), key).toString("base64url")}`;
}

function readAccountToken(raw: unknown): AccountToken | null {
  if (typeof raw !== "string" || raw.length > 2000) return null;
  const dot = raw.indexOf(".");
  if (dot < 1) return null;
  const body = raw.slice(0, dot);
  try {
    if (!verify(null, Buffer.from(body, "utf8"), ACTIVATION_PUBLIC_KEY, Buffer.from(raw.slice(dot + 1), "base64url"))) return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Partial<AccountToken>;
    if (payload.kind !== "account" || typeof payload.userId !== "string" || typeof payload.device !== "string") return null;
    return payload as AccountToken;
  } catch {
    return null;
  }
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(request: NextRequest) {
  const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers });
  const signingKey = privateKey();
  const admin = createAdminClient();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!signingKey || !admin || !url || !publishable) return reply({ error: "App sign-in is not available right now. Please try again later." }, 503);

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return reply({ error: "bad request" }, 400);
  }
  const machineId = typeof body.machineId === "string" ? body.machineId.trim() : "";
  if (machineId.length < 8 || machineId.length > 100) return reply({ error: "bad request" }, 400);

  let userId: string;
  if (body.action === "signin") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!email || !password || email.length > 200 || password.length > 200) return reply({ error: "Enter your email and password." }, 400);
    // A throwaway client: the website's own sign-in cookies and sessions are not touched, and the session made here
    // is ended straight away (the app keeps only the signed account token).
    const auth = createClient(url, publishable, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await auth.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      if (error && /email.*not.*confirmed/i.test(error.message)) return reply({ error: "Please confirm your email first. Check your inbox (and spam folder) for the confirmation link." }, 401);
      if (error && /rate|too many/i.test(error.message)) return reply({ error: "Too many tries. Please wait a few minutes and try again." }, 429);
      return reply({ error: "Email or password is incorrect." }, 401);
    }
    await auth.auth.signOut({ scope: "local" }).catch(() => undefined);
    userId = data.user.id;
  } else if (body.action === "refresh") {
    const token = readAccountToken(body.accountToken);
    if (!token || token.device !== machineId) return reply({ error: "Please sign in again." }, 401);
    userId = token.userId;
  } else {
    return reply({ error: "bad request" }, 400);
  }

  const { data: profile } = await admin.from("profiles").select("full_name, email, role, is_active, approved").eq("id", userId).maybeSingle();
  if (!profile) return reply({ error: "Please sign in again." }, 401);
  if (profile.is_active === false) return reply({ error: "Your account has been deactivated. Please contact Samradhi Classes for help." }, 403);
  if (profile.role === "student" && profile.approved === false) return reply({ error: "Your account is waiting for admin approval. Please contact Samradhi Classes.", pendingApproval: true }, 403);

  const { data: result, error: rpcError } = await admin.rpc("app_account_activate", { p_user_id: userId, p_machine_id: machineId });
  if (rpcError || !result) return reply({ error: "App sign-in is not available right now. Please try again later." }, 503);
  const { status, access_until: accessUntil } = result as { status: string; access_until?: string };

  const accountToken = signPayload({ kind: "account", userId, device: machineId, issuedAt: new Date().toISOString() } satisfies AccountToken, signingKey);
  const answer: Record<string, unknown> = { status, name: profile.full_name ?? "", email: profile.email ?? "", accountToken };
  if (accessUntil) answer.accessUntil = accessUntil;
  // The owner may take screenshots of the app (owner, 9 Dec 2026); students may not. Only an admin account gets this
  // pass, signed for this PC alone ("device", not "machineId", so it can never pass as an activation key, and not
  // kind "account", so never as an account token). The app checks it in lib/screen-capture.ts.
  if (profile.role === "admin") answer.capturePass = signPayload({ kind: "capture", device: machineId, userId, issuedAt: new Date().toISOString() }, signingKey);
  if (status === "ok" && accessUntil) {
    const sections = await appSections(admin, userId);
    if (sections) answer.sections = sections;
    answer.key = signPayload({ machineId, issuedAt: new Date().toISOString(), note: `account ${userId}`, expiresAt: new Date(accessUntil).toISOString(), ...(sections ? { sections } : {}) }, signingKey);
  }
  return reply(answer);
}

// Section plans (migrations 202612061200 / 202612061300): each section opens in the app until its own end date; the
// Efficiency 10 / 20-test plans open only the first 10 / 20 Word and Excel tests. The older whole-app "App access until"
// date (Admin > Students) still opens every section until that date. No section plan at all = no `sections`, which the
// app reads as "every section" (the key's own end date applies), exactly as before plans existed.
type AppSections = { typing?: string; stenography?: string; efficiency?: string; wordTests?: number | null; excelTests?: number | null };
async function appSections(admin: NonNullable<ReturnType<typeof createAdminClient>>, userId: string): Promise<AppSections | null> {
  const [{ data: rows }, { data: app }] = await Promise.all([
    admin.from("student_section_access").select("section,access_until,word_tests,excel_tests").eq("student_id", userId),
    admin.from("app_accounts").select("access_until").eq("user_id", userId).maybeSingle(),
  ]);
  if (!rows?.length) return null;
  const now = Date.now();
  const manual = app?.access_until && Date.parse(app.access_until) > now ? Date.parse(app.access_until) : 0;
  const sections: AppSections = {};
  for (const section of ["typing", "stenography", "efficiency"] as const) {
    const row = rows.find((item) => item.section === section);
    const planEnd = row && Date.parse(row.access_until) > now ? Date.parse(row.access_until) : 0;
    const end = Math.max(manual, planEnd);
    if (!end) continue;
    sections[section] = new Date(end).toISOString();
    if (section === "efficiency") {
      // Test limits only while the Efficiency plan itself is what opens the section.
      sections.wordTests = planEnd >= manual ? row?.word_tests ?? null : null;
      sections.excelTests = planEnd >= manual ? row?.excel_tests ?? null : null;
    }
  }
  return sections;
}

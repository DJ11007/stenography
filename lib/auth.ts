import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "student" | "admin";

// The signed-in user, read from the session's access token. The token's signature and expiry are checked on THIS
// server with the project's public signing key (ES256 -- supabase.auth.getClaims()), not by asking Supabase Auth over
// the network: Live Exam 23 (8 Dec 2026) made 8,471 /auth/v1/user calls, one per page and server action. The proxy
// refreshes an expired token first, and the database checks the same token on every query (RLS), so nothing gets
// past it that getUser() would have stopped -- except a session revoked elsewhere keeps working until its token
// expires (at most an hour), as Supabase documents for getClaims().
// Only id / email / phone and the metadata are in the token; a page that needs email_confirmed_at or created_at
// uses getFullUser(). cache(): a layout, its page and their components share one check per request.
export type SessionUser = { id: string; email?: string; phone?: string; user_metadata: Record<string, unknown>; app_metadata: Record<string, unknown> };

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;
export async function sessionUser(supabase: ServerSupabase): Promise<SessionUser | null> {
  try {
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims as { sub?: string; email?: string; phone?: string; user_metadata?: Record<string, unknown>; app_metadata?: Record<string, unknown> } | undefined;
    if (!error) {
      if (!claims?.sub) return null; // not signed in
      return { id: claims.sub, email: claims.email || undefined, phone: claims.phone || undefined, user_metadata: claims.user_metadata ?? {}, app_metadata: claims.app_metadata ?? {} };
    }
  } catch { /* fall through to Supabase Auth */ }
  // The token could not be checked here (e.g. the signing key could not be fetched): ask Supabase Auth, as before,
  // rather than sign a real student out.
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { id: user.id, email: user.email || undefined, phone: user.phone || undefined, user_metadata: user.user_metadata ?? {}, app_metadata: user.app_metadata ?? {} } : null;
}

export const getCurrentUser = cache(async () => sessionUser(await createClient()));

// The full Supabase Auth user (email_confirmed_at, created_at, ...): one network call to Supabase Auth.
export const getFullUser = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
});

export async function requireFullUser() {
  const user = await getFullUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

// Every admin page waits for this. It used to make four trips to Supabase (in Tokyo) one after another: the
// proxy's session check, getUser() again, the profile, then getClaims() -- slow admin pages (owner, 29 Nov 2026).
// Now the token's claims come first (checked on the server itself when the project signs tokens with its
// asymmetric keys), then getUser() and the profile run side by side; the profile is used only when it belongs to
// the user getUser() confirms. Same outcome as before: not signed in -> /login, not an admin -> /student, no
// second factor -> the MFA page. cache(): a page and its layout share one check per request.
export const requireAdmin = cache(async () => {
  const supabase = await createClient();
  // Same as app/auth/actions.ts's signIn(): a thrown/failed getClaims() must fall back to "not AAL2-verified"
  // (sending the admin to the MFA check page, same as a genuinely unverified session) rather than crash the
  // request -- every /admin page render calls this, so an unhandled throw here takes down the whole admin area.
  let claims: { sub?: string; aal?: string } | undefined;
  try {
    const { data: verifiedToken } = await supabase.auth.getClaims();
    claims = verifiedToken?.claims as { sub?: string; aal?: string } | undefined;
  } catch (claimsError) {
    console.error("getClaims failed in requireAdmin; treating as not AAL2-verified", claimsError);
  }
  const profileOf = (id: string) => supabase.from("profiles").select("role, full_name").eq("id", id).maybeSingle();
  const [{ data: { user } }, early] = await Promise.all([
    supabase.auth.getUser(),
    claims?.sub ? profileOf(claims.sub) : Promise.resolve({ data: null }),
  ]);

  if (!user) {
    redirect("/login");
  }
  const profile = claims?.sub === user.id ? early.data : (await profileOf(user.id)).data;

  if (profile?.role !== "admin") {
    redirect("/student");
  }

  if (claims?.aal !== "aal2" || claims.sub !== user.id) {
    redirect("/account/security?next=/admin");
  }

  return { user, profile };
});

export async function requireStudent() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, is_active, approved")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role === "admin") redirect("/admin");
  if (profile?.role !== "student" || profile.is_active === false || profile.approved === false) redirect("/login");
  return { user, profile };
}

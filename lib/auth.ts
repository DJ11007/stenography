import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "student" | "admin";

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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

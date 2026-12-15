"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { decideSignInDestination, type LoginKind } from "@/lib/auth-routing";
import { activateWhatsAppHref, SIGNUP_WHO_COOKIE } from "@/lib/whatsapp-activate";

export type AuthFormState = { error?: string; success?: string; whatsapp?: boolean; whatsappHref?: string };

function getCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  return { email, password };
}

export async function signIn(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { email, password } = getCredentials(formData);
  const loginKind: LoginKind = formData.get("loginType") === "admin" ? "admin" : "student";
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { data: signInData, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/email.*not.*confirmed/i.test(error.message)) {
      return { error: "Please confirm your email first. Check your inbox (and spam folder) for the confirmation link, or ask your teacher to resend it from the admin panel." };
    }
    return { error: "Email or password is incorrect." };
  }

  const user = signInData.user;
  const { data: profile } = user
    ? await supabase.from("profiles").select("role, is_active, approved, full_name, phone").eq("id", user.id).maybeSingle()
    : { data: null };

  if (profile && profile.is_active === false) {
    await supabase.auth.signOut();
    return { error: "Your account has been deactivated. Please contact Samradhi Classes for help." };
  }

  if (profile && profile.role === "student" && profile.approved === false) {
    await supabase.auth.signOut();
    return {
      error: "आपका अकाउंट अभी activate नहीं हुआ है। नीचे WhatsApp बटन दबाकर मैसेज भेजें, अकाउंट जल्दी activate कर दिया जाएगा। (Your account is waiting for activation: send us one WhatsApp message.)",
      whatsapp: true,
      whatsappHref: activateWhatsAppHref({ name: profile.full_name, email, phone: profile.phone }),
    };
  }

  const role = profile?.is_active && profile.approved !== false && (profile.role === "admin" || profile.role === "student")
    ? profile.role
    : null;
  // getClaims() must never take the whole sign-in down with it: a bad response from Supabase's claims endpoint
  // (seen in production as a crash on this exact request, 502 from the app server, only for accounts with an
  // enrolled MFA factor -- i.e. admins) should fall back to "not yet AAL2-verified" rather than throw, same as a
  // genuinely unverified session. The MFA/security-settings flow this falls back to still gates /admin either way.
  let currentLevel: "aal1" | "aal2" | null = null;
  try {
    const { data: verifiedToken } = await supabase.auth.getClaims(signInData.session?.access_token);
    currentLevel = verifiedToken?.claims.aal === "aal2" ? "aal2" : verifiedToken?.claims.aal === "aal1" ? "aal1" : null;
  } catch (claimsError) {
    console.error("getClaims failed during sign-in; treating as not AAL2-verified", claimsError);
  }

  // One active session per student at a time: signing in here logs the account out everywhere
  // else, straight away -- no warning and no second sign-in. Supabase's own signOut({ scope:
  // "others" }) revokes every other session for this account and keeps this one; the old device's
  // next request fails getUser() in proxy.ts and lands on the login page. A failure here never
  // blocks the sign-in. Admin logins are untouched -- an admin legitimately works from more than
  // one device/browser.
  if (role === "student") {
    const { error: othersError } = await supabase.auth.signOut({ scope: "others" });
    if (othersError) console.error("Could not sign the student out of other devices", othersError);
  }

  const decision = decideSignInDestination(loginKind, role, currentLevel);

  if (decision.type === "deny-admin") {
    await supabase.auth.signOut();
    return { error: "This account does not have administrator access." };
  }
  revalidatePath("/", "layout");
  redirect(decision.destination);
}

export async function signUp(_: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  // A WhatsApp number is required (15 Dec 2026: 16 of 52 new students gave none, so the owner could not reach them).
  // Saved as the 10-digit number: "+91 98765-43210" / "098765 43210" -> "9876543210".
  const phone = String(formData.get("phone") ?? "").replace(/\D/g, "").replace(/^(?:91|0)(?=\d{10}$)/, "");
  const { email, password } = getCredentials(formData);

  if (fullName.length < 2) return { error: "Enter your full name." };
  if (!email || password.length < 8) return { error: "Use a valid email and a password of at least 8 characters." };
  if (!/^[6-9]\d{9}$/.test(phone)) return { error: "Enter your 10-digit WhatsApp mobile number (अपना 10 अंकों का WhatsApp नंबर लिखें)." };

  const supabase = await createClient();
  const origin = (await import("next/headers")).headers().then((headers) => headers.get("origin"));
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, phone },
      emailRedirectTo: `${(await origin) ?? "http://localhost:3000"}/auth/callback`,
    },
  });

  if (error) return { error: error.message };
  // New profiles default to unapproved (see the admin-approval migration), so
  // sign-in is blocked either way. If Supabase's own email-confirmation
  // setting happens to be off, signUp() would otherwise hand back an active
  // session immediately -- sign that straight back out so the account still
  // waits for an admin to approve it before anyone can use it.
  if (data.session) {
    await supabase.auth.signOut();
  }
  (await (await import("next/headers")).cookies()).set(SIGNUP_WHO_COOKIE, JSON.stringify({ name: fullName.slice(0, 80), email, phone }), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60, path: "/signup" });
  redirect("/signup/pending-approval");
}

// A tap on a "WhatsApp to activate" button (time and page only; migration 202612151500). Never fails the button.
export async function recordWhatsAppTap(source: "signup" | "login") {
  if (source !== "signup" && source !== "login") return;
  const supabase = await createClient();
  await supabase.rpc("record_signup_whatsapp_tap", { p_source: source });
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

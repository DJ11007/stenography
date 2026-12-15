// The WhatsApp message a new student sends to have their account activated. It names the student, so the owner can
// find the account in Admin > Students straight away (before 15 Dec 2026 it was a fixed English line with no name).
export const SUPPORT_WHATSAPP_NUMBER = "917014371324";
export const SUPPORT_PHONE_DISPLAY = "7014371324";
// Who just signed up, for the "Account created" page's ready WhatsApp message (an hour, this browser only).
export const SIGNUP_WHO_COOKIE = "sc_signup_who";

export function activateWhatsAppHref(who: { name?: string | null; email?: string | null; phone?: string | null }) {
  const lines = [
    "नमस्ते सर 🙏 मैंने Samradhi Classes (sctyping.com) पर अकाउंट बनाया है, कृपया इसे activate कर दीजिए।",
    who.name ? `नाम: ${who.name}` : "",
    who.email ? `Email: ${who.email}` : "",
    who.phone ? `Mobile: ${who.phone}` : "",
  ].filter(Boolean);
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

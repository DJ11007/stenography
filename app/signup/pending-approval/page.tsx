import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { AuthShell } from "../../_components/auth-shell";
import { WhatsAppActivateButton } from "../../_components/whatsapp-activate-button";
import { activateWhatsAppHref, SIGNUP_WHO_COOKIE, SUPPORT_PHONE_DISPLAY, SUPPORT_WHATSAPP_NUMBER } from "@/lib/whatsapp-activate";

// After sign-up. Rebuilt 15 Dec 2026 (owner: new students were not sending the WhatsApp message): Hindi first, the
// WhatsApp step shown as the one step left, what the student gets, the teacher's photo, and a ready message that names
// the student so they only press Send.
const BENEFITS = [
  ["⌨️", "Hindi & English Typing Test", "RSMSSB LDC, High Court, SSC pattern"],
  ["📝", "Word & Excel Efficiency Test", "Exam जैसे पेपर, हर प्रश्न के marks"],
  ["🏆", "Live Exam", "सभी छात्रों के साथ rank और result"],
  ["🎧", "Stenography Dictation", "Hindi & English"],
] as const;

function readWho(raw: string | undefined) {
  try {
    const who = JSON.parse(raw ?? "") as { name?: unknown; email?: unknown; phone?: unknown };
    const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim().slice(0, 120) : null);
    return { name: text(who.name), email: text(who.email), phone: text(who.phone) };
  } catch {
    return { name: null, email: null, phone: null };
  }
}

export default async function SignupPendingApprovalPage() {
  const who = readWho((await cookies()).get(SIGNUP_WHO_COOKIE)?.value);
  const href = activateWhatsAppHref(who);
  const firstName = who.name?.split(/\s+/)[0];
  return (
    <AuthShell title={firstName ? `✅ ${firstName}, अकाउंट बन गया!` : "✅ अकाउंट बन गया!"} subtitle="Account created — बस 1 काम बाकी है">
      <div className="mt-6 space-y-5">
        <ol className="grid grid-cols-2 gap-2 text-center text-xs font-bold">
          <li className="rounded-lg bg-green-50 px-2 py-2 text-green-800">✔ Step 1<br />अकाउंट बनाया</li>
          <li className="rounded-lg bg-amber-100 px-2 py-2 text-amber-900 ring-2 ring-amber-400">👉 Step 2<br />WhatsApp पर मैसेज भेजें</li>
        </ol>

        <div className="rounded-xl border-2 border-green-500 bg-green-50 p-4 text-center">
          <p className="text-base font-black text-slate-900">अकाउंट activate करने के लिए नीचे बटन दबाकर WhatsApp पर मैसेज भेजें</p>
          <p className="mt-1 text-sm text-slate-600">मैसेज पहले से लिखा हुआ है — बस <b>Send</b> दबाएँ। मैसेज मिलते ही अकाउंट activate कर दिया जाएगा।</p>
          <WhatsAppActivateButton href={href} source="signup"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-4 text-lg font-black text-white shadow-lg transition hover:bg-[#1ebe57]">
            <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 fill-current"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" /></svg>
            WhatsApp पर Activate करें
          </WhatsAppActivateButton>
          <p className="mt-2 text-xs text-slate-500">WhatsApp: {SUPPORT_PHONE_DISPLAY}</p>
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <Image src="/teacher-cutout.webp" alt="Samradhi Classes teacher" width={64} height={71} className="h-16 w-auto shrink-0 rounded-full bg-blue-100 object-contain" />
          <p className="text-sm text-slate-700">
            <b className="text-slate-900">Samradhi Classes, Jaipur</b><br />
            मैसेज सीधे आपके टीचर तक पहुँचता है — टेस्ट, सिलेबस या फीस से जुड़ा कोई भी सवाल भी पूछ सकते हैं।
          </p>
        </div>

        <div>
          <p className="text-sm font-black text-slate-900">Activate होते ही आपको मिलेगा:</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {BENEFITS.map(([icon, title, note]) => (
              <li key={title} className="flex gap-2 rounded-lg border border-slate-200 p-2.5 text-sm">
                <span aria-hidden className="text-lg">{icon}</span>
                <span><b className="block text-slate-900">{title}</b><span className="text-xs text-slate-500">{note}</span></span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-center text-xs font-bold text-blue-800">🎉 हमारे छात्र Rajasthan High Court LDC और सरकारी विभागों में चयनित हुए हैं</p>
        </div>

        <div className="flex flex-col items-center gap-2 border-t border-slate-200 pt-4 text-sm text-slate-600">
          <a href={`tel:+${SUPPORT_WHATSAPP_NUMBER}`} className="font-semibold text-blue-700">WhatsApp नहीं है? Call करें: <span className="font-black">{SUPPORT_PHONE_DISPLAY}</span></a>
          <p>Already activated? <Link href="/login" className="font-semibold text-blue-700">Sign in</Link></p>
        </div>
      </div>
    </AuthShell>
  );
}

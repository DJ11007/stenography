import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { AuthShell } from "../../_components/auth-shell";
import { WhatsAppActivateButton } from "../../_components/whatsapp-activate-button";
import { activateWhatsAppHref, SIGNUP_WHO_COOKIE, SUPPORT_PHONE_DISPLAY, SUPPORT_WHATSAPP_NUMBER } from "@/lib/whatsapp-activate";
import { getHomePublicData } from "@/lib/home-public-cache";
import { getSuccessStories } from "@/lib/success-stories";
import { BenefitTicker, FloatingReviews, LatestToppers, ReviewStrip, SelectedStudentsStrip } from "@/app/_components/auth-showcase";

// After sign-up. Rebuilt 15 Dec 2026 (owner: new students were not sending the WhatsApp message), then made short and
// moving (owner: "very long ... show results and selected students' photos in running images"): the WhatsApp step on
// top with a ready message naming the student, then a running strip of selected students, one rotating line of what
// they get, and the latest live exam's toppers (the home page's one-minute cache, no extra database load). Big screens:
// two columns (owner: "very portrait"), and the reviews float across the background. Students come from
// Admin > Selected students (lib/success-stories.ts), so new selections appear here without a code change.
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
  const [{ liveExamRankers }, stories] = await Promise.all([getHomePublicData().catch(() => ({ liveExamRankers: [] })), getSuccessStories()]);
  const firstName = who.name?.split(/\s+/)[0];
  return (
    <AuthShell title={firstName ? `✅ ${firstName}, अकाउंट बन गया!` : "✅ अकाउंट बन गया!"} subtitle="✔ Step 1 पूरा — बस 1 काम बाकी है" wide backdrop={<FloatingReviews stories={stories} />}>
      <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-x-6">
        {/* Phones: WhatsApp step, then photos and reviews, then the rest. Big screens: WhatsApp and the rest on the left. */}
        <div className="lg:col-start-1 lg:row-start-1">
        <div className="rounded-xl border-2 border-green-500 bg-green-50 p-4">
          <div className="flex items-center gap-3">
            <Image src="/teacher-cutout.webp" alt="Samradhi Classes teacher" width={56} height={62} className="h-14 w-14 shrink-0 rounded-full bg-blue-100 object-contain object-bottom ring-2 ring-green-500" />
            <p className="text-left text-sm text-slate-700">
              <b className="block text-base text-slate-900">👉 Step 2: WhatsApp पर मैसेज भेजें</b>
              मैसेज पहले से लिखा है — बस <b>Send</b> दबाएँ, अकाउंट activate हो जाएगा।
            </p>
          </div>
          <WhatsAppActivateButton href={href} source="signup"
            className="signup-pulse mt-3 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#25D366] px-4 py-3.5 text-base font-black sm:text-lg text-white shadow-lg transition hover:bg-[#1ebe57]">
            <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6 fill-current"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" /></svg>
            WhatsApp पर Activate करें
          </WhatsAppActivateButton>
        </div>
        </div>

        <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <SelectedStudentsStrip stories={stories} />
          <ReviewStrip stories={stories} />
        </div>

        <div className="space-y-4 lg:col-start-1 lg:row-start-2">
        <BenefitTicker />

        {liveExamRankers.length > 0 && <LatestToppers title={liveExamRankers[0].exam_title} rankers={liveExamRankers.filter((ranker) => ranker.exam_title === liveExamRankers[0].exam_title)} />}

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-slate-600">
          <a href={`tel:+${SUPPORT_WHATSAPP_NUMBER}`} className="font-semibold text-blue-700">📞 Call: <span className="font-black">{SUPPORT_PHONE_DISPLAY}</span></a>
          <span>Activated? <Link href="/login" className="font-semibold text-blue-700">Sign in</Link></span>
        </div>
        </div>
      </div>
    </AuthShell>
  );
}

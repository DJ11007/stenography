import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { AccessNavigation } from "./access-navigation";
import { BuyNowButton } from "./buy-now-button";
import { PILL_ICON, PillShine, pillClass } from "./header-pill";

// People icon (owner, 15 Dec 2026: the old chain-link icon was not understood on phones, where only the icon shows).
function ConnectIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden focusable={false} viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20a6 6 0 0 1 12 0" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M15.5 14.2A5 5 0 0 1 21 19" />
    </svg>
  );
}

export async function SiteHeader() {
  const user = await getCurrentUser();
  let account: { fullName: string; role: "student" | "admin" } | null = null;
  if (user) {
    const supabase = await createClient();
    const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).maybeSingle();
    if (profile?.role === "student" || profile?.role === "admin") {
      account = { fullName: profile.full_name?.trim() || "Student", role: profile.role };
    }
  }
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6">
        <Link href="/" className="group flex min-w-0 items-center gap-3 text-sm font-black tracking-wide text-blue-800 sm:text-base">
          <Image
            src="/samradhi-classes-logo.png"
            alt="Samradhi Classes logo"
            width={40}
            height={40}
            priority
            className="h-10 w-10 shrink-0 rounded-full object-contain transition-transform duration-300 group-hover:scale-110"
          />
          <span className="hidden whitespace-nowrap sm:block">SAMRADHI CLASSES</span>
        </Link>
        {/* One pill style for every button (header-pill.tsx). Phones: short labels / icon-only so the bar fits 360px. */}
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <Link href="/exams" className="hidden h-10 items-center rounded-full px-3 text-sm font-bold text-blue-700 transition-colors hover:bg-blue-50 whitespace-nowrap xl:inline-flex">
            All Exams
          </Link>
          <Link href="/typing" className="hidden h-10 items-center rounded-full px-3 text-sm font-bold text-blue-700 transition-colors hover:bg-blue-50 whitespace-nowrap 2xl:inline-flex">
            Typing Hub
          </Link>
          <Link href="/live-test" aria-label="Join Live Test" className={pillClass("live")}>
            <PillShine />
            <span className="relative flex h-2 w-2" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
            </span>
            <span className="lg:hidden">Live</span><span className="hidden lg:inline">Join Live Test</span>
          </Link>
          <Link href="/connect" aria-label="Connect" className={pillClass("connect", { iconOnlyOnPhone: true })}>
            <PillShine />
            <ConnectIcon className={PILL_ICON} />
            <span className="hidden lg:inline">Connect</span>
          </Link>
          <BuyNowButton />
          <AccessNavigation account={account} />
        </div>
      </div>
    </header>
  );
}

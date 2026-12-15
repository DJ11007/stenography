import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { PILL_ICON, PillShine, pillClass } from "./header-pill";

const supportNumber = "7014371324";

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      focusable={false}
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden focusable={false} viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

type Account = { fullName: string; role: "student" | "admin" } | null;

export function AccessNavigation({ account = null, dark = false }: { account?: Account; dark?: boolean }) {
  if (account) {
    const initials = account.fullName.split(/\s+/u).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ST";
    const dashboardHref = account.role === "admin" ? "/admin" : "/student";
    return (
      <details className="group relative">
        <summary
          aria-label="Open account menu"
          className={`flex h-9 cursor-pointer list-none items-center gap-2 rounded-full border p-1 pr-3 transition sm:h-10 ${dark ? "border-white/20 bg-white/10 hover:bg-white/15" : "border-slate-200 bg-slate-50 hover:bg-blue-50"}`}
        >
          <span className="flex h-7 w-7 items-center sm:h-8 sm:w-8 justify-center rounded-full bg-gradient-to-br from-cyan-300 to-violet-300 text-xs font-black text-blue-950 ring-2 ring-white/50">
            {initials}
          </span>
          <span className={`hidden max-w-28 truncate text-sm font-black sm:block ${dark ? "text-white" : "text-slate-800"}`}>{account.fullName}</span>
          <span aria-hidden="true" className="text-xs transition group-open:rotate-180">▾</span>
        </summary>
        <nav aria-label="Account menu" className="absolute right-0 z-[90] mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl">
          <Link href={dashboardHref} className="block rounded-lg px-3 py-2.5 text-sm font-bold hover:bg-blue-50 hover:text-blue-700">Dashboard</Link>
          {account.role === "student" && <Link href="/student/profile" className="block rounded-lg px-3 py-2.5 text-sm font-bold hover:bg-blue-50 hover:text-blue-700">My Profile</Link>}
          <Link href="/account/security" className="block rounded-lg px-3 py-2.5 text-sm font-bold hover:bg-blue-50 hover:text-blue-700">Security</Link>
          <form action={signOut} className="mt-1 border-t border-slate-100 pt-1">
            <button className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-black text-red-700 hover:bg-red-50">Sign out</button>
          </form>
        </nav>
      </details>
    );
  }

  // Signed out: Student Login (with a soft glow so a visitor sees it) and Call Now, the same pill style as the rest of
  // the header. Phones show both straight away (short label / icon only) instead of hiding them in a Menu.
  return (
    <nav aria-label="Account and support links" className="flex items-center gap-1 sm:gap-2">
      <Link href="/login" aria-label="Student Login" className={`${pillClass("login")} header-login-glow`}>
        <PillShine />
        <UserIcon className={PILL_ICON} />
        <span className="lg:hidden">Login</span><span className="hidden lg:inline">Student Login</span>
      </Link>
      <a href={`tel:+91${supportNumber}`} aria-label={`Call Now: ${supportNumber}`} className={pillClass("call", { iconOnlyOnPhone: true })}>
        <PillShine />
        <PhoneIcon className={PILL_ICON} />
        <span className="hidden lg:inline">Call Now</span>
      </a>
    </nav>
  );
}

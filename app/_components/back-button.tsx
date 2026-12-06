"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

// Icon-only, solid, high-contrast by design -- the previous pill-with-text
// version used a translucent/pale background (white/10 on dark headers,
// white/90 on light pages) that students reported as hard to notice. label
// still carries the real destination (e.g. "Admin panel", "Typing Hub") via
// title/aria-label, so hovering or a screen reader still gets that context;
// it's just never shown as visible text any more.
// fallbackHref: with no href the button goes back one page; when the page was opened directly (a shared link, a new
// tab) there is no page to go back to, so it opens fallbackHref instead.
export function BackButton({ href, label = "Back", dark = false, className = "", onNavigate, fallbackHref }: { href?: string; label?: string; dark?: boolean; className?: string; onNavigate?: (event: React.MouseEvent) => void; fallbackHref?: string }) {
  const router = useRouter();
  const base = "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm transition-transform hover:scale-105 active:scale-95";
  const theme = dark
    ? "bg-white text-slate-900 hover:bg-blue-50"
    : "bg-slate-900 text-white hover:bg-blue-700";
  const content = <ArrowIcon className="h-5 w-5" />;
  // onNavigate: a workspace mid-test ("Exit") needs a confirm() gate before
  // actually leaving -- called first, same shape/style as every other back
  // button on the site instead of that one spot alone keeping a bespoke
  // pill link.
  if (href) return <Link href={href} onClick={onNavigate} aria-label={label} title={label} className={`${base} ${theme} ${className}`}>{content}</Link>;
  const goBack = () => { if (fallbackHref && window.history.length <= 1) router.push(fallbackHref); else router.back(); };
  return <button type="button" onClick={goBack} aria-label={label} title={label} className={`${base} ${theme} ${className}`}>{content}</button>;
}

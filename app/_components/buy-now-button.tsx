import Link from "next/link";
import { PILL_ICON, PillShine, pillClass } from "./header-pill";

function TicketIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden focusable={false} viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.3a1.7 1.7 0 0 0 0 3.4V15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.3a1.7 1.7 0 0 0 0-3.4Z" />
      <path d="M9.5 7.2v9.6" strokeDasharray="1.8 2.2" />
    </svg>
  );
}

/** A distinct look from the site's usual blue accents on purpose -- this is
 * the one button whose whole job is to say "this is different, this is
 * where you buy something." Links straight to the /courses page (grouped
 * by category), rather than opening a modal, so it works the same from
 * any page and is shareable/bookmarkable on its own. */
export function BuyNowButton({ className = "" }: { className?: string }) {
  return (
    <Link href="/courses" aria-label="Buy Now" className={`${pillClass("buy")} ${className}`}>
      <PillShine />
      <TicketIcon className={PILL_ICON} />
      <span className="sm:hidden">Buy</span><span className="hidden sm:inline">Buy Now</span>
    </Link>
  );
}

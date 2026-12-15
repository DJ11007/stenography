"use client";

import { recordWhatsAppTap } from "@/app/auth/actions";

// The "send WhatsApp to activate" button. A tap is counted (time and page only) so Admin > Students can show how many
// new students reach WhatsApp; the count never delays or blocks opening WhatsApp.
export function WhatsAppActivateButton({ href, source, className, children }: { href: string; source: "signup" | "login"; className?: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={() => { void recordWhatsAppTap(source).catch(() => undefined); }}>
      {children}
    </a>
  );
}

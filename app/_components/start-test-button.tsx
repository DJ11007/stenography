"use client";
import { useFormStatus } from "react-dom";

// Start Test for the Word / Excel instructions forms. Locked while the server is starting the attempt: on slow lab
// networks students pressed it again and again, and every press made one more attempt (5 Dec 2026: 21 in 37 s).
export function StartTestButton({ disabled, className, describedBy }: { disabled: boolean; className: string; describedBy?: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={disabled || pending} aria-busy={pending} aria-describedby={describedBy} className={className}>
      {pending ? "Starting… please wait" : "Start Test"}
    </button>
  );
}

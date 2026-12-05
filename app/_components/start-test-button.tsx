"use client";
import { useFormStatus } from "react-dom";

// The Start button of a start form (Word / Excel instructions, Hybrid practice). Locked while the server is starting
// the attempt: on slow lab networks students pressed it again and again, and every press made one more attempt
// (5 Dec 2026: 21 in 37 s).
export function StartTestButton({ disabled = false, className, describedBy, label = "Start Test" }: { disabled?: boolean; className: string; describedBy?: string; label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={disabled || pending} aria-busy={pending} aria-describedby={describedBy} className={className}>
      {pending ? "Starting… please wait" : label}
    </button>
  );
}

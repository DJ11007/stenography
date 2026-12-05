"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// One Full Screen switch for every place a student practises (owner, 5 Dec 2026): the box (text + typing area)
// fills the whole screen, nothing else around it; Esc or the same button leaves it. A browser or app window that
// refuses real full screen gets the same box filling the whole window instead (as in Speed Booster).
export function useFullScreenBox<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  const [real, setReal] = useState(false);
  const [windowFill, setWindowFill] = useState(false);
  useEffect(() => {
    const onChange = () => { const on = document.fullscreenElement === ref.current && ref.current !== null; setReal(on); if (on) setWindowFill(false); };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  useEffect(() => {
    if (!windowFill) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setWindowFill(false); };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; };
  }, [windowFill]);
  const toggle = useCallback(() => {
    if (windowFill) { setWindowFill(false); return; }
    if (document.fullscreenElement) { void document.exitFullscreen(); return; }
    const box = ref.current;
    if (!box?.requestFullscreen) { setWindowFill(true); return; }
    box.requestFullscreen().catch(() => setWindowFill(true));
    window.setTimeout(() => { if (!document.fullscreenElement) setWindowFill(true); }, 500);
  }, [windowFill]);
  const isFull = real || windowFill;
  // Classes for the box itself: while full, it scrolls on its own over a plain background.
  const boxClass = real ? "h-full overflow-y-auto bg-slate-100 p-4 sm:p-6" : windowFill ? "fixed inset-0 z-[60] overflow-y-auto bg-slate-100 p-4 sm:p-6" : "";
  return { ref, isFull, toggle, boxClass };
}

export function FullScreenButton({ isFull, onToggle, className = "" }: { isFull: boolean; onToggle: () => void; className?: string }) {
  return <button type="button" onClick={onToggle} aria-pressed={isFull} title={isFull ? "Exit full screen (Esc)" : "Full screen"}
    className={`inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-black text-white hover:bg-slate-900 ${className}`}>
    <span aria-hidden="true">{isFull ? "⤡" : "⛶"}</span>{isFull ? "Exit Full Screen" : "Full Screen"}
  </button>;
}

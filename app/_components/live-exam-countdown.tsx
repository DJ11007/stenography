"use client";

import { useEffect, useState } from "react";

// "Closes in 18 h 20 m" on the running live exam (home page). Updates every 30 seconds.
export function LiveExamCountdown({ endsAt }: { endsAt: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  if (now === null) return null;
  const minutes = Math.max(0, Math.floor((Date.parse(endsAt) - now) / 60_000));
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-900">
      ⏳ Closes in {hours ? `${hours} h ` : ""}{minutes % 60} m
    </span>
  );
}

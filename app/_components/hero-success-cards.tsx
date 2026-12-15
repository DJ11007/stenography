"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export type HeroCard = { key: string; icon: string; title: string; line: string; photo?: string };

// Right side of the home hero: real selections and toppers, one card after another (three visible, the newest at
// the top); phones and tablets show one card at a time (count={1}).
export function HeroSuccessCards({ cards, count = 3 }: { cards: HeroCard[]; count?: number }) {
  const [start, setStart] = useState(0);
  useEffect(() => {
    if (cards.length <= count) return;
    const timer = window.setInterval(() => setStart((value) => (value + 1) % cards.length), 3500);
    return () => window.clearInterval(timer);
  }, [cards.length, count]);
  if (!cards.length) return null;
  const shown = Array.from({ length: Math.min(count, cards.length) }, (_, index) => cards[(start + index) % cards.length]);
  return (
    <div className="space-y-3" aria-live="polite">
      {shown.map((card, index) => (
        <div key={`${card.key}-${start}`} className="hero-card-in flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 p-3 text-left shadow-lg backdrop-blur-md" style={{ animationDelay: `${index * 90}ms`, opacity: 1 - index * 0.18 }}>
          {card.photo
            ? <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ring-amber-300"><Image src={card.photo} alt="" fill sizes="44px" unoptimized={!card.photo.startsWith("/")} className="object-cover object-top" /></span>
            : <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400/90 text-xl">{card.icon}</span>}
          <span className="min-w-0">
            <span className="block truncate text-sm font-black text-white">{card.icon} {card.title}</span>
            <span className="block truncate text-xs text-blue-100">{card.line}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

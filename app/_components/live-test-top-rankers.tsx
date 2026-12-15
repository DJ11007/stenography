"use client";

import { useState } from "react";
import type { LiveTestTopRanker, TopRankersByPeriod } from "@/lib/live-test-results-server";
import { displayName } from "@/lib/display-name";

const PERIODS: { id: keyof TopRankersByPeriod; label: string }[] = [
  { id: "day", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
  { id: "all", label: "All-time" },
];

const CROWN = ["🥇", "🥈", "🥉"];
// Same gold/silver/bronze gradient values as lib/game-rooms.ts's
// gameRoomPodiumTone (the WordTris/Speed Race live-classroom-race
// podium) -- copied rather than imported, since that's a different
// domain/table, purely for visual consistency between the two podiums
// this app now has.
const TONE = [
  "from-amber-400 to-yellow-500 text-amber-950",
  "from-slate-300 to-slate-400 text-slate-900",
  "from-orange-400 to-amber-600 text-orange-950",
];

const PERIOD_PHRASE: Record<keyof TopRankersByPeriod, string> = { day: "today", week: "this week", month: "this month", all: "yet" };
// Phones and tablets show the top 5 with "Show top 10"; laptops show all 10 beside the success-story card
// (owner, 15 Dec 2026: the section was about 3 phone screens long).
const SHORT_LIST = 5;

function Podium({ language, rankers, period, expanded, className = "" }: { language: string; rankers: LiveTestTopRanker[]; period: keyof TopRankersByPeriod; expanded: boolean; className?: string }) {
  return (
    <div className={`flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">{language}</h3>
      {rankers.length ? (
        <div className="mt-3 space-y-2">
          {rankers.map((r, i) => (
            <div key={r.student_id} className={`${i >= SHORT_LIST && !expanded ? "hidden lg:flex" : "flex"} items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13px] ${i < 3 ? `bg-gradient-to-r ${TONE[i]}` : "bg-slate-50 text-slate-700"}`}>
              {/* min-w-0 lets a long name shrink and truncate instead of widening the card. */}
              <span className="flex min-w-0 flex-1 items-center gap-2 font-black">
                {i < 3 ? (
                  <span aria-hidden="true">{CROWN[i]}</span>
                ) : (
                  <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[11px] text-slate-600">{i + 1}</span>
                )}
                <span className="truncate" title={displayName(r.student_name)}>{displayName(r.student_name)}</span>
              </span>
              <strong className="shrink-0">{Number(r.net_wpm).toFixed(1)} <span className="text-[10px] font-black opacity-70">WPM</span></strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-2.5 text-sm text-slate-500">No published {language} results {PERIOD_PHRASE[period]}.</p>
      )}
    </div>
  );
}

// Home page Top Rankers: Hindi and English live-test leaderboards (net WPM, top 10 each) for Today / This Week /
// This Month / All-time. All four periods come from the server, so switching is instant. Phones pick one language
// at a time; the names show in Title Case (display only).
export function LiveTestTopRankers({ english, hindi }: { english: TopRankersByPeriod; hindi: TopRankersByPeriod }) {
  const [period, setPeriod] = useState<keyof TopRankersByPeriod>("all");
  const [language, setLanguage] = useState<"Hindi" | "English">("Hindi");
  const [expanded, setExpanded] = useState(false);
  const longest = Math.max(hindi[period].length, english[period].length);
  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex gap-1.5 rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Leaderboard period">
        {PERIODS.map(({ id, label }) => (
          <button key={id} type="button" role="tab" aria-selected={period === id} onClick={() => setPeriod(id)} className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-black transition ${period === id ? "bg-white text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
            {label}
          </button>
        ))}
      </div>
      {/* Phones: one language at a time. */}
      <div className="mb-3 grid grid-cols-2 gap-2 sm:hidden" role="tablist" aria-label="Language">
        {(["Hindi", "English"] as const).map((name) => (
          <button key={name} type="button" role="tab" aria-selected={language === name} onClick={() => setLanguage(name)} className={`rounded-xl border-2 py-2 text-sm font-black transition ${language === name ? "border-blue-700 bg-blue-700 text-white" : "border-slate-200 bg-white text-slate-600"}`}>
            {name}
          </button>
        ))}
      </div>
      <div className="grid flex-1 gap-4 sm:grid-cols-2">
        <Podium language="Hindi" rankers={hindi[period]} period={period} expanded={expanded} className={language === "Hindi" ? "" : "hidden sm:flex"} />
        <Podium language="English" rankers={english[period]} period={period} expanded={expanded} className={language === "English" ? "" : "hidden sm:flex"} />
      </div>
      {longest > SHORT_LIST && (
        <button type="button" onClick={() => setExpanded((value) => !value)} className="mt-3 rounded-xl border border-dashed border-slate-300 py-2 text-sm font-black text-slate-700 hover:bg-slate-50 lg:hidden">
          {expanded ? "Show top 5 ▴" : "Show top 10 ▾"}
        </button>
      )}
    </div>
  );
}

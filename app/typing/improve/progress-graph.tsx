"use client";

import { useState } from "react";
import type { JourneyReport } from "@/lib/student-journey";

// The graph at the end of My Improvement Plan (owner, 6 Dec 2026): week by week since joining, the median net speed
// and accuracy of each section (Typing English / Hindi, and Stenography for steno students). One measure per chart
// (never two y-scales), one fixed colour per section, a legend plus a label at each line's end, and hover for the
// numbers of a week. The tables above hold the same numbers in words.

const COLORS: Record<string, string> = { "typing-English": "#257de0", "typing-Hindi": "#f47230", "steno-English": "#00b894", "steno-Hindi": "#f2a600" };
const LABELS: Record<string, string> = { "typing-English": "Typing English", "typing-Hindi": "Typing Hindi", "steno-English": "Steno English", "steno-Hindi": "Steno Hindi" };
const shortWeek = (week: string) => new Date(`${week}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

function niceMax(value: number) {
  const step = value <= 20 ? 5 : value <= 60 ? 10 : value <= 150 ? 25 : 50;
  return Math.max(step, Math.ceil(value / step) * step);
}

function Chart({ title, hindi, unit, weeks, keys, pick, fixedMin }: {
  title: string; hindi: string; unit: string; weeks: JourneyReport["weeks"]; keys: string[];
  pick: (point: JourneyReport["weeks"][number]["series"][string] | undefined) => number | null; fixedMin?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 240, left = 44, right = 112, top = 14, bottom = 28;
  const values = weeks.flatMap((week) => keys.map((key) => pick(week.series[key]))).filter((value): value is number => value !== null);
  if (!values.length) return null;
  const min = fixedMin !== undefined ? Math.min(fixedMin, Math.floor(Math.min(...values) / 10) * 10) : 0;
  const max = fixedMin !== undefined ? 100 : niceMax(Math.max(...values));
  const x = (index: number) => left + (weeks.length === 1 ? (W - left - right) / 2 : (index * (W - left - right)) / (weeks.length - 1));
  const y = (value: number) => top + (1 - (value - min) / (max - min || 1)) * (H - top - bottom);
  // Round tick values: steps of 10 (or 20 on a tall accuracy scale), else quarters of the speed scale.
  const tickStep = fixedMin !== undefined ? ((max - min) / 10 > 6 ? 20 : 10) : (max - min) / 4;
  const ticks = Array.from({ length: Math.round((max - min) / tickStep) + 1 }, (_, index) => min + tickStep * index);
  const labelEvery = Math.max(1, Math.ceil(weeks.length / 8));
  const lastPoint = (key: string) => { for (let index = weeks.length - 1; index >= 0; index -= 1) { const value = pick(weeks[index].series[key]); if (value !== null) return { index, value }; } return null; };
  // End labels, pushed apart so they never overlap.
  const ends = keys.map((key) => ({ key, point: lastPoint(key) })).filter((item) => item.point).map((item) => ({ ...item, labelY: y(item.point!.value) })).sort((a, b) => a.labelY - b.labelY);
  for (let index = 1; index < ends.length; index += 1) ends[index].labelY = Math.max(ends[index].labelY, ends[index - 1].labelY + 15);

  const onMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * W;
    let best = 0;
    weeks.forEach((_, index) => { if (Math.abs(x(index) - px) < Math.abs(x(best) - px)) best = index; });
    setHover(best);
  };
  const hovered = hover !== null ? weeks[hover] : null;

  return <figure className="min-w-0">
    <figcaption className="text-sm font-black text-slate-900">{title} <span className="text-xs font-bold text-slate-500">/ {hindi}</span></figcaption>
    <div className="relative mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${title}, week by week`} onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {ticks.map((tick) => <g key={tick}>
          <line x1={left} x2={W - right} y1={y(tick)} y2={y(tick)} stroke="#e2e8f0" strokeWidth={1} />
          <text x={left - 6} y={y(tick) + 4} textAnchor="end" fontSize={11} fill="#64748b">{Math.round(tick)}</text>
        </g>)}
        {weeks.map((week, index) => index % labelEvery === 0 && <text key={week.week} x={x(index)} y={H - 8} textAnchor="middle" fontSize={11} fill="#64748b">{shortWeek(week.week)}</text>)}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={top} y2={H - bottom} stroke="#94a3b8" strokeWidth={1} strokeDasharray="3 3" />}
        {keys.map((key) => {
          // A week with no test of this section leaves a gap in its line.
          const segments: string[] = [];
          let current = "";
          weeks.forEach((week, index) => {
            const value = pick(week.series[key]);
            if (value === null) { if (current) segments.push(current); current = ""; return; }
            current += `${current ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`;
          });
          if (current) segments.push(current);
          return <g key={key}>
            {segments.map((path, index) => <path key={index} d={path} fill="none" stroke={COLORS[key]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />)}
            {weeks.map((week, index) => { const value = pick(week.series[key]); return value === null ? null : <circle key={week.week} cx={x(index)} cy={y(value)} r={hover === index ? 5 : 3.5} fill={COLORS[key]} stroke="#fff" strokeWidth={2} />; })}
          </g>;
        })}
        {ends.map((item) => <text key={item.key} x={W - right + 8} y={item.labelY + 4} fontSize={11} fontWeight={700} fill="#334155">{LABELS[item.key]} {item.point!.value}</text>)}
      </svg>
      {hovered && hover !== null && <div className="pointer-events-none absolute top-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg" style={{ left: `${Math.min(70, (x(hover) / W) * 100)}%` }}>
        <p className="font-black text-slate-900">Week of {shortWeek(hovered.week)}</p>
        {keys.map((key) => { const point = hovered.series[key]; const value = pick(point); return <p key={key} className="flex items-center gap-1.5 text-slate-700">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: COLORS[key] }} />{LABELS[key]}: <strong>{value === null ? "no test" : `${value}${unit}`}</strong>{point?.tests ? <span className="text-slate-500">({point.tests} test{point.tests === 1 ? "" : "s"})</span> : null}
        </p>; })}
      </div>}
    </div>
  </figure>;
}

export function ProgressGraph({ report, showSteno }: { report: JourneyReport | null; showSteno: boolean }) {
  if (!report || report.weeks.length === 0) return null;
  const keys = report.tracks.map((track) => track.key).filter((key) => showSteno || !key.startsWith("steno"));
  if (!keys.length) return null;
  return <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
    <h2 className="text-lg font-black text-slate-950">My progress graph <span className="text-sm font-bold text-slate-500">/ प्रगति ग्राफ़</span></h2>
    <p className="mt-1 text-sm text-slate-600">Week by week since you joined: the middle (median) result of each week, so one odd test doesn&apos;t make a spike. Point at a week to see its numbers.</p>
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-slate-700" aria-label="Legend">
      {keys.map((key) => <span key={key} className="inline-flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS[key] }} />{LABELS[key]}</span>)}
    </div>
    <div className="mt-4 grid gap-6 xl:grid-cols-2">
      <Chart title="Net speed (WPM)" hindi="नेट स्पीड" unit=" wpm" weeks={report.weeks} keys={keys} pick={(point) => point?.net ?? null} />
      <Chart title="Accuracy (%)" hindi="शुद्धता" unit="%" weeks={report.weeks} keys={keys} pick={(point) => point?.accuracy ?? null} fixedMin={60} />
    </div>
  </section>;
}

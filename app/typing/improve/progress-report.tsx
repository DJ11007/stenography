import type { JourneyReport } from "@/lib/student-journey";

// "My progress since joining" (owner, 6 Dec 2026): data from lib/student-journey.ts.
const longDate = (value: string) => new Date(value.length === 10 ? `${value}T12:00:00+05:30` : value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function Change({ from, to, unit, better = "up" }: { from: number | null; to: number | null; unit: string; better?: "up" | "down" }) {
  if (from === null || to === null) return <span className="text-slate-400">-</span>;
  const diff = Math.round((to - from) * 10) / 10;
  const good = better === "up" ? diff > 0 : diff < 0;
  return <span className="whitespace-nowrap">
    {from}{unit} → <strong>{to}{unit}</strong>{" "}
    {diff !== 0 && <span className={`text-xs font-black ${good ? "text-green-700" : "text-red-700"}`}>{diff > 0 ? "▲" : "▼"} {Math.abs(diff)}{unit}</span>}
  </span>;
}

// showSteno: steno rows and counts only for steno students (owner, 6 Dec 2026).
export function ProgressReport({ report, studentView = true, showSteno = true }: { report: JourneyReport | null; studentView?: boolean; showSteno?: boolean }) {
  if (!report) return null;
  const steno = showSteno ? report.totals.steno : 0;
  const tracks = report.tracks.filter((track) => showSteno || !track.key.startsWith("steno"));
  const totalTests = report.totals.typing + steno + report.totals.word + report.totals.excel;
  const practisedShare = Math.round((report.activeDays / report.daysSinceJoining) * 100);
  const daysAway = report.daysSinceLastPractice;
  const stat = (label: string, value: string | number, note?: string) => <div className="rounded-xl bg-slate-50 p-3">
    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-1 text-2xl font-black text-slate-950">{value}</p>
    {note && <p className="text-xs text-slate-500">{note}</p>}
  </div>;

  return <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
    <h2 className="text-lg font-black text-slate-950">{studentView ? "My progress since joining" : "Progress since joining"} <span className="text-sm font-bold text-slate-500">/ शुरू से अब तक की प्रगति</span></h2>
    <p className="mt-1 text-sm text-slate-600">
      Joined on <strong>{longDate(report.joinedAt)}</strong> · {report.daysSinceJoining} day{report.daysSinceJoining === 1 ? "" : "s"} ago
      {report.lastPractised ? <> · last practice <strong>{daysAway === 0 ? "today" : daysAway === 1 ? "yesterday" : longDate(report.lastPractised)}</strong></> : <> · no test yet</>}
    </p>

    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stat("Days practised", report.activeDays, `${practisedShare}% of days since joining`)}
      {stat("Current streak", `${report.currentStreak} day${report.currentStreak === 1 ? "" : "s"}`, `Longest: ${report.longestStreak} day${report.longestStreak === 1 ? "" : "s"}`)}
      {stat("Tests taken", totalTests, [report.totals.typing && `${report.totals.typing} typing`, steno && `${steno} steno`, report.totals.word && `${report.totals.word} Word`, report.totals.excel && `${report.totals.excel} Excel`].filter(Boolean).join(" · ") || "Start with any test")}
      {stat("Tests per practice day", report.activeDays ? Math.round((totalTests / report.activeDays) * 10) / 10 : 0)}
    </div>

    <div className="mt-4">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Last 30 days</p>
      <div className="mt-1 flex gap-1" role="img" aria-label={`Practised on ${report.last30.filter((day) => day.tests).length} of the last 30 days`}>
        {report.last30.map((day) => <span key={day.day} title={`${longDate(day.day)}: ${day.tests} test${day.tests === 1 ? "" : "s"}`}
          className={`h-6 flex-1 rounded ${day.tests === 0 ? "bg-slate-200" : day.tests < 3 ? "bg-green-300" : day.tests < 6 ? "bg-green-500" : "bg-green-700"}`} />)}
      </div>
      <p className="mt-1 flex justify-between text-xs text-slate-500"><span>{longDate(report.last30[0].day)}</span><span>Today</span></p>
    </div>

    {(tracks.length > 0 || report.efficiency.length > 0) && <div className="mt-5 overflow-x-auto">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">First tests → latest tests (average of 3)</p>
      <table className="mt-2 w-full min-w-[560px] text-left text-sm">
        <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="py-2 pr-3">Section</th><th className="pr-3">Tests</th><th className="pr-3">Net speed</th><th className="pr-3">Accuracy / marks</th><th>Best</th></tr></thead>
        <tbody>
          {tracks.map((track) => <tr key={track.key} className="border-b last:border-0">
            <td className="py-2 pr-3 font-bold">{track.label}</td><td className="pr-3">{track.tests}</td>
            <td className="pr-3"><Change from={track.firstNet} to={track.latestNet} unit=" wpm" /></td>
            <td className="pr-3"><Change from={track.firstAccuracy} to={track.latestAccuracy} unit="%" /></td>
            <td>{track.bestNet !== null ? `${track.bestNet} wpm` : "-"}</td>
          </tr>)}
          {report.efficiency.map((item) => <tr key={item.label} className="border-b last:border-0">
            <td className="py-2 pr-3 font-bold">{item.label} efficiency</td><td className="pr-3">{item.tests} <span className="text-xs text-slate-500">({item.passed} passed)</span></td>
            <td className="pr-3 text-slate-400">-</td>
            <td className="pr-3"><Change from={item.firstPercent} to={item.latestPercent} unit="%" /></td>
            <td>{item.bestPercent !== null ? `${item.bestPercent}%` : "-"}</td>
          </tr>)}
        </tbody>
      </table>
    </div>}

    <div className="mt-5 overflow-x-auto">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Month by month</p>
      <table className="mt-2 w-full min-w-[640px] text-left text-sm">
        <thead><tr className="border-b text-xs uppercase text-slate-500"><th className="py-2 pr-3">Month</th><th className="pr-3">Days practised</th><th className="pr-3">Typing</th>{showSteno && <th className="pr-3">Steno</th>}<th className="pr-3">Word / Excel</th><th className="pr-3">Avg net speed</th><th className="pr-3">Avg accuracy</th><th>Avg Word/Excel marks</th></tr></thead>
        <tbody>{report.months.map((month) => <tr key={month.key} className={`border-b last:border-0 ${month.activeDays === 0 ? "text-slate-400" : ""}`}>
          <td className="py-2 pr-3 font-bold">{month.label}</td><td className="pr-3">{month.activeDays}</td><td className="pr-3">{month.typing}</td>{showSteno && <td className="pr-3">{month.steno}</td>}<td className="pr-3">{month.efficiency}</td>
          <td className="pr-3">{month.avgNet !== null ? `${month.avgNet} wpm` : "-"}</td><td className="pr-3">{month.avgAccuracy !== null ? `${month.avgAccuracy}%` : "-"}</td><td>{month.avgEfficiency !== null ? `${month.avgEfficiency}%` : "-"}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="mt-3 text-xs text-slate-500">Counts tests taken on sctyping.com. Practice done offline in the SCTyping app stays on that computer and is not included.</p>
  </section>;
}

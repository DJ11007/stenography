import { sessionUser } from "@/lib/auth";
import "server-only";
import { createClient } from "@/lib/supabase/server";

// "My progress since joining" (owner, 6 Dec 2026): the student's record from the day the account was created until
// today -- days practised, streaks, tests by section, first results vs latest results, and month by month. Shown on
// My Improvement Plan (/typing/improve) and on the admin's copy of it (/admin/students/[id]/plan).
// Reads only small parts of each saved result (date, mode, language, net WPM, accuracy, Word/Excel percentage).
// Practice done offline in the SCTyping app stays on that PC and is not counted here.

type Track = { key: string; label: string; tests: number; firstNet: number | null; firstAccuracy: number | null; latestNet: number | null; latestAccuracy: number | null; bestNet: number | null };
type Month = { key: string; label: string; activeDays: number; typing: number; steno: number; efficiency: number; avgNet: number | null; avgAccuracy: number | null; avgEfficiency: number | null };
export type JourneyReport = {
  joinedAt: string;
  daysSinceJoining: number;
  activeDays: number;
  lastPractised: string | null;
  daysSinceLastPractice: number | null;
  currentStreak: number;
  longestStreak: number;
  totals: { typing: number; steno: number; word: number; excel: number };
  tracks: Track[];
  efficiency: { label: string; tests: number; firstPercent: number | null; latestPercent: number | null; bestPercent: number | null; passed: number }[];
  months: Month[];
  last30: { day: string; tests: number }[];
  /** Week by week since joining (the graph at the end of My Improvement Plan): the median net speed and accuracy of
   *  each section's tests that week (a median, so one odd test doesn't make a spike). */
  weeks: { week: string; series: Record<string, { net: number | null; accuracy: number | null; tests: number }> }[];
};

type TypingRow = { submitted_at: string; mode: string | null; language: string | null; net: string | number | null; accuracy: string | number | null; fullNet: string | number | null; fullAccuracy: string | number | null; elapsed: string | number | null };
// A test stopped within its first minute (owner, 7 Dec 2026: a 34-second Hindi test showed as 706 WPM and pushed the
// "latest" Hindi speed to 259.7 WPM) still counts as a test taken, but not for speed and accuracy.
const MIN_SECONDS_FOR_SPEED = 60;
type EfficiencyRow = { submitted_at: string; percent: string | number | null; passed: string | boolean | null };

const num = (value: unknown) => (value === null || value === undefined || value === "" || Number.isNaN(Number(value)) ? null : Number(value));
const istDay = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
const average = (values: (number | null)[]) => {
  const list = values.filter((value): value is number => value !== null);
  return list.length ? Math.round((list.reduce((sum, value) => sum + value, 0) / list.length) * 10) / 10 : null;
};
const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
const SAMPLE = 3; // "first" and "latest" = the average of the first / last 3 tests, so one lucky or bad test does not decide it

async function allRows<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: unknown[] | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < 10_000; from += 1000) {
    const { data } = await fetchPage(from, from + 999);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

/** The signed-in student's report, or (studentId, admin pages only -- the caller checks requireAdmin) another student's. */
export async function studentJourney(studentId?: string): Promise<JourneyReport | null> {
  try {
    const supabase = await createClient();
    const user = await sessionUser(supabase);
    if (!user) return null;
    const id = studentId ?? user.id;
    const efficiencyColumns = "submitted_at,percent:result->>percentage,passed:result->>passed";
    const [{ data: profile }, typingRows, wordRows, excelRows] = await Promise.all([
      supabase.from("profiles").select("created_at").eq("id", id).maybeSingle(),
      allRows<TypingRow>((from, to) => supabase.from("test_attempts")
        .select("submitted_at,mode:snapshot->>mode,language:snapshot->>language,net:result_summary->>netWpm,accuracy:result_summary->>accuracy,fullNet:result->score->>netWpm,fullAccuracy:result->score->>accuracy,elapsed:result->>elapsedSeconds")
        .eq("student_id", id).not("submitted_at", "is", null).order("submitted_at").range(from, to)),
      allRows<EfficiencyRow>((from, to) => supabase.from("word_efficiency_attempts").select(efficiencyColumns)
        .eq("student_id", id).not("submitted_at", "is", null).order("submitted_at").range(from, to)),
      allRows<EfficiencyRow>((from, to) => supabase.from("excel_efficiency_attempts").select(efficiencyColumns)
        .eq("student_id", id).not("submitted_at", "is", null).order("submitted_at").range(from, to)),
    ]);
    const joinedAt = profile?.created_at ?? typingRows[0]?.submitted_at ?? new Date().toISOString();
    const today = istDay(new Date().toISOString());

    // Days with any test, for active days, streaks and the last-30-days strip.
    const perDay = new Map<string, number>();
    for (const row of [...typingRows, ...wordRows, ...excelRows]) perDay.set(istDay(row.submitted_at), (perDay.get(istDay(row.submitted_at)) ?? 0) + 1);
    const days = [...perDay.keys()].sort();
    let longestStreak = 0;
    let run = 0;
    days.forEach((day, index) => {
      run = index > 0 && dayNumber(day) - dayNumber(days[index - 1]) === 1 ? run + 1 : 1;
      longestStreak = Math.max(longestStreak, run);
    });
    let currentStreak = 0;
    const lastDay = days[days.length - 1];
    if (lastDay && dayNumber(today) - dayNumber(lastDay) <= 1) {
      currentStreak = 1;
      for (let index = days.length - 1; index > 0 && dayNumber(days[index]) - dayNumber(days[index - 1]) === 1; index -= 1) currentStreak += 1;
    }

    const typing = typingRows.map((row) => {
      const tooShort = (num(row.elapsed) ?? MIN_SECONDS_FOR_SPEED) < MIN_SECONDS_FOR_SPEED;
      return { day: istDay(row.submitted_at), steno: row.mode === "stenography", language: row.language === "Hindi" ? "Hindi" : "English", net: tooShort ? null : num(row.net) ?? num(row.fullNet), accuracy: tooShort ? null : num(row.accuracy) ?? num(row.fullAccuracy) };
    });
    const tracks: Track[] = [];
    for (const steno of [false, true]) for (const language of ["English", "Hindi"]) {
      const list = typing.filter((item) => item.steno === steno && item.language === language);
      if (!list.length) continue;
      // Only tests with a saved speed (a few very old results have none).
      const scored = list.filter((item) => item.net !== null);
      const first = scored.slice(0, SAMPLE);
      const latest = scored.slice(-SAMPLE);
      const nets = list.map((item) => item.net).filter((value): value is number => value !== null);
      tracks.push({
        key: `${steno ? "steno" : "typing"}-${language}`, label: `${steno ? "Stenography" : "Typing"} · ${language}`, tests: list.length,
        firstNet: average(first.map((item) => item.net)), firstAccuracy: average(first.map((item) => item.accuracy)),
        latestNet: average(latest.map((item) => item.net)), latestAccuracy: average(latest.map((item) => item.accuracy)),
        bestNet: nets.length ? Math.max(...nets) : null,
      });
    }

    const efficiencyTrack = (label: string, rows: EfficiencyRow[]) => {
      const known = rows.map((row) => num(row.percent)).filter((value): value is number => value !== null);
      return { label, tests: rows.length, firstPercent: average(known.slice(0, SAMPLE)), latestPercent: average(known.slice(-SAMPLE)), bestPercent: known.length ? Math.max(...known) : null, passed: rows.filter((row) => row.passed === true || row.passed === "true").length };
    };
    const efficiency = [efficiencyTrack("MS Word", wordRows), efficiencyTrack("MS Excel", excelRows)].filter((item) => item.tests > 0);

    // Month by month from the joining month to this month (newest first).
    const months: Month[] = [];
    const start = new Date(`${istDay(joinedAt).slice(0, 7)}-01T00:00:00Z`);
    const end = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
    const efficiencyDays = [...wordRows, ...excelRows].map((row) => ({ day: istDay(row.submitted_at), percent: num(row.percent) }));
    for (let cursor = start; cursor <= end; cursor = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1))) {
      const key = cursor.toISOString().slice(0, 7);
      const inMonth = typing.filter((item) => item.day.startsWith(key));
      const effInMonth = efficiencyDays.filter((item) => item.day.startsWith(key));
      months.unshift({
        key, label: cursor.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }),
        activeDays: days.filter((day) => day.startsWith(key)).length,
        typing: inMonth.filter((item) => !item.steno).length, steno: inMonth.filter((item) => item.steno).length, efficiency: effInMonth.length,
        avgNet: average(inMonth.map((item) => item.net)), avgAccuracy: average(inMonth.map((item) => item.accuracy)), avgEfficiency: average(effInMonth.map((item) => item.percent)),
      });
    }

    const last30 = Array.from({ length: 30 }, (_, index) => {
      const day = new Date((dayNumber(today) - 29 + index) * 86_400_000).toISOString().slice(0, 10);
      return { day, tests: perDay.get(day) ?? 0 };
    });

    const median = (values: (number | null)[]) => {
      const list = values.filter((value): value is number => value !== null).sort((a, b) => a - b);
      if (!list.length) return null;
      const middle = Math.floor(list.length / 2);
      return Math.round((list.length % 2 ? list[middle] : (list[middle - 1] + list[middle]) / 2) * 10) / 10;
    };
    // Weeks start on Monday (India time).
    const weekOf = (day: string) => { const n = dayNumber(day); const monday = n - ((n + 3) % 7); return new Date(monday * 86_400_000).toISOString().slice(0, 10); };
    const byWeek = new Map<string, typeof typing>();
    for (const item of typing) byWeek.set(weekOf(item.day), [...(byWeek.get(weekOf(item.day)) ?? []), item]);
    const weeks: JourneyReport["weeks"] = [];
    for (let week = weekOf(istDay(joinedAt)); week <= weekOf(today); week = new Date((dayNumber(week) + 7) * 86_400_000).toISOString().slice(0, 10)) {
      const items = byWeek.get(week) ?? [];
      const series: JourneyReport["weeks"][number]["series"] = {};
      for (const track of tracks) {
        const list = items.filter((item) => `${item.steno ? "steno" : "typing"}-${item.language}` === track.key);
        series[track.key] = { net: median(list.map((item) => item.net)), accuracy: median(list.map((item) => item.accuracy)), tests: list.length };
      }
      weeks.push({ week, series });
    }

    return {
      joinedAt, weeks, daysSinceJoining: Math.max(1, dayNumber(today) - dayNumber(istDay(joinedAt)) + 1), activeDays: days.length,
      lastPractised: lastDay ?? null, daysSinceLastPractice: lastDay ? dayNumber(today) - dayNumber(lastDay) : null, currentStreak, longestStreak,
      totals: { typing: typing.filter((item) => !item.steno).length, steno: typing.filter((item) => item.steno).length, word: wordRows.length, excel: excelRows.length },
      tracks, efficiency, months, last30,
    };
  } catch {
    return null;
  }
}

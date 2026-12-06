import type { AttemptSummary } from "@/lib/student-progress";
import { classifyFor, kindsFor } from "./typing-error-patterns";

// My Improvement Plan (/typing/improve): what holds the student back most, worked out from their recent results.
// Plain TypeScript (no React) so the desktop app can use it too.

type Lang = "English" | "Hindi";
export type Priority = { id: string; title: string; hindi: string; evidence: string; steps: string[]; link?: { href: string; label: string } };

const pct = (part: number, whole: number) => (whole ? Math.round((part * 100) / whole) : 0);
const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0);
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Steno: how much of the passage was reached, the pace, and the pace needed to finish in the transcription time. */
export function stenoPace(attempt: AttemptSummary) {
  const minutes = attempt.durationSeconds / 60;
  const reached = attempt.passageWords - attempt.notTyped;
  return { minutes: Math.round(minutes), reached, pace: minutes ? reached / minutes : 0, needed: minutes ? attempt.passageWords / minutes : 0 };
}

// Owner, 6 Dec 2026: the plan holds only the student's own mistakes. Speed and "finish the passage" advice lives in the
// Speed Booster, so it is not repeated here; the skipped-words advice is for steno students only.
export function priorities(list: AttemptSummary[], language: Lang, stenoStudent: boolean, day: AttemptSummary[] = list): Priority[] {
  const out: Priority[] = [];
  const detailedSteno = stenoStudent ? list.filter((attempt) => attempt.stenography && attempt.detailed) : [];
  const skipped = detailedSteno.slice(0, 3);
  const skippedShare = average(skipped.map((attempt) => pct(attempt.missing, attempt.passageWords - attempt.notTyped)));
  if (skipped.length && skippedShare >= 3) {
    out.push({
      id: "skipped", title: "Read your notes: words skipped in the middle", hindi: "बीच में छूटे शब्द -- आउटलाइन पढ़ना",
      evidence: `In your last ${skipped.length} steno test${skipped.length === 1 ? "" : "s"} about ${Math.round(skippedShare)}% of the words you reached were left out (${skipped.map((attempt) => attempt.missing).join(", ")} words).`,
      steps: [
        "Take dictation 10 WPM slower for a week, so your notes are complete and readable; then go back up.",
        "After each dictation, read your notes aloud once before typing. Mark every outline you can't read and practise it 10 times.",
        "Words skipped in a row (4-5 words) mean you fell behind the speaker: leave a gap and catch the next phrase instead of finishing the old one.",
      ],
      link: { href: "/typing/practice/stenography", label: "Stenography practice" },
    });
  }
  const mistakes = classifyFor(language, day.filter((attempt) => attempt.detailed).flatMap((attempt) => attempt.pairs));
  if (mistakes.length >= 5) {
    const counts = new Map<string, number>();
    for (const item of mistakes) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
    const [topId, topCount] = [...counts].filter(([id]) => id !== "other").sort((a, b) => b[1] - a[1])[0] ?? [];
    const kind = kindsFor(language).find((item) => item.id === topId);
    if (kind && topCount) out.push({
      id: "kind", title: `Most common mistake: ${kind.title.toLowerCase()}`, hindi: kind.hindi,
      evidence: `${topCount} of the ${mistakes.length} words you typed wrong on your last practice day (${pct(topCount, mistakes.length)}%) are this kind. ${kind.why}`,
      steps: [kind.fix, "Drill your own wrong words (the box above) again and again until every one is right."],
      link: { href: "#day-drill", label: "Drill my words" },
    });
  }
  return out;
}


export const istDay = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);

/** The student's last practice day (India time) in this list, and that day's tests with word-by-word details. */
export function lastPracticeDay(list: AttemptSummary[]) {
  const latest = list.find((attempt) => attempt.detailed);
  if (!latest) return null;
  const day = istDay(latest.submittedAt);
  return { day, attempts: list.filter((attempt) => attempt.detailed && istDay(attempt.submittedAt) === day) };
}

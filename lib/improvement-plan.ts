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

export function priorities(list: AttemptSummary[], language: Lang): Priority[] {
  const out: Priority[] = [];
  const hindi = language === "Hindi";
  const steno = list.filter((attempt) => attempt.stenography);
  // "Words not typed" and "words skipped" need the word-by-word details (latest 5 tests only).
  const detailedSteno = steno.filter((attempt) => attempt.detailed);
  const typing = list.filter((attempt) => !attempt.stenography);

  const latestSteno = detailedSteno[0];
  if (latestSteno && latestSteno.notTyped >= Math.max(10, latestSteno.passageWords * 0.03)) {
    const { minutes, reached, pace, needed } = stenoPace(latestSteno);
    const target = Math.max(30, Math.round(needed * 2.2));
    out.push({
      id: "finish", title: "Finish the passage in the transcription time", hindi: "पूरा पैसेज समय में टाइप करें",
      evidence: `${latestSteno.title} (${shortDate(latestSteno.submittedAt)}): you typed ${reached} of ${latestSteno.passageWords} words in ${minutes} minutes -- ${pace.toFixed(1)} words a minute. To finish you need ${needed.toFixed(1)}. ${latestSteno.notTyped} words were not typed: in the exam every word you don't type counts as a missed word (full mistake).`,
      steps: [
        `Raise your plain typing speed first: about ${target} WPM net at 95% accuracy in ${hindi ? "Hindi" : "English"} typing tests. Speed Booster -> Burst Training and Common Words, 20 minutes a day.`,
        `Watch the clock: at half time (${Math.round(minutes / 2)} min) you should have typed about ${Math.round(latestSteno.passageWords / 2)} words. Behind? Stop correcting small things and keep going.`,
        "An outline you can't read: type your best guess (or leave that one word) and move on. One guess costs at most one mistake; an untyped ending costs hundreds.",
        "Don't re-read the whole passage at the end; check only while there is time left after the last word.",
      ],
      link: { href: `/typing/speed-booster?tab=burst&lang=${hindi ? "hi" : "en"}`, label: "Speed Booster: Burst Training" },
    });
  }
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
  const recentTyping = typing.slice(0, 5);
  const speed = average(recentTyping.map((attempt) => attempt.netWpm ?? 0));
  const requiredSpeed = recentTyping.find((attempt) => attempt.requiredWpm)?.requiredWpm ?? null;
  if (recentTyping.length && requiredSpeed && speed < requiredSpeed) {
    out.push({
      id: "speed", title: "Typing speed", hindi: "टाइपिंग की गति",
      evidence: `Your last ${recentTyping.length} ${language} typing tests: ${Math.round(speed)} WPM net on average; these tests ask for ${requiredSpeed} WPM.`,
      steps: ["Daily 15 minutes of Burst Training: short sentences as fast as you can, 3 times each.", "Common Words: the 100 words that make half of every passage, until they are one movement.", "Look only at the screen, never at the keys."],
      link: { href: `/typing/speed-booster?tab=burst&lang=${hindi ? "hi" : "en"}`, label: "Speed Booster" },
    });
  }
  const accuracy = average(list.slice(0, 5).map((attempt) => attempt.accuracy ?? 100));
  const requiredAccuracy = list.slice(0, 5).find((attempt) => attempt.requiredAccuracy)?.requiredAccuracy ?? 93;
  if (list.length && accuracy < requiredAccuracy) {
    out.push({
      id: "accuracy", title: "Accuracy", hindi: "शुद्धता",
      evidence: `Your last ${Math.min(5, list.length)} ${language} tests: ${Math.round(accuracy)}% accuracy on average; you need ${requiredAccuracy}%.`,
      steps: ["Slow down by 5 WPM until you make no more than 2 mistakes a minute.", "Use Practice My Errors after every result, and the drills below for your own wrong words.", "Speed comes back by itself once the slips stop."],
      link: { href: "#mistakes", label: "Drill my mistakes" },
    });
  }
  const mistakes = classifyFor(language, list.filter((attempt) => attempt.detailed).flatMap((attempt) => attempt.pairs));
  if (mistakes.length >= 5) {
    const counts = new Map<string, number>();
    for (const item of mistakes) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
    const [topId, topCount] = [...counts].filter(([id]) => id !== "other").sort((a, b) => b[1] - a[1])[0] ?? [];
    const kind = kindsFor(language).find((item) => item.id === topId);
    if (kind && topCount) out.push({
      id: "kind", title: `Most common mistake: ${kind.title.toLowerCase()}`, hindi: kind.hindi,
      evidence: `${topCount} of your ${mistakes.length} wrongly typed words (${pct(topCount, mistakes.length)}%) are this kind. ${kind.why}`,
      steps: [kind.fix, "Drill your own words of this kind below (5 minutes before every test)."],
      link: { href: "#mistakes", label: "Drill my words" },
    });
  }
  return out;
}


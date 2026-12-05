// "Fix My Mistakes" (Speed Booster, owner's request 5 Dec 2026): a student's half mistakes in English tests -- "and" typed
// "nad", "mine" typed "mien", "other" typed "toher" -- sorted into the few kinds that cause almost all of them, each with
// the habit behind it and a drill. The pairs come from the student's own saved test results (score.analysis.entries).

export type ErrorKind = "swapped" | "neighbour" | "missing" | "extra" | "capital" | "punctuation" | "other";
export type MistakePair = { original: string; typed: string };
export type ClassifiedMistake = MistakePair & { kind: ErrorKind };

const ROWS = ["`1234567890-=", "qwertyuiop[]\\", "asdfghjkl;'", "zxcvbnm,./"];
const POSITION = new Map<string, [number, number]>();
ROWS.forEach((row, r) => [...row].forEach((key, c) => POSITION.set(key, [r, c + r * 0.5])));

function neighbours(a: string, b: string) {
  const pa = POSITION.get(a), pb = POSITION.get(b);
  return !!pa && !!pb && Math.abs(pa[0] - pb[0]) <= 1 && Math.abs(pa[1] - pb[1]) <= 1.5;
}

// b is a with some letters removed (in order).
function isSubsequence(short: string, long: string) {
  let i = 0;
  for (const char of long) if (char === short[i]) i += 1;
  return i === short.length;
}

export function classifyMistake(original: string, typed: string): ErrorKind {
  if (original === typed) return "other";
  const lettersO = original.replace(/[^\p{L}\p{N}]/gu, ""), lettersT = typed.replace(/[^\p{L}\p{N}]/gu, "");
  if (lettersO === lettersT) return "punctuation";
  if (lettersO.toLowerCase() === lettersT.toLowerCase()) return "capital";
  const a = lettersO.toLowerCase(), b = lettersT.toLowerCase();
  if (a.length === b.length) {
    const diff = [...a].map((char, index) => (char === b[index] ? -1 : index)).filter((index) => index >= 0);
    if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return "swapped";
    if (diff.length === 1) return neighbours(a[diff[0]], b[diff[0]]) ? "neighbour" : "other";
    // A letter moved two places ("Minearl" for "Mineral") still reads as letters in the wrong order.
    if (diff.length <= 3 && [...a].sort().join("") === [...b].sort().join("")) return "swapped";
    return "other";
  }
  if (b.length < a.length && a.length - b.length <= 2 && isSubsequence(b, a)) return "missing";
  if (b.length > a.length && b.length - a.length <= 2 && isSubsequence(a, b)) return "extra";
  return "other";
}

export function classifyMistakes(pairs: MistakePair[]): ClassifiedMistake[] {
  return pairs.filter((pair) => pair.original && pair.typed && pair.original !== pair.typed)
    .map((pair) => ({ ...pair, kind: classifyMistake(pair.original, pair.typed) }));
}

export const ERROR_KINDS: { id: ErrorKind; title: string; hindi: string; why: string; fix: string; drill: string }[] = [
  { id: "swapped", title: "Letters in the wrong order", hindi: "अक्षरों का क्रम उल्टा (and → nad)",
    why: "One hand presses its key before the other hand has finished: your fingers are running ahead of your eyes.",
    fix: "Type at an even beat (use the metronome in Rhythm & Read-ahead) and slow down by 5 WPM until these stop. Say each word in your head letter by letter for a week.",
    drill: "the and other from form their there before large three first great mine time words with which their other large before" },
  { id: "neighbour", title: "Key next to the right one", hindi: "बगल वाली कुंजी दब गई (for → dor)",
    why: "The finger is not back on its home key (ASDF JKL;) before the next letter, so it lands one key off.",
    fix: "After every word let all fingers rest on the home row for a moment. Check that each key is pressed by its own finger (Learn Typing shows which).",
    drill: "for door information find fine can cash homes home modern made mind mine data date jobs job told sold field yield" },
  { id: "missing", title: "A letter left out", hindi: "अक्षर छूट गया (the → th)",
    why: "The last letters of the word are pressed too lightly or skipped because the space bar comes too early.",
    fix: "Finish the whole word before pressing space. Press every key fully -- light but complete. Long words: type them in syllables (in-for-ma-tion).",
    drill: "information department government development examination power asking holder data the tech mineral uranium policy" },
  { id: "extra", title: "An extra letter", hindi: "फालतू अक्षर (value → valuse)",
    why: "A key is pressed twice or two fingers touch two keys together, usually when you hurry.",
    fix: "Use light single taps and lift the finger straight away. Do not rest fingers on the keys with weight.",
    drill: "value sector cars lease uranium safety stone water trade health workers people public service market" },
  { id: "capital", title: "Capital / small letter wrong", hindi: "कैपिटल / छोटा अक्षर गलत (The → the)",
    why: "Shift was not pressed, pressed too late, or held too long (RAjasthan).",
    fix: "Press Shift with the little finger of the OTHER hand, press the letter, then let go of Shift at once. Look for capitals at the start of sentences and in names.",
    drill: "The Rajasthan Information Bureau and the Mining Department of India. The State Government. The Indian Railways. Jaipur, Ajmer and Sikar." },
  { id: "punctuation", title: "Comma / full stop wrong or missing", hindi: "कॉमा / पूर्ण विराम गलत (stone, → stone)",
    why: "The eyes jump to the next word before the end of this one, so the comma or full stop is missed or changed.",
    fix: "Read each word to its very end, including the mark after it. The comma and full stop are typed with the right middle and ring fingers -- no looking down.",
    drill: "stone, water, land and air. The safety, health and jobs of workers. Trade, mining and power, 2025-26. It is new. It is safe." },
  { id: "other", title: "Word badly mistyped", hindi: "पूरा शब्द गलत",
    why: "Several mistakes in one word: usually typing faster than you can control.",
    fix: "Slow down until you make no more than 2 mistakes a minute, then build speed back up in the Burst Training tab.",
    drill: "" },
];

/** A drill line from the student's own wrong words: each correct word 3 times, mixed, at most `max` words. */
export function ownWordsDrill(mistakes: ClassifiedMistake[], kind: ErrorKind | "all", max = 36): string {
  const words = [...new Set(mistakes.filter((item) => kind === "all" || item.kind === kind).map((item) => item.original))];
  const line = words.flatMap((word) => [word, word, word]);
  for (let i = line.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [line[i], line[j]] = [line[j], line[i]]; }
  return line.slice(0, max).join(" ");
}

/** Mistake pairs from saved results: score.analysis.entries with a half or full mistake on a word (English only). */
export function mistakePairsFromResult(result: unknown): MistakePair[] {
  const entries = (result as { score?: { analysis?: { entries?: unknown[] } } } | null)?.score?.analysis?.entries;
  if (!Array.isArray(entries)) return [];
  const pairs: MistakePair[] = [];
  for (const entry of entries as { status?: string; original?: string; typed?: string }[]) {
    if ((entry.status === "half-error" || entry.status === "substituted") && entry.original && entry.typed && /[A-Za-z]/.test(entry.original) && !/[ऀ-ॿ]/.test(entry.original)) {
      pairs.push({ original: entry.original, typed: entry.typed });
    }
  }
  return pairs;
}

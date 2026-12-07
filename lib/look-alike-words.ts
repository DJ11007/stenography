// "Same mistake, new word" (owner, 7 Dec 2026): from a word the student typed wrong, find the part they got wrong --
// the letters around the first difference, widened to whole Hindi letters (a conjunct like ष्ट, a letter with its
// matra or dot) -- and pick other words that have the same part, from the website's own passages
// (public/data/drill-words-{hi,en}.json, built by scripts/build-drill-word-bank.mts). So the student practises the
// pattern, not one word by heart.

const COMBINING = /[ऀ-ःऺ-ॏ॑-ॗॢॣ]/u; // matras, halant, nukta, dots
const HALANT = "्";

/** The tricky part of `original` that `typed` got wrong ("भ्रष्टाचार" / "भ्रटाचार" -> "ष्टा"). */
export function trickyPart(original: string, typed: string): string | null {
  const o = [...original.normalize("NFC")], t = [...typed.normalize("NFC")];
  if (!o.length || original === typed) return null;
  let start = 0;
  while (start < o.length && start < t.length && o[start] === t[start]) start += 1;
  let endO = o.length, endT = t.length;
  while (endO > start && endT > start && o[endO - 1] === t[endT - 1]) { endO -= 1; endT -= 1; }
  // Something left out of the typed word (an empty difference in the original): look at the letters around the gap.
  if (endO <= start) { start = Math.max(0, start - 1); endO = Math.min(o.length, start + 2); }
  const hindi = /[ऀ-ॿ]/u.test(original);
  if (hindi) {
    // Widen to whole letters: back to the base consonant (and through a conjunct), forward through matras and dots.
    while (start > 0 && (COMBINING.test(o[start]) || o[start - 1] === HALANT)) start -= 1;
    while (endO < o.length && (COMBINING.test(o[endO]) || o[endO - 1] === HALANT)) endO += 1;
  } else if (endO - start < 2) {
    // English: at least two letters, so the pattern means something ("dg", "ie").
    if (endO < o.length) endO += 1; else if (start > 0) start -= 1;
  }
  const part = o.slice(start, Math.min(endO, start + (hindi ? 6 : 4))).join("");
  if (!part.trim() || (!hindi && part.length < 2)) return null;
  return part;
}

const banks = new Map<string, Promise<string[]>>();
export function loadWordBank(language: "Hindi" | "English"): Promise<string[]> {
  const file = language === "Hindi" ? "hi" : "en";
  if (!banks.has(file)) banks.set(file, fetch(`/data/drill-words-${file}.json`).then((response) => (response.ok ? response.json() : [])).catch(() => []));
  return banks.get(file)!;
}

/** Up to `count` bank words that contain the same tricky part, close in length, none of `avoid`; most used first,
 *  with a little shuffle so each round is not the same. */
export function lookAlikeWords(bank: string[], original: string, typed: string | undefined, avoid: Set<string>, count = 2): string[] {
  if (!typed) return [];
  const part = trickyPart(original, typed);
  if (!part) return [];
  const english = !/[ऀ-ॿ]/u.test(original);
  const needle = english ? part.toLowerCase() : part;
  const length = [...original].length;
  const found: string[] = [];
  for (const word of bank) {
    if (found.length >= count * 4) break;
    if (avoid.has(word) || word === original) continue;
    if (!(english ? word.toLowerCase() : word).includes(needle)) continue;
    if ([...word].length < 3 || Math.abs([...word].length - length) > 4) continue;
    found.push(word);
  }
  for (let i = found.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [found[i], found[j]] = [found[j], found[i]]; }
  return found.slice(0, count);
}

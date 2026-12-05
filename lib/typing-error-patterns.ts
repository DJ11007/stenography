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
export function mistakePairsFromResult(result: unknown, language: "English" | "Hindi" = "English"): MistakePair[] {
  const entries = (result as { score?: { analysis?: { entries?: unknown[] } } } | null)?.score?.analysis?.entries;
  if (!Array.isArray(entries)) return [];
  const pairs: MistakePair[] = [];
  for (const entry of entries as { status?: string; original?: string; typed?: string }[]) {
    if (!(entry.status === "half-error" || entry.status === "substituted") || !entry.original || !entry.typed) continue;
    if (entry.original.trim() === entry.typed.trim()) continue; // a spacing-only mistake: nothing to see in the word itself
    const hindi = /[ऀ-ॿ]/.test(entry.original);
    if (language === "Hindi" ? hindi : /[A-Za-z]/.test(entry.original) && !hindi) pairs.push({ original: entry.original, typed: entry.typed });
  }
  return pairs;
}

// ---------------------------------------------------------------- Hindi (owner's request 5 Dec 2026, after a student's
// SSC steno result): Hindi word mistakes in typing and stenography results, sorted into the kinds that cause most of them.
// The words are compared in Unicode (results store Kruti Dev tests decoded too); the fixes name the Kruti Dev keys.

export type HindiErrorKind = "bindu" | "eai" | "longshort" | "ending" | "punctuation" | "spacing" | "number" | "letter" | "other";
export type KindInfo<K extends string> = { id: K; title: string; hindi: string; why: string; fix: string; drill: string };

const HINDI_PUNCTUATION = /[।॥,.;:?!'"‘’“”()\-–—]/gu;
const stripPunct = (text: string) => text.replace(HINDI_PUNCTUATION, "");
const MATRA = /[ािीुूृेैोौ]$/u;

function codeDistance(a: string, b: string) {
  const x = [...a], y = [...b];
  if (Math.abs(x.length - y.length) > 2) return 3;
  let previous = Array.from({ length: y.length + 1 }, (_, index) => index);
  for (let i = 1; i <= x.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= y.length; j += 1) current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    previous = current;
  }
  return previous[y.length];
}

export function classifyHindiMistake(original: string, typed: string): HindiErrorKind {
  const o = original.normalize("NFC"), t = typed.normalize("NFC");
  if (o === t) return "other";
  const a = stripPunct(o), b = stripPunct(t);
  if (a === b) return "punctuation";
  if (a.replace(/\s/gu, "") === b.replace(/\s/gu, "")) return "spacing";
  if (/[0-9०-९]/u.test(a) !== /[0-9०-९]/u.test(b)) return "number";
  if (a.replace(/[ंँ]/gu, "") === b.replace(/[ंँ]/gu, "")) return "bindu";
  const eai = (text: string) => text.replace(/ै/gu, "े").replace(/ौ/gu, "ो").replace(/ऐ/gu, "ए").replace(/औ/gu, "ओ");
  if (eai(a) === eai(b)) return "eai";
  const short = (text: string) => text.replace(/ी/gu, "ि").replace(/ू/gu, "ु").replace(/ई/gu, "इ").replace(/ऊ/gu, "उ");
  if (short(a) === short(b)) return "longshort";
  if (a.length >= 2 && b.length >= 2 && (MATRA.test(a) || MATRA.test(b)) && a.replace(MATRA, "") === b.replace(MATRA, "") && a.replace(MATRA, "").length >= 1) return "ending";
  if (codeDistance(a, b) <= 2) return "letter";
  return "other";
}

export const HINDI_ERROR_KINDS: KindInfo<HindiErrorKind>[] = [
  { id: "bindu", title: "Bindu / chandrabindu (ं ँ) wrong", hindi: "बिंदी गलत या गलत जगह (है → हैं, जांच → जाचं)",
    why: "The bindu is left out, added, or typed after the next letter. In Kruti Dev the bindu key (a) is pressed late, so जांच becomes जाचं and होंगे becomes होगें.",
    fix: "Kruti Dev order: letter, matra, then bindu, then the next letter -- जांच = t k a p, होंगे = g k s a x s. है is for one, हैं for many: decide before you type.",
    drill: "जांच होंगे में हैं नहीं संसद हिंदी संबंध संख्या पंचायत केंद्र हूँ यहाँ वहाँ कहाँ पहुँच अंग्रेजी संगठन" },
  { id: "eai", title: "े / ै and ो / ौ mixed (Shift)", hindi: "े-ै, ो-ौ की गलती (है → हे, और → ओर)",
    why: "In Kruti Dev ै is Shift + S and ौ is k + Shift + S: when Shift is pressed too lightly or too late you get े / ो.",
    fix: "Press Shift fully with the little finger of the other hand before the letter key, then let it go. Say है and और in your head as you type them.",
    drill: "है हैं और औषधि पैसा कैसे ऐसा वैसा जैसे दौड़ मौसम कौन चौथा सौ होता है और वे हैं" },
  { id: "longshort", title: "Short / long matra (ि-ी, ु-ू)", hindi: "छोटी-बड़ी मात्रा (स्थानीय → स्थानिय, सूचना → सुचना)",
    why: "Usually a spelling doubt, not a key slip: the word is typed the way it sounds.",
    fix: "Make a list of your own words below and learn their spelling (स्थानीय, फीसदी, सूचना, भूमिका, की / कि). Type each 3 times daily for a week.",
    drill: "स्थानीय फीसदी सूचना मुहिम बीते पूरा मूल्य नीति शुरू भूमिका विश्वसनीयता की कि दीवार भारतीय राष्ट्रीय" },
  { id: "ending", title: "Word ending wrong (का-के-की, ता-ती-ते)", hindi: "लिंग / वचन की गलती (का → के, देती → देता)",
    why: "The ending shows man / woman and one / many. It goes wrong when you type word by word without reading the sentence.",
    fix: "Read (or, in steno, recall) the whole phrase before typing it, and match the ending to the noun: सरकार देती है, लोग देते हैं.",
    drill: "का के की होता होती होते जाना जाने जानी देता देती देते रहा रही रहे गया गई गए किया किए" },
  { id: "punctuation", title: "Comma / full stop (। ,) wrong", hindi: "विराम चिह्न गलत (कि, → कि)",
    why: "A comma is added where there is none (often after कि), or left out, or । is typed for a comma.",
    fix: "No comma after कि. Type a comma only where the passage (or the speaker's pause) has one. In Kruti Dev । is A (Shift + a) and the comma is ] .",
    drill: "उन्होंने कहा कि सरकार ने जांच की, लेकिन नतीजा नहीं आया। फिर भी, लोग चाहते हैं कि काम जल्दी हो।" },
  { id: "spacing", title: "Space wrong (joined / split word)", hindi: "शब्द जोड़ना / तोड़ना (प्रधानमंत्री → प्रधान मंत्री)",
    why: "A one-word compound is split, or two words are joined.",
    fix: "Learn these as one word: प्रधानमंत्री, मुख्यमंत्री, लोकसभा, राज्यसभा, इसलिए, क्योंकि. Two words: के लिए, की ओर.",
    drill: "प्रधानमंत्री मुख्यमंत्री लोकसभा राज्यसभा इसलिए क्योंकि जबकि के लिए की ओर के बाद उच्चतम न्यायालय" },
  { id: "number", title: "Number typed as a word (9 → नौ)", hindi: "अंक की जगह शब्द",
    why: "The passage has a figure but a word was typed (or the other way round).",
    fix: "Type numbers the way the passage has them. In steno, write figures in your notes as figures.",
    drill: "9 सालों में 90 फीसदी, 2014 और 2015 में 25 लाख और 100 करोड़" },
  { id: "letter", title: "A letter / matra slipped (key slip)", hindi: "एक अक्षर या मात्रा छूटी / बदली (भ्रष्टाचार → भ्रटाचार)",
    why: "One key is missed, added or pressed next to the right one: the half letter (ष् = \"), the dot (ड़ = M+), or a matra.",
    fix: "Slow down by 5 WPM and press every key fully. Practise the half letters and dot letters in Speed Booster (Hindi -> Weak Keys).",
    drill: "भ्रष्टाचार छोड़ने बढ़ेगा पड़ा मिट्टी प्रत्येक निर्भर पूर्ति प्राकृतिक संसाधनों कर्मचारियों" },
  { id: "other", title: "Word wrong / different word", hindi: "पूरा शब्द गलत या दूसरा शब्द",
    why: "Several slips in one word, or (in steno) the outline was read as another word -- कार्रवाई / कार्यवाही, नियमों / निर्णयों.",
    fix: "Typing: slow down until mistakes drop. Steno: practise the outlines you confuse side by side, and read the sentence for sense before typing.",
    drill: "" },
];

export type AnyKind = ErrorKind | HindiErrorKind;
export type AnyMistake = MistakePair & { kind: AnyKind };

export function classifyFor(language: "English" | "Hindi", pairs: MistakePair[]): AnyMistake[] {
  return pairs.filter((pair) => pair.original && pair.typed && pair.original !== pair.typed)
    .map((pair) => ({ ...pair, kind: language === "Hindi" ? classifyHindiMistake(pair.original, pair.typed) : classifyMistake(pair.original, pair.typed) }));
}

export function kindsFor(language: "English" | "Hindi"): KindInfo<AnyKind>[] {
  return (language === "Hindi" ? HINDI_ERROR_KINDS : ERROR_KINDS) as KindInfo<AnyKind>[];
}

/** The same slip made again and again ("कि" -> "कि,"): pairs seen at least twice, most frequent first. */
export function repeatedSlips(pairs: MistakePair[], max = 10) {
  const counts = new Map<string, { original: string; typed: string; count: number }>();
  for (const pair of pairs) { const key = `${pair.original}\u0000${pair.typed}`; const item = counts.get(key) ?? { ...pair, count: 0 }; item.count += 1; counts.set(key, item); }
  return [...counts.values()].filter((item) => item.count >= 2).sort((x, y) => y.count - x.count).slice(0, max);
}

/** A drill line from the student's own wrong words of any kind list. */
export function ownWordsDrillAny(mistakes: AnyMistake[], kind: AnyKind | "all", max = 36): string {
  return ownWordsDrill(mistakes as ClassifiedMistake[], kind as ErrorKind | "all", max);
}

import { segmentGraphemes } from "./typing-language.ts";

// "twoWord": backspace may reach back into the previous word too, never further (an option some exam software
// offers between "current word" and "full"). Only a student-side choice; admin-set tests keep the three DB values.
export type BackspaceMode = "full" | "word" | "twoWord" | "disabled";
export type HighlightMode = "character" | "word" | "none";
export type WordMethod = "characters" | "spaces";

export type TypingSettings = {
  backspaceMode: BackspaceMode;
  highlightMode: HighlightMode;
  wordMethod: WordMethod;
  minWords: number;
  maxWords: number;
};

export const DEFAULT_TYPING_SETTINGS: TypingSettings = {
  backspaceMode: "full",
  highlightMode: "character",
  wordMethod: "characters",
  minWords: 150,
  maxWords: 1500,
};

// The duration choices offered to a student picking their own practice
// duration: every minute from 1-25, then 5-minute steps up to 70. Admin-set
// exam/learn/stenography durations are unaffected -- this only backs the
// student-facing picker for tests where duration isn't locked.
export const PRACTICE_DURATION_MINUTES: readonly number[] = [
  ...Array.from({ length: 25 }, (_, index) => index + 1),
  30, 35, 40, 45, 50, 55, 60, 65, 70,
];

const isBackspaceMode = (value: unknown): value is BackspaceMode =>
  value === "full" || value === "word" || value === "twoWord" || value === "disabled";

const isHighlightMode = (value: unknown): value is HighlightMode =>
  value === "character" || value === "word" || value === "none";

const isWordMethod = (value: unknown): value is WordMethod =>
  value === "characters" || value === "spaces";

function readWordLimit(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isInteger(value) && value >= 150 && value <= 1500
    ? value
    : fallback;
}

export function parseTypingSettings(value: unknown): TypingSettings {
  if (!value || typeof value !== "object") {
    return DEFAULT_TYPING_SETTINGS;
  }

  const data = value as Record<string, unknown>;
  const minWords = readWordLimit(data.minWords, DEFAULT_TYPING_SETTINGS.minWords);
  const maxWords = readWordLimit(data.maxWords, DEFAULT_TYPING_SETTINGS.maxWords);

  return {
    backspaceMode: isBackspaceMode(data.backspaceMode)
      ? data.backspaceMode
      : DEFAULT_TYPING_SETTINGS.backspaceMode,
    highlightMode: isHighlightMode(data.highlightMode)
      ? data.highlightMode
      : data.highlightMode === "highlight" ? "character"
      : DEFAULT_TYPING_SETTINGS.highlightMode,
    wordMethod: isWordMethod(data.wordMethod)
      ? data.wordMethod
      : DEFAULT_TYPING_SETTINGS.wordMethod,
    minWords: minWords < maxWords ? minWords : DEFAULT_TYPING_SETTINGS.minWords,
    maxWords: minWords < maxWords ? maxWords : DEFAULT_TYPING_SETTINGS.maxWords,
  };
}

export function loadTypingSettings(storageKey: string): TypingSettings {
  if (typeof window === "undefined") {
    return DEFAULT_TYPING_SETTINGS;
  }

  try {
    const saved = window.localStorage.getItem(storageKey);
    return saved ? parseTypingSettings(JSON.parse(saved)) : DEFAULT_TYPING_SETTINGS;
  } catch {
    return DEFAULT_TYPING_SETTINGS;
  }
}

export function countSpaceWords(text: string) {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export type WordEntryStatus =
  | "correct"
  | "substituted"
  | "missing"
  | "remaining"
  | "extra"
  | "repeated"
  | "half-error";

export type HalfErrorCategory =
  | "capitalization"
  | "punctuation"
  | "spacing"
  | "minorSpelling"
  | "matra"
  | "halant"
  | "gender"
  | "vachan";

export type WordAnalysisEntry = {
  id: string;
  status: WordEntryStatus;
  original?: string;
  typed?: string;
  originalIndex?: number;
  typedIndex?: number;
  halfErrorCategories: HalfErrorCategory[];
  separatorAfter?: string;
  // What the student actually typed after this word, kept only when it differs
  // from the passage (a spacing mistake), so the result can show exactly where
  // an extra space or Enter was typed. Absent on attempts saved before this.
  typedSeparatorAfter?: string;
};

export type ScoringProfile = {
  fullErrorPenalty: number;
  halfErrorPenalty: number;
  minorSpellingMaxDistance: number;
  /** Stenography transcription judged by SSC's official evaluation guidelines (only set for stenography tests whose
   * exam uses them -- see lib/stenography-categories.ts `evaluation`). Fixes the generic rules' mix-ups against SSC
   * (owner's report, 21 Nov 2026: "full words are counting in half, half mistakes in full"):
   *  - a spelling slip -- one letter wrong, dropped, added, or two letters SWAPPED (counted as 1, not 2), or up to 2
   *    in words of 8+ letters -- is a HALF mistake (was full when letters were swapped);
   *  - a short word (3 letters or fewer) typed as a different word ("in" for "is", "of"/"on") is a FULL mistake,
   *    a wrong word, not a spelling slip (was half);
   *  - an incomplete word (the start of the word only, 2+ letters missing) is FULL;
   *  - a word typed in ALL CAPITALS (when the passage doesn't have it so) is FULL;
   *  - only a missing / misplaced FULL STOP counts among punctuation (half); commas, quotes, hyphens and spacing are
   *    not counted;
   *  - one word earns at most one half mistake for its spelling/capitalisation, plus one for its full stop. */
  stenoEvaluation?: "ssc";
  // (B24, 5 Dec 2026) with "ssc", every untyped word at the end of the passage is also a full mistake.
  /** Stenography (owner, 5 Dec 2026): passNetWpm is the DICTATION speed, which no one types at for the whole
   *  transcription, so a steno attempt passes on accuracy plus reaching the end of the passage (no untyped words)
   *  instead. Set for every stenography preset; results saved before this keep their saved verdict. */
  stenoPassRule?: boolean;
  passNetWpm: number;
  passAccuracy: number;
  capitalizationErrors?: boolean;
  punctuationErrors?: boolean;
  spacingErrors?: boolean;
  minorSpellingErrors?: boolean;
  // These four are opt-IN (only graded when explicitly true), unlike every
  // other flag above -- they're specifically for stenography's dictation
  // scoring, not general Hindi typing (practice/exam/learn). Real bug this
  // fixes: a plain Hindi typing test's results page was showing "Matra
  // error"/"Gender error"/"Vachan error" rows in its scoring guide and
  // silently grading them, purely because the passage happened to be
  // Devanagari -- these Hindi-script-specific nuances should only ever
  // apply where an admin has actually configured a stenography test.
  // halant keeps its own further per-attempt toggle on top of this (the
  // dictation gate's category checklist, see scoringProfileWithSelectedCategories).
  matraErrors?: boolean;
  halantErrors?: boolean;
  genderErrors?: boolean;
  vachanErrors?: boolean;
  // RRB NTPC's real formula (confirmed via research) forgives a percentage
  // of typed words' worth of mistakes before the per-mistake penalty
  // applies at all: Total_Mistakes = fullErrors + halfErrors/2, Ignored =
  // errorRelaxationPercent% x grossWordCount, and only mistakes beyond that
  // allowance cost anything. Expressed here in penalty-point terms (not raw
  // mistake-unit terms) so it composes with fullErrorPenalty/halfErrorPenalty
  // directly: relaxationPoints = errorRelaxationPercent/100 x grossWordCount
  // x fullErrorPenalty (a full-mistake-equivalent word is the reference
  // unit a forgiven word is worth). Undefined (every other profile) means
  // zero relaxation -- calculateTypingScore()'s existing behavior,
  // unchanged.
  errorRelaxationPercent?: number;
  // UPSSSC's real formula (confirmed via research, worked example: 180
  // words, 6 full + 4 half mistakes = 8 mistake-units, grace 5, penalty
  // (8-5)x5=15 words, net speed (180-15)/5min=33 WPM) forgives a FLAT
  // count of mistake-units rather than a percentage of words typed --
  // genuinely different from RRB NTPC's errorRelaxationPercent. Expressed
  // the same way, in penalty-point terms: graceFloor = errorGraceCount x
  // fullErrorPenalty. Undefined (every other profile) means zero grace,
  // unchanged from before this field existed. Composes additively with
  // errorRelaxationPercent if a profile ever set both, though no current
  // category needs both at once.
  errorGraceCount?: number;
  // AIIMS CRE-5's real DEST/typing evaluation criteria (confirmed via the
  // board's own published PDF): its "FULL MISTAKES" list explicitly
  // includes letter-level spelling errors (repetition/addition/omission/
  // substitution of a letter, or a Matra error in Hindi) -- exactly what
  // this codebase already tracks as the "minorSpelling" half-error
  // category, just counted on the other side of the line for this board.
  // Does NOT change entry.status/entry.halfErrorCategories/categoryCounts
  // (those keep displaying and counting minorSpelling occurrences exactly
  // as today, for every profile) -- only the final fullErrors/halfErrors
  // aggregate in analyzeTyping moves minorSpelling's contribution across.
  // Undefined (every other profile) leaves the half-error sum unchanged.
  minorSpellingIsFullMistake?: boolean;
  // AIIMS's NOTE 1: "Maximum Penalty - 1 Full Mistake for a word", even if
  // that one word racks up multiple mistake types at once (the PDF's own
  // example: capitalization + spacing + a spelling substitution on one
  // word is "2 Half & 1 Full Mistakes... treated as 1 Full Mistake", not
  // summed as 1 Full + (2 Half = 1 Full) = 2). See entryMistakeUnits()
  // just above analyzeTyping for the exact per-word capping rule this
  // flag switches on. Presumes halfErrorPenalty === fullErrorPenalty / 2
  // (true for AIIMS's 10/5 and the platform default 1/0.5, NOT true for
  // every profile e.g. KVS JSA's 1/1) -- only ever set alongside a
  // matching penalty pair, never derived from the ratio at runtime.
  // Undefined (every other profile) leaves fullErrors/halfErrors as the
  // simple category-count sums, unchanged.
  capMistakeUnitsPerWord?: boolean;
  // AIIMS's real Accuracy = Net Speed / Gross Speed x 100 -- which is
  // already exactly what TypingScore.efficiency computes today (see
  // calculateTypingScore). This flag just makes calculateTypingScore's
  // `accuracy` field report that same ratio instead of the platform's
  // default character-based accuracy, for boards whose own published
  // formula defines accuracy this way. Undefined (every other profile)
  // leaves accuracy as the character-based figure, unchanged.
  accuracyFromSpeedRatio?: boolean;
  // How this exam's board defines Accuracy (see AccuracyMethod). Takes precedence over
  // accuracyFromSpeedRatio; undefined keeps the platform's character-based figure.
  accuracyMethod?: AccuracyMethod;
  // The board's own accuracy rule in one line (with its source), shown under the Accuracy figure.
  accuracyNote?: string;
  // AIIMS's "Insufficient Attempt" rule: if gross typed strokes fall short
  // of what the required qualifying pace (passNetWpm) would produce over
  // the full test duration, the attempt isn't scored normally at all --
  // e.g. 35 WPM x 5 strokes/word x 15 minutes = 2625 minimum strokes for
  // English. This flag has NO effect inside this file / analyzeTyping --
  // it can never change a stored pass/fail (falling short of the
  // qualifying pace already implies passed === false via the existing
  // netWpm/passNetWpm check), so it's read only by the results UI
  // (AdvancedTypingResults), which has the test's real configured
  // duration available to compute the threshold. Kept off TypingScore
  // entirely so old, already-frozen attempts are unaffected. Undefined
  // (every other profile) shows no Insufficient Attempt banner, unchanged.
  minimumStrokesFromPassSpeed?: boolean;
};

// The ways Indian recruitment boards define typing Accuracy:
// - "characters": correct keystrokes / typed keystrokes x 100 (the platform default; boards that
//   publish no accuracy formula of their own).
// - "speedRatio": Net Speed / Gross Speed x 100 (AIIMS CRE).
// - "errorPercent": 100 - Error %, where Error % = (full mistakes + half mistakes / 2) / words typed
//   x 100 -- the SSC DEST style, with "words typed" counted the exam's own way (5 keystrokes or
//   space-separated words, the same gross word count its speed uses).
// - "correctWords": fully correct words / words typed x 100 (boards that score correct words).
export type AccuracyMethod = "characters" | "speedRatio" | "errorPercent" | "correctWords";

export function accuracyMethodOf(profile: ScoringProfile): AccuracyMethod {
  return profile.accuracyMethod ?? (profile.accuracyFromSpeedRatio ? "speedRatio" : "characters");
}

export const ACCURACY_METHOD_FORMULAS: Record<AccuracyMethod, string> = {
  characters: "Accuracy = correct keystrokes ÷ keystrokes typed × 100",
  speedRatio: "Accuracy = Net Speed ÷ Gross Speed × 100",
  errorPercent: "Accuracy = 100 − Error %, Error % = (full mistakes + half mistakes ÷ 2) ÷ words typed × 100",
  correctWords: "Accuracy = correct words ÷ words typed × 100",
};

export const DEFAULT_SCORING_PROFILE: ScoringProfile = {
  fullErrorPenalty: 1,
  halfErrorPenalty: 0.5,
  minorSpellingMaxDistance: 1,
  passNetWpm: 35,
  passAccuracy: 90,
};

// The half-error categories a stenography dictation attempt lets the
// student choose to have graded (missing/extra/repeated/substituted "full"
// word errors are never optional -- a wrong word is always wrong). Shared
// between the student-facing selection UI, the server-side re-scoring in
// app/tests/actions.ts, and the results-page "graded for this attempt"
// banner, so all three always agree on the same names/labels.
//
// matra/gender/vachan are deliberately NOT in this list -- for a
// stenography test (the only place they're ever graded, see
// ScoringProfile.matraErrors/genderErrors/vachanErrors), they're always
// computed and always shown in results, never a pre-test checkbox. Real
// Hindi grammatical gender/number agreement depends on a word's
// relationship to the rest of the sentence, which this word-by-word
// comparison against a fixed reference passage can't see; gender/vachan
// here are an honest, narrower signal (a typed word's ending matches a
// well-known Hindi gender/number swap pattern against the reference word),
// not real grammar-checking, so they're never presented as something a
// student can choose to switch off -- there's no meaningful "off" state
// for an informational label like that.
export const ALL_HALF_ERROR_CATEGORIES: HalfErrorCategory[] = ["capitalization", "punctuation", "spacing", "minorSpelling", "halant"];
export const HALF_ERROR_CATEGORY_LABELS: Record<HalfErrorCategory, string> = { capitalization: "Capitalization", punctuation: "Punctuation", spacing: "Spacing", minorSpelling: "Minor spelling", matra: "Matra (vowel sign)", halant: "Halant (viram)", gender: "Gender", vachan: "Vachan (number)" };

export function scoringProfileWithSelectedCategories(base: ScoringProfile, selected: HalfErrorCategory[]): ScoringProfile {
  return { ...base, capitalizationErrors: selected.includes("capitalization"), punctuationErrors: selected.includes("punctuation"), spacingErrors: selected.includes("spacing"), minorSpellingErrors: selected.includes("minorSpelling"), halantErrors: selected.includes("halant") };
}

// Defaults to every category (today's unrestricted-grading behavior) for
// any missing/malformed input -- the safe fallback for every existing
// caller that has never heard of this selection, and for a tampered or
// stale client payload.
export function sanitizeSelectedCategories(value: unknown): HalfErrorCategory[] {
  if (!Array.isArray(value)) return [...ALL_HALF_ERROR_CATEGORIES];
  const set = new Set(value.filter((item): item is HalfErrorCategory => (ALL_HALF_ERROR_CATEGORIES as string[]).includes(item as string)));
  return ALL_HALF_ERROR_CATEGORIES.filter((category) => set.has(category));
}

export function activeHalfErrorCategories(profile: ScoringProfile): HalfErrorCategory[] {
  const flags: Record<HalfErrorCategory, boolean | undefined> = { capitalization: profile.capitalizationErrors, punctuation: profile.punctuationErrors, spacing: profile.spacingErrors, minorSpelling: profile.minorSpellingErrors, halant: profile.halantErrors, matra: undefined, gender: undefined, vachan: undefined };
  return ALL_HALF_ERROR_CATEGORIES.filter((category) => flags[category] !== false);
}

export type ErrorCategoryCounts = {
  missing: number;
  extra: number;
  repeated: number;
  substituted: number;
  capitalization: number;
  punctuation: number;
  spacing: number;
  minorSpelling: number;
  matra: number;
  halant: number;
  gender: number;
  vachan: number;
};

export type RepeatedMistake = {
  label: string;
  count: number;
};

export type TypingAnalysis = {
  entries: WordAnalysisEntry[];
  counts: {
    correct: number;
    substituted: number;
    missing: number;
    remaining: number;
    extra: number;
    repeated: number;
    halfError: number;
  };
  categoryCounts: ErrorCategoryCounts;
  fullErrors: number;
  halfErrors: number;
  totalPenalty: number;
  remainingWords: number;
  remainingCharacters: number;
  topRepeatedMistakes: RepeatedMistake[];
};

type WordToken = {
  raw: string;
  core: string;
  normalizedCore: string;
  punctuation: string;
  index: number;
  separatorAfter: string;
};

// Real bug reported live: the passage's own paragraph breaks are stored as
// a blank line (two newlines, "\n\n" -- what pasting from Word/Docs
// naturally produces), but a student reasonably presses Enter exactly
// once per paragraph, producing a single "\n". That exact-string
// separator comparison flagged the last word of every single paragraph in
// every passage as a "spacing" mistake -- not a real typing error, just a
// mismatch between how many blank lines the source document happened to
// have and how many times a normal typist presses Enter. Two separators
// that both represent "a line break" (any amount of surrounding
// whitespace, any number of newlines) are treated as equivalent here --
// this still catches a *genuine* spacing mistake: a missing/extra space
// between two words on the same line (no newline on either side), or a
// student running two paragraphs together without pressing Enter at all
// (a newline on one side but not the other).
function separatorsEquivalent(original: string, typed: string) {
  if (original === typed) return true;
  const originalHasBreak = /\n/.test(original);
  const typedHasBreak = /\n/.test(typed);
  return originalHasBreak && typedHasBreak;
}

function tokenizeWords(text: string): WordToken[] {
  const matches = [...text.matchAll(/\S+/g)];
  return matches.map((match, index) => {
    const raw = match[0];
    const start = match.index ?? 0;
    const end = start + raw.length;
    const nextStart = matches[index + 1]?.index ?? text.length;
    const separatorAfter = text.slice(end, nextStart);
    const core = raw.replace(/^\p{P}+|\p{P}+$/gu, "");
    const punctuation = raw.slice(0, raw.indexOf(core) < 0 ? 0 : raw.indexOf(core)) +
      raw.slice((raw.indexOf(core) < 0 ? 0 : raw.indexOf(core)) + core.length);
    return {
      raw,
      core: core || raw,
      normalizedCore: (core || raw).toLocaleLowerCase("en"),
      punctuation,
      index,
      separatorAfter,
    };
  });
}

function editDistance(left: string, right: string) {
  const leftUnits = segmentGraphemes(left);
  const rightUnits = segmentGraphemes(right);
  let previous = Array.from({ length: rightUnits.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= leftUnits.length; leftIndex += 1) {
    const current = new Array<number>(rightUnits.length + 1);
    current[0] = leftIndex;
    for (let rightIndex = 1; rightIndex <= rightUnits.length; rightIndex += 1) {
      current[rightIndex] = Math.min(
        previous[rightIndex] + 1,
        current[rightIndex - 1] + 1,
        previous[rightIndex - 1] +
          (leftUnits[leftIndex - 1] === rightUnits[rightIndex - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return previous[rightUnits.length];
}

// ---------- SSC stenography evaluation (ScoringProfile.stenoEvaluation === "ssc") ----------
// Edit distance where swapping two neighbouring letters counts as ONE change ("recieve"/"receive" = 1), as SSC's
// "transposition of letters in a word" is a single spelling mistake.
function swapAwareDistance(left: string, right: string) {
  const a = segmentGraphemes(left), b = segmentGraphemes(right);
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// Only the start of the word was typed, with 2 or more letters left off: an incomplete word (a full mistake).
function isIncompleteWord(original: WordToken, typed: WordToken) {
  const o = segmentGraphemes(original.normalizedCore), t = segmentGraphemes(typed.normalizedCore);
  return t.length >= 1 && o.length - t.length >= 2 && o.slice(0, t.length).join("") === t.join("");
}
// The word was typed in ALL CAPITALS though the passage doesn't have it so (a full mistake under SSC's rules).
function isAllCapsMisuse(original: WordToken, typed: WordToken) {
  const letters = typed.core.replace(/[^\p{L}]/gu, "");
  return letters.length >= 2 && /\p{Lu}/u.test(letters) && letters === letters.toLocaleUpperCase("en") && original.core !== original.core.toLocaleUpperCase("en");
}
// A small spelling slip (a HALF mistake) rather than a different or incomplete word (a FULL mistake).
function isSscSpellingSlip(original: WordToken, typed: WordToken) {
  if (original.normalizedCore === typed.normalizedCore) return true;
  const length = segmentGraphemes(original.normalizedCore).length;
  if (length <= 3) return false; // "in" for "is", "of"/"on", "the"/"they": a different word
  if (isIncompleteWord(original, typed)) return false;
  return swapAwareDistance(original.normalizedCore, typed.normalizedCore) <= (length >= 8 ? 2 : 1);
}
const FULL_STOP_PATTERN = /[.।॥]/gu;
// Under SSC's rules only a missing or misplaced full stop counts among punctuation; commas, quotes, hyphens don't.
function punctuationDiffers(original: WordToken, typed: WordToken, profile: ScoringProfile) {
  if (profile.stenoEvaluation === "ssc") return (original.punctuation.match(FULL_STOP_PATTERN)?.length ?? 0) !== (typed.punctuation.match(FULL_STOP_PATTERN)?.length ?? 0);
  return original.punctuation !== typed.punctuation;
}

// Whether a word-pair belongs to the "half-error" family at all -- same
// normalized core, within the minor-spelling edit-distance threshold, or
// recognized by the Devanagari-specific matra/halant/gender/vachan
// classifier below -- independent of which of its specific differences
// (capitalization, punctuation, ...) are actually being graded right now.
// Used to tell "this word has no differences in a graded category, so
// it's simply correct" apart from "this word is a real full-error
// substitution" -- see halfErrorCategories()'s doc comment for why that
// distinction matters.
//
// The Devanagari classifier check is not redundant with the edit-distance
// check above it: a halant difference typically changes how many
// grapheme clusters the word has at all (it merges or splits a
// conjunct), so the generic grapheme-based edit distance between two
// halant-different words can easily exceed maxDistance even though
// classifyDevanagariDifference() correctly recognizes them as a single,
// forgivable halant difference -- without this, toggling halant grading
// off would wrongly escalate a halant mistake to a full "substituted"
// error instead of forgiving it.
function isWithinHalfErrorFamily(original: WordToken, typed: WordToken, maxDistance: number, ssc = false) {
  return original.normalizedCore === typed.normalizedCore
    || (ssc ? isSscSpellingSlip(original, typed) : swapAwareDistance(original.normalizedCore, typed.normalizedCore) <= maxDistance)
    || classifyDevanagariDifference(original, typed) !== null;
}

const isDevanagariWord = (text: string) => /\p{Script=Devanagari}/u.test(text);
const DEVANAGARI_HALANT = "्"; // halant/virama -- joins consonants into a conjunct, or suppresses the inherent vowel
// The full set of Devanagari dependent vowel signs (matra) -- everything
// that can attach to a consonant to change which vowel sound it carries.
// Deliberately excludes the halant (handled as its own case) and marks
// like anusvara/visarga/nukta, which aren't vowel signs.
const DEVANAGARI_VOWEL_SIGNS = new Set([..."ािीुूृॄॅॆेैॉॊोौॕॖॗ"]);
// Word-final swaps (removed codepoints on the left of "|", inserted
// codepoints on the right) that most commonly mark Hindi grammatical
// gender agreement (masculine <-> feminine adjective/verb endings) or
// number/vachan agreement (singular <-> plural) -- the empty string on one
// side of the anusvara entries is the anusvara added for a plural verb
// form (e.g. is/are). This is a small, curated heuristic on the word's
// ending only -- not real morphological analysis, and it can't know
// whether the reference passage's own grammar was "correct"; it just
// flags when a typed word's ending matches one of these well-known swap
// patterns against the reference word, checked BEFORE the generic matra
// case so a recognized pair gets the more specific label. Deliberately
// not exhaustive.
const GENDER_SWAP_PAIRS = new Set(["ा|ी", "ी|ा", "आ|ई", "ई|आ"]); // aa-matra|ii-matra, ii-matra|aa-matra, AA|II, II|AA
const VACHAN_SWAP_PAIRS = new Set(["ा|े", "े|ा", "|ं", "ं|"]); // aa-matra|e-matra, e-matra|aa-matra, (nothing)|anusvara, anusvara|(nothing)

// Trims the common prefix/suffix off two codepoint arrays and returns just
// the differing middle region from each side -- a minimal, dependency-free
// diff (not a full edit-distance alignment) that's enough to answer "is
// the *entire* difference between these two words a single removed and/or
// inserted codepoint", which is exactly the shape a matra or halant
// mistake takes. Also reports whether that differing region reaches the
// end of the word (needed for the gender/vachan word-final check).
function trimCodepoints(a: string[], b: string[]) {
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start += 1;
  let endA = a.length, endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA -= 1; endB -= 1; }
  return { removed: a.slice(start, endA), inserted: b.slice(start, endB), wordFinal: endA === a.length && endB === b.length };
}

// The core of this feature: reduces the difference between two Devanagari
// words to "what codepoints were removed, and what were inserted" (via
// trimCodepoints above), then checks that reduced difference against
// halant/gender/vachan/matra shapes, in that priority order. Deliberately
// does NOT reuse segmentGraphemes()'s grapheme clusters here -- a halant
// difference typically changes how many graphemes the word even has (it
// merges or splits a conjunct), so comparing cluster-by-cluster would miss
// almost every real halant mistake; comparing raw codepoints after
// trimming the identical prefix/suffix catches it regardless of how the
// surrounding text re-clusters. Runs only when both words contain
// Devanagari script; English-script word pairs never reach this function,
// so English scoring is completely unaffected by any of this.
function classifyDevanagariDifference(original: WordToken, typed: WordToken): "matra" | "halant" | "gender" | "vachan" | null {
  if (!isDevanagariWord(original.core) || !isDevanagariWord(typed.core)) return null;
  const a = [...original.core.normalize("NFC")];
  const b = [...typed.core.normalize("NFC")];
  const { removed, inserted, wordFinal } = trimCodepoints(a, b);
  if (removed.length === 0 && inserted.length === 0) return null;
  if (removed.length === 1 && inserted.length === 0 && removed[0] === DEVANAGARI_HALANT) return "halant";
  if (inserted.length === 1 && removed.length === 0 && inserted[0] === DEVANAGARI_HALANT) return "halant";
  if (wordFinal) {
    const key = `${removed.join("")}|${inserted.join("")}`;
    if (GENDER_SWAP_PAIRS.has(key)) return "gender";
    if (VACHAN_SWAP_PAIRS.has(key)) return "vachan";
  }
  const isVowelSignOrEmpty = (codepoints: string[]) => codepoints.length <= 1 && codepoints.every((codepoint) => DEVANAGARI_VOWEL_SIGNS.has(codepoint));
  if (isVowelSignOrEmpty(removed) && isVowelSignOrEmpty(inserted)) return "matra";
  return null;
}

// Returns only the categories that are BOTH actually present as a
// difference AND currently graded. matra/halant/gender/vachan are three-
// state, not the plain on/off every other category uses: profile.<x> ===
// true grades it as its own labeled category (early return); === false
// means a stenography attempt explicitly unchecked it pre-test, so the
// difference is wholly forgiven (early return with nothing pushed, same
// "toggled off must mean forgive this difference" contract every other
// category follows -- callers combine this with isWithinHalfErrorFamily()
// to tell "no graded difference" (forgiven, status "correct") apart from
// "genuinely a different word" (status "substituted")); === undefined
// means this isn't a stenography context at all (a plain Hindi typing/
// exam/learn test), so instead of labeling it with a dictation-specific
// category name, fall through to the same generic edit-distance/
// minorSpelling check every other language already uses for small typos.
function halfErrorCategories(
  original: WordToken,
  typed: WordToken,
  profile: ScoringProfile,
): HalfErrorCategory[] {
  const categories: HalfErrorCategory[] = [];
  if (original.normalizedCore === typed.normalizedCore) {
    if (profile.capitalizationErrors !== false && original.core !== typed.core) categories.push("capitalization");
    if (profile.punctuationErrors !== false && punctuationDiffers(original, typed, profile)) categories.push("punctuation");
    return categories;
  }
  const devanagariCategory = classifyDevanagariDifference(original, typed);
  if (devanagariCategory) {
    const graded = devanagariCategory === "halant" ? profile.halantErrors
      : devanagariCategory === "matra" ? profile.matraErrors
      : devanagariCategory === "gender" ? profile.genderErrors
      : profile.vachanErrors;
    if (graded !== undefined) {
      if (graded) categories.push(devanagariCategory);
      if (profile.punctuationErrors !== false && punctuationDiffers(original, typed, profile)) categories.push("punctuation");
      return categories;
    }
  }
  if (
    profile.stenoEvaluation === "ssc"
      ? isSscSpellingSlip(original, typed)
      // Two neighbouring letters swapped ("lsited") is one spelling slip (a half mistake), like one wrong letter.
      : swapAwareDistance(original.normalizedCore, typed.normalizedCore) <= profile.minorSpellingMaxDistance
  ) {
    if (profile.minorSpellingErrors !== false) categories.push("minorSpelling");
    if (original.core !== typed.core && original.core.toLocaleLowerCase("en") === typed.core.toLocaleLowerCase("en")) {
      if (profile.capitalizationErrors !== false) categories.push("capitalization");
    }
    if (profile.punctuationErrors !== false && punctuationDiffers(original, typed, profile)) categories.push("punctuation");
  }
  return categories;
}

function substitutionCost(
  original: WordToken,
  typed: WordToken,
  profile: ScoringProfile,
) {
  if (original.raw === typed.raw) return 0;
  if (halfErrorCategories(original, typed, profile).length > 0) return 0.45;
  // A word within the half-error family but with no *graded* category
  // difference (every applicable category was toggled off) is forgiven --
  // it must align as a cheap "pair" match (cost 0), not fall through to
  // the full substitution cost, or a toggled-off category would silently
  // make that word MORE wrong instead of not counting at all.
  return isWithinHalfErrorFamily(original, typed, profile.minorSpellingMaxDistance, profile.stenoEvaluation === "ssc") ? 0 : 1;
}

function classifyRepeatedEntries(entries: WordAnalysisEntry[], originalWords: WordToken[]) {
  for (let start = 0; start < entries.length;) {
    if (entries[start].status !== "extra") { start += 1; continue; }
    let end = start + 1;
    while (end < entries.length && entries[end].status === "extra") end += 1;

    const insertionPoint = entries.slice(0, start).reduce((last, entry) =>
      entry.originalIndex === undefined ? last : Math.max(last, entry.originalIndex + 1), 0);
    const runLength = end - start;
    const following = entries.slice(end, end + runLength);
    if (following.length === runLength && following.every((entry, index) =>
      entry.originalIndex === insertionPoint + index &&
      entry.typed === entries[start + index].typed && entry.original === entry.typed
    )) {
      for (let index = 0; index < runLength; index += 1) {
        const extra = entries[start + index];
        const aligned = following[index];
        extra.status = "correct";
        extra.original = aligned.original;
        extra.originalIndex = aligned.originalIndex;
        extra.separatorAfter = aligned.separatorAfter;
        aligned.status = "repeated";
        aligned.original = undefined;
        aligned.originalIndex = undefined;
      }
      start = end + runLength;
      continue;
    }
    let offset = 0;
    while (offset < end - start) {
      let matchedLength = 0;
      const remaining = end - start - offset;
      const earliestNearby = Math.max(0, insertionPoint - 64);
      for (let length = remaining; length >= 1 && !matchedLength; length -= 1) {
        const typedSequence = entries.slice(start + offset, start + offset + length).map((entry) => entry.typed);
        for (let candidate = insertionPoint - length; candidate >= earliestNearby; candidate -= 1) {
          if (typedSequence.every((word, index) => word === originalWords[candidate + index]?.raw)) {
            matchedLength = length;
            break;
          }
        }
      }
      if (!matchedLength) { offset += 1; continue; }
      for (let index = 0; index < matchedLength; index += 1) entries[start + offset + index].status = "repeated";
      offset += matchedLength;
    }
    start = end;
  }
}

export function alignWords(
  passage: string,
  typedText: string,
  profile: ScoringProfile = DEFAULT_SCORING_PROFILE,
  includeUntypedWords = true,
): WordAnalysisEntry[] {
  const originalWords = tokenizeWords(passage);
  const typedWords = tokenizeWords(typedText);
  const rows = typedWords.length + 1;
  const columns = originalWords.length + 1;
  const costs = Array.from({ length: rows }, () => new Array<number>(columns));
  const exactMatches = Array.from({ length: rows }, () => new Array<number>(columns).fill(0));
  const moves = Array.from({ length: rows }, () => new Array<"pair" | "missing" | "extra" | "start" | "join" | "split">(columns));

  // canAlignEarlier below used to re-scan originalWords[0..originalIndex-2]
  // with .slice().some() on every DP cell, making this O(rows x columns x
  // columns) instead of O(rows x columns) -- a 700-word passage could take
  // tens of seconds. Since we only need "does any earlier occurrence
  // exist", the smallest occurrence index per word is enough.
  const firstOccurrenceIndex = new Map<string, number>();
  for (let index = 0; index < originalWords.length; index += 1) {
    const raw = originalWords[index].raw;
    if (!firstOccurrenceIndex.has(raw)) firstOccurrenceIndex.set(raw, index);
  }

  // Spacing mistakes INSIDE the text (21 Nov 2026): two passage words typed run together ("theorder" for "the
  // order") or one word broken by a space ("or der" for "order") are ONE spacing half mistake under every typing-
  // exam rule (SSC, CPCT, RSMSSB: "no space or extra space"), not a wrong word plus a missing / extra word (2 full
  // mistakes, as they used to be counted). The alignment gets two extra moves for them: "join" (2 passage words ->
  // 1 typed word) and "split" (1 passage word -> 2 typed words).
  const spacingForgiven = profile.spacingErrors === false || profile.stenoEvaluation === "ssc";
  const joinCost = spacingForgiven ? 0 : 0.45;
  const lower = (text: string) => text.toLocaleLowerCase("en");
  const originalPairs = originalWords.map((word, index) => index ? lower(originalWords[index - 1].raw + word.raw) : "");
  const typedPairs = typedWords.map((word, index) => index ? lower(typedWords[index - 1].raw + word.raw) : "");

  costs[0][0] = 0;
  moves[0][0] = "start";
  for (let originalIndex = 1; originalIndex < columns; originalIndex += 1) {
    costs[0][originalIndex] = originalIndex;
    moves[0][originalIndex] = "missing";
  }
  for (let typedIndex = 1; typedIndex < rows; typedIndex += 1) {
    costs[typedIndex][0] = typedIndex;
    moves[typedIndex][0] = "extra";
  }

  for (let typedIndex = 1; typedIndex < rows; typedIndex += 1) {
    for (let originalIndex = 1; originalIndex < columns; originalIndex += 1) {
      const pairCost =
        costs[typedIndex - 1][originalIndex - 1] +
        substitutionCost(originalWords[originalIndex - 1], typedWords[typedIndex - 1], profile);
      const missingCost = costs[typedIndex][originalIndex - 1] + 1;
      const extraCost = costs[typedIndex - 1][originalIndex] + 1;
      const best = Math.min(pairCost, missingCost, extraCost);
      costs[typedIndex][originalIndex] = best;
      const pairMatches = exactMatches[typedIndex - 1][originalIndex - 1] + (originalWords[originalIndex - 1].raw === typedWords[typedIndex - 1].raw ? 1 : 0);
      const missingMatches = exactMatches[typedIndex][originalIndex - 1];
      const extraMatches = exactMatches[typedIndex - 1][originalIndex];
      const mostMatches = Math.max(pairCost === best ? pairMatches : -1, missingCost === best ? missingMatches : -1, extraCost === best ? extraMatches : -1);
      const pairEligible = pairCost === best && pairMatches === mostMatches;
      const missingEligible = missingCost === best && missingMatches === mostMatches;
      const extraEligible = extraCost === best && extraMatches === mostMatches;
      const repeatsPrevious = originalIndex > 1 &&
        typedWords[typedIndex - 1].raw === originalWords[originalIndex - 2].raw;
      const earliestOccurrence = firstOccurrenceIndex.get(typedWords[typedIndex - 1].raw);
      const canAlignEarlier = earliestOccurrence !== undefined && earliestOccurrence < originalIndex - 1;
      moves[typedIndex][originalIndex] =
        repeatsPrevious && extraEligible ? "extra" :
        canAlignEarlier && missingEligible ? "missing" :
        pairEligible ? "pair" : missingEligible ? "missing" : "extra";
      exactMatches[typedIndex][originalIndex] = moves[typedIndex][originalIndex] === "pair" ? pairMatches : moves[typedIndex][originalIndex] === "missing" ? missingMatches : extraMatches;
      if (originalIndex >= 2 && originalPairs[originalIndex - 1] === lower(typedWords[typedIndex - 1].raw)) {
        const cost = costs[typedIndex - 1][originalIndex - 2] + joinCost;
        if (cost < costs[typedIndex][originalIndex]) {
          costs[typedIndex][originalIndex] = cost;
          moves[typedIndex][originalIndex] = "join";
          exactMatches[typedIndex][originalIndex] = exactMatches[typedIndex - 1][originalIndex - 2];
        }
      }
      if (typedIndex >= 2 && typedPairs[typedIndex - 1] === lower(originalWords[originalIndex - 1].raw)) {
        const cost = costs[typedIndex - 2][originalIndex - 1] + joinCost;
        if (cost < costs[typedIndex][originalIndex]) {
          costs[typedIndex][originalIndex] = cost;
          moves[typedIndex][originalIndex] = "split";
          exactMatches[typedIndex][originalIndex] = exactMatches[typedIndex - 2][originalIndex - 1];
        }
      }
    }
  }

  // Where in the passage the student stopped. Each exactly matched word counts 2 and each mistake (a passage word
  // jumped over is an omission) counts -1, so a skipped line followed by correct typing is still found ("first line /
  // last line"), but the last word or two typed can no longer jump to the same common words far later in the passage
  // and turn every word in between into an omission. It used to be "most exact matches first" (5 Dec 2026: BSF HCM
  // Exercise 78 -- "a while" matched ~70 words later, net 0 WPM; the same in a Hindi stenography result).
  // Ties: fewer mistakes, then the later word.
  const endScore = (candidate: number) => 2 * exactMatches[typedWords.length][candidate] - costs[typedWords.length][candidate];
  let typedIndex = typedWords.length;
  let originalIndex = 0;
  for (let candidate = 1; candidate < columns; candidate += 1) {
    const score = endScore(candidate), best = endScore(originalIndex);
    if (
      score > best ||
      (score === best && costs[typedIndex][candidate] <= costs[typedIndex][originalIndex])
    ) {
      originalIndex = candidate;
    }
  }
  const attemptedOriginalEnd = originalIndex;

  const entries: WordAnalysisEntry[] = [];
  while (typedIndex > 0 || originalIndex > 0) {
    const move = moves[typedIndex][originalIndex];
    if (move === "pair") {
      const original = originalWords[originalIndex - 1];
      const typed = typedWords[typedIndex - 1];
      const categories = halfErrorCategories(original, typed, profile);
      // A toggled-off category difference (categories.length === 0, but
      // still within the half-error family) is forgiven as "correct", not
      // escalated to "substituted" -- see halfErrorCategories()'s comment.
      const ssc = profile.stenoEvaluation === "ssc";
      const withinFamily = isWithinHalfErrorFamily(original, typed, profile.minorSpellingMaxDistance, ssc);
      // SSC: a word typed in ALL CAPITALS, or left incomplete, is a full mistake, not a half one.
      const sscFull = ssc && original.raw !== typed.raw && (isAllCapsMisuse(original, typed) || isIncompleteWord(original, typed));
      entries.push({
        id: `o${original.index}-t${typed.index}`,
        status: original.raw === typed.raw ? "correct" : sscFull ? "substituted" : categories.length ? "half-error" : withinFamily ? "correct" : "substituted",
        original: original.raw,
        typed: typed.raw,
        originalIndex: original.index,
        typedIndex: typed.index,
        halfErrorCategories: categories,
        separatorAfter: original.separatorAfter,
      });
      typedIndex -= 1;
      originalIndex -= 1;
    } else if (move === "join" || move === "split") {
      // One spacing half mistake for the whole group (indices are the group's LAST passage / typed word, so the
      // separator check after it and the repeated-word check see the right neighbours).
      const originals = move === "join" ? originalWords.slice(originalIndex - 2, originalIndex) : [originalWords[originalIndex - 1]];
      const typeds = move === "split" ? typedWords.slice(typedIndex - 2, typedIndex) : [typedWords[typedIndex - 1]];
      const last = originals[originals.length - 1], lastTyped = typeds[typeds.length - 1];
      const originalText = originals.map((word) => word.raw).join(" "), typedText = typeds.map((word) => word.raw).join(" ");
      const categories: HalfErrorCategory[] = spacingForgiven ? [] : ["spacing"];
      if (profile.capitalizationErrors !== false && originals.map((word) => word.raw).join("") !== typeds.map((word) => word.raw).join("")) categories.push("capitalization");
      entries.push({
        id: `o${last.index}-t${lastTyped.index}-${move}`,
        status: categories.length ? "half-error" : "correct",
        original: originalText,
        typed: typedText,
        originalIndex: last.index,
        typedIndex: lastTyped.index,
        halfErrorCategories: categories,
        separatorAfter: last.separatorAfter,
      });
      typedIndex -= move === "split" ? 2 : 1;
      originalIndex -= move === "join" ? 2 : 1;
    } else if (move === "missing") {
      const original = originalWords[originalIndex - 1];
      entries.push({ id: `o${original.index}-missing`, status: "missing", original: original.raw, originalIndex: original.index, halfErrorCategories: [], separatorAfter: original.separatorAfter });
      originalIndex -= 1;
    } else {
      const typed = typedWords[typedIndex - 1];
      entries.push({ id: `extra-t${typed.index}`, status: "extra", typed: typed.raw, typedIndex: typed.index, halfErrorCategories: [], separatorAfter: typed.separatorAfter });
      typedIndex -= 1;
    }
  }

  entries.reverse();
  classifyRepeatedEntries(entries, originalWords);
  for (let index = 0; index < entries.length - 1; index += 1) {
    const entry = entries[index];
    const next = entries[index + 1];
    if (
      entry.originalIndex !== undefined && entry.typedIndex !== undefined &&
      next.originalIndex === entry.originalIndex + 1 &&
      next.typedIndex === entry.typedIndex + 1 &&
      !separatorsEquivalent(originalWords[entry.originalIndex].separatorAfter, typedWords[entry.typedIndex].separatorAfter) &&
      profile.spacingErrors !== false && profile.stenoEvaluation !== "ssc"
    ) {
      if (!entry.halfErrorCategories.includes("spacing")) entry.halfErrorCategories = [...entry.halfErrorCategories, "spacing"];
      entry.typedSeparatorAfter = typedWords[entry.typedIndex].separatorAfter;
      if (entry.status === "correct") entry.status = "half-error";
    }
  }
  if (includeUntypedWords) {
    for (let index = attemptedOriginalEnd; index < originalWords.length; index += 1) {
      const original = originalWords[index];
      entries.push({ id: `o${original.index}-remaining`, status: "remaining", original: original.raw, originalIndex: original.index, halfErrorCategories: [], separatorAfter: original.separatorAfter });
    }
  }
  return entries;
}

const FULL_MISTAKE_STATUSES = new Set<WordEntryStatus>(["missing", "extra", "repeated", "substituted"]);

// AIIMS's NOTE 1: at most 1 full-mistake-equivalent penalty per word. A
// full-status entry already equals the cap on its own -- any half
// categories riding along on the same entry (e.g. a substituted word that
// also picked up "spacing" from the separator-mismatch pass) are dropped
// entirely, matching the PDF's own worked example ("2 Half & 1 Full
// Mistakes... treated as 1 Full Mistake"). Otherwise, at most 2 half
// categories count (2 x 0.5 = 1.0, the cap) -- a third-and-beyond is
// dropped. Kept as plain integers (never fractional) so fullErrors/
// halfErrors stay meaningful mistake COUNTS and totalPenalty's existing
// formula needs no change at all. When minorSpellingIsFullMistake is set,
// a "minorSpelling" category on a half-error entry is promoted to a full-
// mistake count instead of a half one, exactly like a genuine wrong word,
// before the cap (if any) is applied. Exported so guidePenaltyTotal and
// the results page's per-entry penalty popup can use this exact same
// rule instead of their own, simpler (and, for capMistakeUnitsPerWord
// profiles, wrong) per-entry assumption.
export function entryMistakeUnits(entry: WordAnalysisEntry, profile: ScoringProfile): { full: number; half: number } {
  if (FULL_MISTAKE_STATUSES.has(entry.status)) return { full: 1, half: 0 };
  // B24 (owner, 5 Dec 2026): in SSC stenography every word of the passage that was not typed (the untyped ending) is an
  // omission -- a full mistake -- as in the real exam. Results already saved keep their frozen score.
  if (entry.status === "remaining" && profile.stenoEvaluation === "ssc") return { full: 1, half: 0 };
  if (entry.status !== "half-error") return { full: 0, half: 0 };
  if (profile.stenoEvaluation === "ssc") {
    const punctuation = entry.halfErrorCategories.includes("punctuation") ? 1 : 0;
    return { full: 0, half: Math.min(1, entry.halfErrorCategories.length - punctuation) + punctuation };
  }
  const promotedSpelling = profile.minorSpellingIsFullMistake === true && entry.halfErrorCategories.includes("minorSpelling");
  const remainingHalfCategories = promotedSpelling ? entry.halfErrorCategories.length - 1 : entry.halfErrorCategories.length;
  if (profile.capMistakeUnitsPerWord) {
    if (promotedSpelling) return { full: 1, half: 0 };
    return { full: 0, half: Math.min(remainingHalfCategories, 2) };
  }
  return { full: promotedSpelling ? 1 : 0, half: remainingHalfCategories };
}

export function analyzeTyping(
  passage: string,
  typedText: string,
  profile: ScoringProfile = DEFAULT_SCORING_PROFILE,
  includeUntypedWords = true,
): TypingAnalysis {
  const entries = alignWords(passage, typedText, profile, includeUntypedWords);
  const categoryCounts: ErrorCategoryCounts = { missing: 0, extra: 0, repeated: 0, substituted: 0, capitalization: 0, punctuation: 0, spacing: 0, minorSpelling: 0, matra: 0, halant: 0, gender: 0, vachan: 0 };
  const counts = { correct: 0, substituted: 0, missing: 0, remaining: 0, extra: 0, repeated: 0, halfError: 0 };
  const repeated = new Map<string, number>();

  for (const entry of entries) {
    if (entry.status === "correct") counts.correct += 1;
    if (entry.status === "missing") { counts.missing += 1; categoryCounts.missing += 1; }
    if (entry.status === "remaining") counts.remaining += 1;
    if (entry.status === "extra") { counts.extra += 1; categoryCounts.extra += 1; }
    if (entry.status === "repeated") { counts.repeated += 1; categoryCounts.repeated += 1; }
    if (entry.status === "substituted") { counts.substituted += 1; categoryCounts.substituted += 1; }
    if (entry.status === "half-error") counts.halfError += 1;
    for (const category of entry.halfErrorCategories) categoryCounts[category] += 1;
    if (entry.status !== "correct" && entry.status !== "remaining") {
      const label = entry.status === "missing" ? `Missing: ${entry.original}` : entry.status === "extra" ? `Extra: ${entry.typed}` : entry.status === "repeated" ? `Repeated: ${entry.typed}` : `${entry.original} → ${entry.typed}`;
      repeated.set(label, (repeated.get(label) ?? 0) + 1);
    }
  }

  // The legacy two-expression sums below are kept as a literal, untouched
  // branch for every profile that sets neither new flag -- mathematically
  // equivalent to summing entryMistakeUnits() over every entry today, but
  // that equivalence depends on ErrorCategoryCounts listing every
  // HalfErrorCategory and WordEntryStatus gaining no new mistake status,
  // both of which have changed before in this file's history (matra/
  // halant/gender/vachan). A flagged profile switches to the per-entry
  // reduce, which is the only way to express AIIMS's per-word cap at all.
  let fullErrors: number;
  let halfErrors: number;
  if (profile.minorSpellingIsFullMistake || profile.capMistakeUnitsPerWord || profile.stenoEvaluation === "ssc") {
    let fullUnits = 0;
    let halfUnits = 0;
    for (const entry of entries) {
      const units = entryMistakeUnits(entry, profile);
      fullUnits += units.full;
      halfUnits += units.half;
    }
    fullErrors = fullUnits;
    halfErrors = halfUnits;
  } else {
    fullErrors = counts.missing + counts.extra + counts.repeated + counts.substituted;
    halfErrors = categoryCounts.capitalization + categoryCounts.punctuation + categoryCounts.spacing + categoryCounts.minorSpelling + categoryCounts.matra + categoryCounts.halant + categoryCounts.gender + categoryCounts.vachan;
  }
  const remainingEntries = entries.filter((entry) => entry.status === "remaining");
  return {
    entries,
    counts,
    categoryCounts,
    fullErrors,
    halfErrors,
    totalPenalty: fullErrors * profile.fullErrorPenalty + halfErrors * profile.halfErrorPenalty,
    remainingWords: remainingEntries.length,
    remainingCharacters: segmentGraphemes(remainingEntries.map((entry) => `${entry.original ?? ""}${entry.separatorAfter ?? ""}`).join("")).length,
    topRepeatedMistakes: [...repeated.entries()].map(([label, count]) => ({ label, count })).sort((left, right) => right.count - left.count || left.label.localeCompare(right.label)).slice(0, 5),
  };
}

export type TypingScore = {
  totalCharacters: number;
  correctCharacters: number;
  incorrectCharacters: number;
  accuracy: number;
  fiveCharacterWords: number;
  spaceWords: number;
  grossWpm: number;
  netWpm: number;
  efficiency: number;
  correctWords: number;
  elapsedSeconds: number;
  analysis: TypingAnalysis;
  passed: boolean;
};

/**
 * Aligns the typed text to any prefix of the passage. The untyped suffix is
 * intentionally free, so live results do not count text the student has not
 * had a chance to type. Insertions, omissions, and substitutions each count
 * as one error without shifting the rest of the passage out of alignment.
 */
export function getAlignment(typedText: string, passage: string) {
  const typedUnits = segmentGraphemes(typedText);
  const targetUnits = segmentGraphemes(passage);
  const typedLength = typedUnits.length;
  const targetLength = targetUnits.length;
  let previousCosts = new Array<number>(targetLength + 1);
  let previousMatches = new Array<number>(targetLength + 1);

  for (let index = 0; index <= targetLength; index += 1) {
    previousCosts[index] = index;
    previousMatches[index] = 0;
  }

  for (let typedIndex = 1; typedIndex <= typedLength; typedIndex += 1) {
    const costs = new Array<number>(targetLength + 1);
    const matches = new Array<number>(targetLength + 1);
    costs[0] = typedIndex;
    matches[0] = 0;

    for (let targetIndex = 1; targetIndex <= targetLength; targetIndex += 1) {
      const sameCharacter = typedUnits[typedIndex - 1] === targetUnits[targetIndex - 1];
      let cost = previousCosts[targetIndex - 1] + (sameCharacter ? 0 : 1);
      let matchCount = previousMatches[targetIndex - 1] + (sameCharacter ? 1 : 0);
      const insertedCost = previousCosts[targetIndex] + 1;
      const insertedMatches = previousMatches[targetIndex];
      const omittedCost = costs[targetIndex - 1] + 1;
      const omittedMatches = matches[targetIndex - 1];

      if (insertedCost < cost || (insertedCost === cost && insertedMatches > matchCount)) {
        cost = insertedCost;
        matchCount = insertedMatches;
      }
      if (omittedCost < cost || (omittedCost === cost && omittedMatches > matchCount)) {
        cost = omittedCost;
        matchCount = omittedMatches;
      }

      costs[targetIndex] = cost;
      matches[targetIndex] = matchCount;
    }

    previousCosts = costs;
    previousMatches = matches;
  }

  let errorCount = previousCosts[0];
  let correctCharacters = previousMatches[0];
  for (let index = 1; index <= targetLength; index += 1) {
    if (
      previousCosts[index] < errorCount ||
      (previousCosts[index] === errorCount && previousMatches[index] > correctCharacters)
    ) {
      errorCount = previousCosts[index];
      correctCharacters = previousMatches[index];
    }
  }

  return { correctCharacters, errorCount };
}

export function calculateTypingScore({
  typedText,
  passage,
  elapsedSeconds,
  wordMethod,
  scoringProfile = DEFAULT_SCORING_PROFILE,
  includeUntypedWords = false,
}: {
  typedText: string;
  passage: string;
  elapsedSeconds: number;
  wordMethod: WordMethod;
  scoringProfile?: ScoringProfile;
  includeUntypedWords?: boolean;
}): TypingScore {
  // Strokes (key depressions) are counted per character, as exam software counts them: a Hindi conjunct or a
  // consonant with its matra takes several keys ("प्र" = प ् र, "कि" = क ि), so counting grapheme clusters (one per
  // syllable) made Hindi gross/net speed about 40% too low and tripped AIIMS's minimum-strokes rule for students
  // who had typed enough. English is unchanged (one character = one grapheme). The character-accuracy figure still
  // compares grapheme clusters, the unit the alignment below works in.
  const totalCharacters = Array.from(typedText).length;
  const typedGraphemes = segmentGraphemes(typedText).length;
  const { correctCharacters } = getAlignment(typedText, passage);
  const incorrectCharacters = Math.max(0, typedGraphemes - correctCharacters);
  const elapsedMinutes = Math.max(elapsedSeconds / 60, 1 / 60);
  const spaceWords = countSpaceWords(typedText);
  const fiveCharacterWords = Math.floor(totalCharacters / 5);
  const grossWordCount = wordMethod === "characters" ? totalCharacters / 5 : spaceWords;
  const grossSpeed = grossWordCount / elapsedMinutes;
  const grossWpm = Math.round(grossSpeed);
  const analysis = analyzeTyping(passage, typedText, scoringProfile, includeUntypedWords);
  // RRB NTPC's real formula forgives errorRelaxationPercent% of grossWordCount
  // worth of mistakes before any penalty applies at all; UPSSSC's forgives a
  // FLAT errorGraceCount of mistakes instead, regardless of words typed (see
  // ScoringProfile's own doc comments for the exact derivations) -- both are
  // zero for every profile that doesn't set them, leaving effectivePenalty
  // === analysis.totalPenalty and this line's behavior completely unchanged
  // from before either field existed.
  const relaxationPoints = (scoringProfile.errorRelaxationPercent ? (scoringProfile.errorRelaxationPercent / 100) * grossWordCount * scoringProfile.fullErrorPenalty : 0)
    + (scoringProfile.errorGraceCount ? scoringProfile.errorGraceCount * scoringProfile.fullErrorPenalty : 0);
  const effectivePenalty = Math.max(0, analysis.totalPenalty - relaxationPoints);
  // From the unrounded gross speed (AIIMS: net = (strokes - penalty) / (5 x minutes)), so rounding gross first can't
  // move net speed across the qualifying line.
  const netWpm = Math.max(Math.round(grossSpeed - effectivePenalty / elapsedMinutes), 0);
  const efficiency = grossWpm > 0 ? Math.min(100, Math.round((netWpm / grossWpm) * 100)) : 100;
  // AIIMS's real Accuracy = Net Speed / Gross Speed x 100 is already
  // exactly what `efficiency` above computes -- accuracyFromSpeedRatio
  // just reports that same figure as `accuracy` instead of this
  // platform's default character-based definition. Undefined/false for
  // every other profile leaves this expression byte-identical to before.
  const accuracyMethod = accuracyMethodOf(scoringProfile);
  const { counts } = analysis;
  const wordsTyped = counts.correct + counts.substituted + counts.extra + counts.repeated + counts.halfError;
  const twoDecimals = (value: number) => Math.round(value * 100) / 100;
  const accuracy = accuracyMethod === "speedRatio"
    ? efficiency
    : accuracyMethod === "errorPercent"
      ? grossWordCount > 0 ? twoDecimals(Math.min(100, Math.max(0, 100 - ((analysis.fullErrors + analysis.halfErrors / 2) / grossWordCount) * 100))) : 100
      : accuracyMethod === "correctWords"
        ? wordsTyped > 0 ? twoDecimals((counts.correct / wordsTyped) * 100) : 100
        : totalCharacters > 0
          ? Math.round((correctCharacters / (correctCharacters + incorrectCharacters)) * 100)
          : 100;
  const safeAccuracy = Number.isFinite(accuracy) ? accuracy : 0;

  return {
    totalCharacters,
    correctCharacters,
    incorrectCharacters,
    accuracy: safeAccuracy,
    fiveCharacterWords,
    spaceWords,
    grossWpm,
    netWpm,
    efficiency,
    correctWords: analysis.counts.correct,
    elapsedSeconds,
    analysis,
    passed: scoringProfile.stenoPassRule
      ? safeAccuracy >= scoringProfile.passAccuracy && analysis.entries.every((entry) => entry.status !== "remaining")
      : netWpm >= scoringProfile.passNetWpm && safeAccuracy >= scoringProfile.passAccuracy,
  };
}

export function isAllowedTypingEdit({
  previousValue,
  nextValue,
  selectionStart,
  selectionEnd,
  mode,
  maximumLength,
}: {
  previousValue: string;
  nextValue: string;
  selectionStart: number;
  selectionEnd: number;
  mode: BackspaceMode;
  maximumLength: number;
}) {
  if (nextValue.length > maximumLength) {
    return false;
  }

  const removedText = previousValue.slice(selectionStart, selectionEnd);
  if (!removedText) {
    return true;
  }
  if (mode === "full") {
    return true;
  }
  if (mode === "disabled") {
    return false;
  }
  if (mode === "twoWord") {
    // Everything from the start of the deletion to the end of the text may cross at most one word gap: the
    // current word and the one before it can be corrected, anything earlier is locked.
    return (previousValue.slice(selectionStart).match(/\s+/g)?.length ?? 0) <= 1;
  }

  return !/\s/.test(removedText);
}

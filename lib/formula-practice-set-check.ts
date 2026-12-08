// Formula Practice on the full Excel screen: checks a student's sheet the way the Excel tests are marked -- a column
// question is right only when every row of its range holds a formula that gives the right value (the formula filled
// down), and a single-cell question when that cell does. No questions or answers live here: the page passes them to
// students with access only, and client code imports just this checker.
import { computedCellValue, type FormulaCache, type SheetCells } from "./excel-formula.ts";
import { shiftFormula } from "./excel-sheet-model.ts";
import { functionsIn } from "./formula-practice-check.ts";

export type SetQuestion = {
  id: string; // "N3"; also the key of the saved progress
  prompt: string; // worded like the Excel test questions
  hint?: string; // Hindi
  range: string; // "I2:I41" (fill down) or "P2" (one cell)
  answer: string; // the model formula for the range's first cell
  uses: string[]; // functions the formula must use
  mustContain?: string[]; // operators the question is about (^ % &)
  label?: string; // the question's label cell text, shown in the sheet (booklet sets)
  page?: number; // booklet page (booklet sets)
  card?: string; // the booklet card that teaches it (booklet sets; lib/formula-guide.ts key)
};
export type PracticeSetKind = "booklet" | "exam";
export type PracticeSetSummary = { id: string; title: string; kind: PracticeSetKind; intro: string; timed?: boolean; page?: number; questionIds: string[] };

const REF = /^([A-Z]{1,3})([0-9]+)$/;
const colNumber = (letters: string) => [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const colLetters = (n: number) => { let s = ""; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

/** The cells of a range, top to bottom, left to right, each with its offset from the first cell. */
export function rangeCells(range: string): { ref: string; dRow: number; dCol: number }[] {
  const [from, to = from] = range.toUpperCase().replace(/\$/g, "").split(":");
  const a = from.match(REF), b = to.match(REF);
  if (!a || !b) return [];
  const r1 = Number(a[2]), r2 = Number(b[2]), c1 = colNumber(a[1]), c2 = colNumber(b[1]);
  const out: { ref: string; dRow: number; dCol: number }[] = [];
  for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) out.push({ ref: `${colLetters(c)}${r}`, dRow: r - r1, dCol: c - c1 });
  return out;
}

const stripQuoted = (formula: string) => formula.replace(/"(?:[^"]|"")*"/g, '""');
const hasCellRef = (formula: string) => /\$?[A-Z]{1,3}\$?[0-9]{1,5}(?![0-9(])/.test(stripQuoted(formula).toUpperCase());
const isError = (value: unknown) => typeof value === "string" && /^#[A-Z0-9/!?.]+$/.test(value);
const same = (a: number | string | null, b: number | string | null) =>
  typeof b === "number" ? typeof a === "number" && Math.abs(a - b) < 1e-6 : String(a ?? "") === String(b ?? "");

/** The sheet as the model answer leaves it: the starting data plus every question's formula filled across its range. */
export function modelValues(original: SheetCells, questions: SetQuestion[]): Record<string, number | string | null> {
  const sheet: SheetCells = { ...original };
  for (const q of questions) for (const cell of rangeCells(q.range)) sheet[cell.ref] = { value: null, formula: shiftFormula(q.answer, cell.dRow, cell.dCol) };
  const cache: FormulaCache = new Map();
  const values: Record<string, number | string | null> = {};
  for (const q of questions) for (const cell of rangeCells(q.range)) values[cell.ref] = computedCellValue(cell.ref, sheet, undefined, cache);
  return values;
}

export type SetCheckReason = "empty" | "partial" | "not-formula" | "missing-function" | "missing-operator" | "no-reference" | "error" | "wrong";
export type SetCheck =
  | { ok: true; cells: number }
  | { ok: false; reason: SetCheckReason; ref: string; cells: number; right: number; value?: number | string | null; expected?: number | string | null; detail?: string; formula?: string; first?: string; model?: string };

/** Checks every question against the student's sheet. The starting data always counts as given (a cell of it typed
 *  over by mistake does not spoil the answers), so only the formulas the student wrote are judged. */
export function checkPracticeSet(questions: SetQuestion[], original: SheetCells, student: SheetCells, expected = modelValues(original, questions)): Record<string, SetCheck> {
  const sheet: SheetCells = {};
  for (const [ref, cell] of Object.entries(student)) sheet[ref] = { value: cell.value ?? null, formula: cell.formula ?? null };
  for (const [ref, cell] of Object.entries(original)) sheet[ref] = { value: cell.value, formula: cell.formula };
  const cache: FormulaCache = new Map();
  const results: Record<string, SetCheck> = {};
  for (const q of questions) {
    const cells = rangeCells(q.range);
    const filled = cells.filter((c) => { const s = sheet[c.ref]; return s && (s.formula || (s.value !== null && s.value !== "")); });
    if (!filled.length) { results[q.id] = { ok: false, reason: "empty", ref: cells[0]?.ref ?? q.range, cells: cells.length, right: 0 }; continue; }
    let right = 0;
    let problem: Extract<SetCheck, { ok: false }> | null = null;
    for (const c of cells) {
      const cell = sheet[c.ref];
      const fail = (reason: SetCheckReason, extra: Partial<Extract<SetCheck, { ok: false }>> = {}) => {
        problem ??= { ok: false, reason, ref: c.ref, cells: cells.length, right: 0, formula: cell?.formula ?? undefined, first: sheet[cells[0].ref]?.formula ?? undefined, model: shiftFormula(q.answer, c.dRow, c.dCol) ?? undefined, ...extra };
      };
      const formula = cell?.formula?.trim() ?? "";
      if (!cell || (!formula && (cell.value === null || cell.value === ""))) { fail("partial"); continue; }
      if (!formula.startsWith("=")) { fail("not-formula", { value: cell.value }); continue; }
      const used = functionsIn(formula);
      const missing = q.uses.find((fn) => !used.includes(fn));
      if (missing) { fail("missing-function", { detail: missing }); continue; }
      const op = q.mustContain?.find((symbol) => !stripQuoted(formula).includes(symbol));
      if (op) { fail("missing-operator", { detail: op }); continue; }
      if (hasCellRef(q.answer) && !hasCellRef(formula)) { fail("no-reference"); continue; }
      const value = computedCellValue(c.ref, sheet, undefined, cache) ?? 0;
      const want = expected[c.ref] ?? null;
      if (isError(value) && !same(value, want)) { fail("error", { value }); continue; }
      if (!same(value, want)) { fail("wrong", { value, expected: want }); continue; }
      right += 1;
    }
    results[q.id] = problem ? { ...(problem as Extract<SetCheck, { ok: false }>), right } : { ok: true, cells: cells.length };
  }
  return results;
}

// ---------- what went wrong, in the student's words ----------
const argsOf = (formula: string, fn: string): string[] | null => {
  const text = formula.toUpperCase(), at = text.search(new RegExp(`\\b${fn}\\s*\\(`));
  if (at < 0) return null;
  const args: string[] = [];
  let depth = 0, quoted = false, current = "";
  for (let i = text.indexOf("(", at) + 1; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') quoted = !quoted;
    if (!quoted && ch === "(") depth++;
    if (!quoted && ch === ")") { if (depth === 0) { args.push(current.trim()); return args; } depth--; }
    if (!quoted && depth === 0 && ch === ",") { args.push(current.trim()); current = ""; continue; }
    current += ch;
  }
  return args;
};
const rangesIn = (formula: string) => [...stripQuoted(formula).toUpperCase().replace(/\$/g, "").matchAll(/([A-Z]{1,3})([0-9]+):([A-Z]{1,3})([0-9]+)/g)].map((m) => ({ c1: m[1], r1: Number(m[2]), c2: m[3], r2: Number(m[4]) }));
// Rows of the references that move when filled down (no $ before the row number).
const relativeRows = (formula: string) => [...stripQuoted(formula).toUpperCase().matchAll(/(?<![A-Z$])\$?[A-Z]{1,3}([0-9]+)(?![0-9(])/g)].map((m) => Number(m[1]));

/** A teacher's tip for the most common Excel-test mistakes, worked out from the student's formula and the model. */
export function mistakeTip(result: SetCheck, question: SetQuestion): string | null {
  if (result.ok || !result.formula) return null;
  const mine = result.formula.toUpperCase(), model = (result.model ?? question.answer).toUpperCase();
  const column = question.range.includes(":");
  if (result.reason === "error" && result.value === "#NAME?" && model.includes('"')) return 'Text को formula में हमेशा " " (double quotes) में लिखें, जैसे "Pass"।';
  for (const fn of ["VLOOKUP", "HLOOKUP"]) {
    const a = argsOf(mine, fn), b = argsOf(model, fn);
    if (!a || !b) continue;
    if (a[2] !== undefined && b[2] !== undefined && a[2] !== b[2]) return `${fn} का तीसरा हिस्सा (column/row number) देखें: table के पहले ${fn === "VLOOKUP" ? "column" : "row"} से गिनें, पहला = 1।`;
    if (b[3] === "FALSE" && !(a[3] === "FALSE" || a[3] === "0")) return `${fn} के आख़िर में FALSE लगाएँ (exact match) — उसके बिना Excel मिलती-जुलती value उठा लेता है।`;
  }
  if (column && question.answer.includes("$") && !(result.first ?? mine).includes("$") && (result.reason === "wrong" || result.reason === "error"))
    return "Range पर $ नहीं लगाया — नीचे fill करने पर range भी खिसक जाती है। Range लिखकर F4 दबाएँ: $I$2:$I$41 जैसा।";
  const myRanges = rangesIn(mine), modelRanges = rangesIn(model);
  for (const r of myRanges) {
    const same = modelRanges.find((m) => m.c1 === r.c1 && m.c2 === r.c2 && m.r1 === r.r1 && m.r2 !== r.r2);
    if (same) return `Range ${r.c1}${r.r1}:${r.c2}${r.r2} अधूरी है — data row ${same.r2} तक है।`;
  }
  if (column && result.reason === "wrong") {
    const row = Number(result.ref.replace(/^[A-Z]+/, ""));
    const wantRows = relativeRows(model), myRows = relativeRows(mine);
    if (wantRows.includes(row) && myRows.length && !myRows.includes(row)) return `${result.ref} का formula row ${row} के cells नहीं पढ़ रहा (row ${myRows[0]} पढ़ रहा है)। Formula row 2 से शुरू करके नीचे fill करें।`;
  }
  const v = result.value, e = result.expected;
  if (typeof v === "number" && typeof e === "number" && e !== 0) {
    if (Math.abs(v / 100 - e) < 1e-6 || Math.abs(v * 100 - e) < 1e-6) return "Answer 100 गुना छोटा/बड़ा है — % वाला हिसाब देखें (×100 या % sign)।";
    if (Math.abs(v - e) < 1 && /ROUND/.test(model)) return "Answer लगभग सही है — ROUND में decimal places की गिनती देखें।";
  }
  if (typeof v === "string" && typeof e === "string") {
    if (v.toLowerCase() === e.toLowerCase()) return `Spelling सही है पर capital/small letters नहीं — "${e}" ठीक ऐसे ही लिखें।`;
    if (v.trim() === e.trim()) return "Quotes के अंदर फ़ालतू space है।";
  }
  if (/[<>]=?/.test(model) && result.reason === "wrong") return "शर्त (>, >=, <, <=) और कौन-सी value पहले आती है, फिर से देखें।";
  return null;
}

const FUNCTION_MEANING: Record<string, string> = {
  SUM: "जोड़", AVERAGE: "औसत", MAX: "सबसे बड़ा", MIN: "सबसे छोटा", ROUND: "दशमलव ठीक करना", IF: "शर्त पूरी हो तो एक, वरना दूसरा", AND: "सारी शर्तें सही", OR: "कोई एक शर्त सही",
  RANK: "क्रम (1 = सबसे बड़ा)", COUNTIF: "शर्त वाले cells गिनना", COUNTIFS: "कई शर्तों से गिनना", SUMIF: "शर्त वाले cells का जोड़", SUMIFS: "कई शर्तों से जोड़", AVERAGEIF: "शर्त वाला औसत", AVERAGEIFS: "कई शर्तों से औसत",
  INDEX: "range में n-वीं value", MATCH: "value की position", VLOOKUP: "पहले column में ढूँढकर उसी row की value", HLOOKUP: "पहली row में ढूँढकर उसी column की value", IFERROR: "error हो तो दूसरी value",
  PROPER: "हर शब्द का पहला अक्षर बड़ा", UPPER: "सब capital", LOWER: "सब small", TRIM: "फ़ालतू spaces हटाना", LEFT: "बाएँ से अक्षर", RIGHT: "दाएँ से अक्षर", MID: "बीच से अक्षर", LEN: "अक्षर गिनना", FIND: "अक्षर की position",
  YEAR: "तारीख़ से साल", MONTH: "तारीख़ से महीना", DAY: "तारीख़ से दिन", DATE: "साल, महीना, दिन से तारीख़", DATEDIF: "दो तारीख़ों के बीच साल/महीने/दिन", TODAY: "आज की तारीख़",
  COUNT: "numbers गिनना", COUNTA: "भरे cells गिनना", COUNTBLANK: "खाली cells गिनना", LARGE: "n-वाँ सबसे बड़ा", SMALL: "n-वाँ सबसे छोटा", PRODUCT: "गुणा", MOD: "शेषफल", ABS: "हमेशा positive",
};
/** After a right answer: what each part of the model formula does, in Hindi. */
export function formulaParts(question: SetQuestion): string[] {
  const parts = functionsIn(question.answer).filter((fn) => FUNCTION_MEANING[fn]).map((fn) => `${fn} = ${FUNCTION_MEANING[fn]}`);
  if (question.answer.includes("$")) parts.push("$ = fill करने पर range अपनी जगह रहे");
  if (stripQuoted(question.answer).includes("&")) parts.push("& = text जोड़ना");
  if (stripQuoted(question.answer).includes("%")) parts.push("% = 100 से भाग");
  return parts;
}

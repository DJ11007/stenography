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
  | { ok: false; reason: SetCheckReason; ref: string; cells: number; right: number; value?: number | string | null; expected?: number | string | null; detail?: string };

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
      const fail = (reason: SetCheckReason, extra: Partial<Extract<SetCheck, { ok: false }>> = {}) => { problem ??= { ok: false, reason, ref: c.ref, cells: cells.length, right: 0, ...extra }; };
      const cell = sheet[c.ref];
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

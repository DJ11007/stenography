// Formula Practice: the booklet's sample sheet and the answer checker. No questions or answers here, so client code
// can import it without shipping the booklet's answers to everyone.
import { computedCellValue, type SheetCells } from "./excel-formula.ts";

export type PracticeFormat = "date" | "time";
export type PracticeQuestion = {
  id: string; // "A1" … "M16"; also the key of the saved progress
  section: string;
  prompt: string;
  cell: string; // where the student writes the formula
  answer: string; // the booklet's formula
  expected: number | string;
  uses: string[]; // functions the formula must use
  mustContain?: string[]; // operators the question is about (^ % &)
  format?: PracticeFormat;
  hint?: string;
  page: number; // booklet page
  card?: string; // the booklet card that teaches it (lib/formula-guide.ts key)
};
export type PracticeSection = { id: string; title: string; page: number; intro?: string; timed?: boolean };

export const serial = (d: number, m: number, y: number) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;

export const SAMPLE_HEAD = ["Roll No", "Name", "Gender", "City", "Hindi", "English", "Total", "DOB"];
export const SAMPLE_ROWS: [number, string, string, string, number, number, number, number][] = [
  [101, "rahul sharma", "M", "Jaipur", 72, 65, 137, serial(15, 8, 2002)],
  [102, "Priya Meena", "F", "Ajmer", 85, 91, 176, serial(2, 1, 2003)],
  [103, " amit   kumar ", "M", "Jaipur", 38, 55, 93, serial(21, 11, 2001)],
  [104, "Neha Gupta", "F", "Kota", 64, 47, 111, serial(30, 6, 2002)],
  [105, "Suresh Bairwa", "M", "Ajmer", 91, 88, 179, serial(10, 3, 2000)],
  [106, "Kavita Saini", "F", "Jaipur", 55, 36, 91, serial(25, 12, 2003)],
  [107, "Manoj Yadav", "M", "Kota", 47, 72, 119, serial(5, 9, 2001)],
  [108, "Pooja Sharma", "F", "Jaipur", 80, 84, 164, serial(18, 4, 2002)],
];
export const SAMPLE_COLUMNS = ["A", "B", "C", "D", "E", "F", "G", "H"];
export const DATE_COLUMN = "H";

export function sampleCells(): SheetCells {
  const cells: SheetCells = {};
  SAMPLE_HEAD.forEach((head, i) => { cells[`${SAMPLE_COLUMNS[i]}1`] = { value: head, formula: null }; });
  SAMPLE_ROWS.forEach((row, r) => row.forEach((value, c) => { cells[`${SAMPLE_COLUMNS[c]}${r + 2}`] = { value, formula: null }; }));
  return cells;
}

const FUNCTION_CALL = /([A-Z][A-Z0-9.]*)\s*\(/g;
const stripQuoted = (formula: string) => formula.replace(/"(?:[^"]|"")*"/g, '""');
export const functionsIn = (formula: string) => [...new Set([...stripQuoted(formula).toUpperCase().matchAll(FUNCTION_CALL)].map((m) => m[1]))];
const CELL_IN_FORMULA = /\$?([A-Z]{1,2})\$?([0-9]{1,3})(?![0-9(])/g;
const hasCellRef = (formula: string) => [...stripQuoted(formula).toUpperCase().matchAll(CELL_IN_FORMULA)].length > 0;

/** The answer cell: column J, on the row the question is about (the first single cell it reads), else row 2. */
export function answerCell(formula: string): string {
  const text = stripQuoted(formula).toUpperCase().replace(/\$/g, "");
  const single = text.match(/(?<![:A-Z])[A-H]([2-9])(?![0-9:])/);
  return `J${single ? single[1] : 2}`;
}

export type CheckResult =
  | { ok: true; value: number | string }
  | { ok: false; reason: "empty" | "not-formula" | "missing-function" | "missing-operator" | "no-reference" | "error" | "wrong"; value?: number | string; detail?: string };

/** Checks a student's formula as a teacher would: it must be a formula, use the function the question teaches,
 *  read the sheet when the booklet's answer does, and give the booklet's result on the sample sheet. */
export function checkPracticeAnswer(question: Pick<PracticeQuestion, "answer" | "expected" | "uses" | "mustContain" | "cell">, input: string, cells: SheetCells = sampleCells()): CheckResult {
  const formula = input.trim();
  if (!formula) return { ok: false, reason: "empty" };
  if (!formula.startsWith("=")) return { ok: false, reason: "not-formula" };
  const used = functionsIn(formula);
  const missing = question.uses.find((fn) => !used.includes(fn));
  if (missing) return { ok: false, reason: "missing-function", detail: missing };
  const bare = stripQuoted(formula);
  const op = question.mustContain?.find((symbol) => !bare.includes(symbol));
  if (op) return { ok: false, reason: "missing-operator", detail: op };
  if (hasCellRef(question.answer) && !hasCellRef(formula)) return { ok: false, reason: "no-reference" };
  const sheet: SheetCells = { ...cells, [question.cell]: { value: null, formula } };
  const value = computedCellValue(question.cell, sheet) ?? 0;
  if (typeof value === "string" && /^#/.test(value) && value !== question.expected) return { ok: false, reason: "error", value };
  const same = typeof question.expected === "number"
    ? typeof value === "number" && Math.abs(value - question.expected) < 1e-6
    : String(value) === question.expected;
  return same ? { ok: true, value } : { ok: false, reason: "wrong", value };
}


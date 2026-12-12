// Excel Formatting (Efficiency section, /typing/excel-formatting; owner, 12 Dec 2026): 55 formatting tasks of the
// Samradhi Classes "MS Excel 2013 Formatting Booklet", tab by tab, done on one sample sheet (a student fee record) in
// the Excel 2013 editor of the Excel Efficiency test and checked here on the sheet the editor saves (schema v3).
// Every task starts from a fresh copy of the sample. Checks look only at what the task asks. Formulas are practised
// in Formula Practice, not here. Topics follow what the published Excel papers ask most (gridlines/headings, percent,
// bold/italic, decimals, conditional formatting, fill, charts, freeze panes, sheet name/tab colour, borders ...).
import type { ExcelDocument, SheetCell, SheetSettings } from "./excel-document.ts";
import { DEFAULT_SHEET_SETTINGS } from "./excel-document.ts";
// The 195 tasks added on 12 Dec 2026 (E56-E250). That file uses the helpers below only inside its checks, so the
// two modules may import each other.
import { MORE_TASKS } from "./excel-formatting-tasks-more.ts";

export type CheckResult = { ok: boolean; hint?: string };
export type ExcelFormattingTab = { id: string; title: string; hindi: string };
export const EXCEL_FORMATTING_TABS: ExcelFormattingTab[] = [
  { id: "font", title: "HOME · Font", hindi: "Bold, Size, Colour, Fill, Underline, Strikethrough, Superscript, Borders" },
  { id: "alignment", title: "HOME · Alignment", hindi: "Merge, Wrap Text, Orientation, Indent, Shrink to Fit, Format Painter" },
  { id: "number", title: "HOME · Number", hindi: "Accounting, Currency, Percentage, Date, Time, Fraction, Scientific, Decimal" },
  { id: "conditional", title: "Conditional Formatting", hindi: "Highlight Rules, Top/Bottom, Data Bars, Color Scales, Icon Sets" },
  { id: "styles", title: "Styles & Tables", hindi: "Cell Styles (Good, Bad, Title, Total ...), Format as Table" },
  { id: "cells", title: "HOME · Cells", hindi: "Insert, Delete, Width, Height, AutoFit, Hide, Rename, Tab Color, Lock" },
  { id: "clipboard", title: "Clipboard", hindi: "Cut, Copy, Paste Values, Paste Special, Transpose, Format Painter" },
  { id: "editing", title: "Editing: Fill, Find, Go To", hindi: "AutoSum, Fill Down/Right, Series, Clear, Replace, Go To Special" },
  { id: "insert", title: "INSERT", hindi: "Charts, Symbol, Hyperlink, Header & Footer" },
  { id: "layout", title: "PAGE LAYOUT", hindi: "Orientation, Size, Margins, Breaks, Print Area, Print Titles, Scale, Sheet Options" },
  { id: "pagesetup", title: "Page Setup dialog", hindi: "Page, Margins, Header/Footer, Sheet tab के सारे options" },
  { id: "formulas", title: "FORMULAS", hindi: "Define Name, Name Box, Name Manager" },
  { id: "data", title: "DATA", hindi: "Sort, Filter, Data Validation, Text to Columns, Remove Duplicates" },
  { id: "review", title: "REVIEW", hindi: "Comment, Protect Sheet" },
  { id: "view", title: "VIEW", hindi: "Freeze Panes, Gridlines, Headings, Formula Bar, Zoom" },
  { id: "combo", title: "Exam Combo", hindi: "Paper जैसे सवाल — एक सवाल में 3–5 काम" },
  { id: "fix", title: "Fix the Mistake", hindi: "Sheet में गलती है — ठीक करें" },
];

export type ExcelFormattingTask = {
  id: string; number: number; tab: string; prompt: string; hint: string; steps: string;
  check: (doc: ExcelDocument) => CheckResult;
  /** Changes made to the fresh sample before the task opens (the mistake of a Fix the Mistake task, extra data). */
  start?: (doc: ExcelDocument) => void;
};

// ---------- the sample sheet ----------
export const BLANK: SheetCell = { value: null, formula: null, bold: false, italic: false, underline: false, fontColor: null, fillColor: null, border: null, numberFormat: "General", align: null };
/** Excel's date number (days since 30 Dec 1899) of a day in 2026. */
export const day = (month: number, date: number) => Math.round((Date.UTC(2026, month - 1, date) - Date.UTC(1899, 11, 30)) / 86_400_000);
// S.No, Name, Course, City, Admission Date, Total Fee, Fee Paid, Result. Row 15 repeats Amit Gupta (row 6) for
// Remove Duplicates; Neha and Pooja failed.
type Student = [number, string, string, string, number, number, number, string];
export const SAMPLE_STUDENTS: Student[] = [
  [1, "Rahul Sharma", "LDC", "Jaipur", day(1, 5), 12000, 12000, "Pass"],
  [2, "Priya Meena", "Steno", "Ajmer", day(1, 12), 15000, 9000, "Pass"],
  [3, "Amit Gupta", "Typing", "Kota", day(2, 2), 6000, 6000, "Pass"],
  [4, "Neha Bairwa", "LDC", "Jaipur", day(2, 15), 12000, 4000, "Fail"],
  [5, "Suresh Saini", "Steno", "Jodhpur", day(3, 1), 15000, 15000, "Pass"],
  [6, "Kavita Yadav", "Typing", "Jaipur", day(3, 10), 6000, 3500, "Pass"],
  [7, "Manoj Jat", "LDC", "Udaipur", day(3, 22), 12000, 11000, "Pass"],
  [8, "Pooja Verma", "Steno", "Kota", day(4, 5), 15000, 6000, "Fail"],
  [9, "Vikram Choudhary", "Typing", "Bikaner", day(4, 18), 6000, 5000, "Pass"],
  [10, "Sunita Jain", "LDC", "Ajmer", day(5, 2), 12000, 10000, "Pass"],
  [11, "Deepak Gurjar", "Steno", "Alwar", day(5, 20), 15000, 7500, "Pass"],
  [3, "Amit Gupta", "Typing", "Kota", day(2, 2), 6000, 6000, "Pass"],
];
export const HEADINGS = ["S.No", "Student Name", "Course", "City", "Admission Date", "Total Fee", "Fee Paid", "Balance", "Paid %", "Result"];
const COLS = "ABCDEFGHIJ".split("");
export const FIRST = 4, LAST = 15, TOTAL = 16;

function sampleSheet(): ExcelDocument {
  const cells: Record<string, SheetCell> = {};
  const put = (ref: string, value: string | number | null, extra: Partial<SheetCell> = {}) => { cells[ref] = { ...BLANK, value, ...extra }; };
  put("A1", "SAMRADHI CLASSES — STUDENT FEE RECORD 2026");
  HEADINGS.forEach((text, at) => put(`${COLS[at]}3`, text, { bold: true, fillColor: "DDEBF7", align: "center" }));
  SAMPLE_STUDENTS.forEach(([no, name, course, city, date, fee, paid, result], at) => {
    const row = FIRST + at;
    put(`A${row}`, no); put(`B${row}`, name); put(`C${row}`, course); put(`D${row}`, city);
    put(`E${row}`, date, { numberFormat: "ShortDate" });
    put(`F${row}`, fee, { numberFormat: "Number", decimals: 0 }); put(`G${row}`, paid, { numberFormat: "Number", decimals: 0 });
    put(`H${row}`, fee - paid, { formula: `=F${row}-G${row}` });
    put(`I${row}`, paid / fee, { formula: `=G${row}/F${row}` });
    put(`J${row}`, result);
  });
  const sum = (col: string) => SAMPLE_STUDENTS.reduce((total, s) => total + (col === "F" ? s[5] : col === "G" ? s[6] : s[5] - s[6]), 0);
  put(`A${TOTAL}`, "Total");
  for (const col of ["F", "G"]) put(`${col}${TOTAL}`, sum(col), { formula: `=SUM(${col}${FIRST}:${col}${LAST})`, numberFormat: "Number", decimals: 0 });
  put(`H${TOTAL}`, sum("H"), { formula: `=SUM(H${FIRST}:H${LAST})` });
  put("A18", "Note: Fee once paid is not refundable.", { bold: true, italic: true, fontColor: "C00000", fillColor: "FFFF00" });
  put("B18", null, { fillColor: "FFFF00" }); put("C18", null, { fillColor: "FFFF00" });
  put("A19", "sctyping.com");
  // A small summary for the chart tasks (a chart takes one block of cells).
  put("L3", "Course", { bold: true, fillColor: "E2EFDA", align: "center" }); put("M3", "Students", { bold: true, fillColor: "E2EFDA", align: "center" });
  [["LDC", 4], ["Steno", 4], ["Typing", 4]].forEach(([course, count], at) => { put(`L${4 + at}`, course); put(`M${4 + at}`, count); });
  const sheet: SheetSettings = { ...DEFAULT_SHEET_SETTINGS, name: "Sheet1", colWidths: { A: 6, B: 18, C: 9, D: 10, E: 14, F: 10, G: 10, H: 10, I: 9, J: 8, L: 10, M: 10 } };
  return { schemaVersion: "3", rows: 40, cols: 16, cells, merges: [], sheet, operations: [], savedAt: "2026-12-12T00:00:00.000Z" };
}
export const EXCEL_FORMATTING_SAMPLE = sampleSheet();

// ---------- reading the saved sheet ----------
export const ok = (): CheckResult => ({ ok: true });
export const no = (hint: string): CheckResult => ({ ok: false, hint });
export const cell = (doc: ExcelDocument, ref: string): SheetCell => ({ ...BLANK, ...(doc.cells?.[ref] ?? {}) });
export const sheet = (doc: ExcelDocument): SheetSettings => ({ ...DEFAULT_SHEET_SETTINGS, ...(doc.sheet ?? {}) });
export const range = (cols: string, from: number, to: number) => { const [a, b = a] = cols.split(""); const out: string[] = []; for (let c = COLS.indexOf(a); c <= COLS.indexOf(b); c++) for (let r = from; r <= to; r++) out.push(`${COLS[c]}${r}`); return out; };
export const allCells = (doc: ExcelDocument, refs: string[], test: (c: SheetCell) => boolean) => refs.every((ref) => test(cell(doc, ref)));
export const firstBad = (doc: ExcelDocument, refs: string[], test: (c: SheetCell) => boolean) => refs.find((ref) => !test(cell(doc, ref)));
export const strip = (text: unknown) => String(text ?? "").replace(/\$/g, "").replace(/^'?[^!]*'?!/, "").toUpperCase();

// ₹ is the editor's default symbol and is saved as null.
// Colours (hex "RRGGBB"): the palette offers near shades, so they are compared by kind.
export const rgb = (hex: unknown) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? "")); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const isRed = (hex: unknown) => { const c = rgb(hex); return Boolean(c && c[0] >= 150 && c[1] <= 90 && c[2] <= 90); };
export const isLightGreen = (hex: unknown) => { const c = rgb(hex); return Boolean(c && c[1] >= 170 && c[0] >= 90 && c[0] <= 210 && c[2] <= 160); };
export const isDarkBlue = (hex: unknown) => { const c = rgb(hex); return Boolean(c && c[2] >= 80 && c[0] <= 70 && c[1] <= 110 && c[2] > c[0]); };

// Borders: one token per side -- t/r/b/l, lower case thin, upper case medium (Thick Box), "=" double, "!" thick.
export function sides(border: string | null | undefined) {
  const out: Record<string, string> = {};
  if (!border) return out;
  if (!/^(?:[trbludTRBLUD][=!:.\-~^/]?(?:@[0-9A-Fa-f]{6})?)+$/.test(border)) { for (const s of "trbl") out[s] = "thin"; return out; }
  for (const [, char, mark] of border.matchAll(/([trbludTRBLUD])([=!:.\-~^/]?)(?:@[0-9A-Fa-f]{6})?/g)) {
    out[char.toLowerCase()] = mark === "=" ? "double" : mark === "!" ? "thick" : char !== char.toLowerCase() ? "medium" : mark ? "other" : "thin";
  }
  return out;
}
export const heavy = (line: string | undefined) => line === "medium" || line === "thick";

/** A conditional format on the given column of the student rows (the range may start at the heading row). */
export function conditional(doc: ExcelDocument, col: string) {
  return (sheet(doc).conditionalFormats ?? []).filter((rule) => {
    const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(strip(rule.range));
    return Boolean(m && m[1] === col && m[3] === col && Number(m[2]) <= FIRST && Number(m[2]) >= 3 && Number(m[4]) >= LAST && Number(m[4]) <= TOTAL);
  });
}
export const studentRows = (doc: ExcelDocument) => range("B", FIRST, LAST + 1).map((ref) => Number(ref.slice(1))).filter((row) => cell(doc, `B${row}`).value !== null && cell(doc, `B${row}`).value !== "");
/** Every student row still has its own fee and payment after a sort (the whole row moved, not one column). */
export function rowsIntact(doc: ExcelDocument) {
  return studentRows(doc).every((row) => {
    const student = SAMPLE_STUDENTS.find((s) => s[1] === cell(doc, `B${row}`).value);
    return Boolean(student && cell(doc, `G${row}`).value === student[6] && cell(doc, `D${row}`).value === student[3]);
  });
}

// ---------- the first 55 tasks ----------
const T = (number: number, tab: string, prompt: string, hint: string, steps: string, check: ExcelFormattingTask["check"], start?: ExcelFormattingTask["start"]): ExcelFormattingTask =>
  ({ id: `E${String(number).padStart(2, "0")}`, number, tab, prompt, hint, steps, check, start });
export const HEAD = range("AJ", 3, 3), STUDENTS = (col: string) => range(col, FIRST, LAST), WITH_TOTAL = (col: string) => range(col, FIRST, TOTAL);

const FIRST_TASKS: ExcelFormattingTask[] = [
  // HOME · Font
  T(1, "font", "A1 के title को Bold, Font Size 16 और Font Color Dark Blue करें।", "A1 select → Ctrl+B → Font Size box में 16 → Font Color ▾ → Standard Colors → Dark Blue।", "A1 → Ctrl+B → Font Size 16 → Font Color ▾ → Dark Blue", (doc) => {
    const a1 = cell(doc, "A1");
    if (!a1.bold) return no("A1 अभी Bold नहीं है।");
    if (Number(a1.fontSize) !== 16) return no("A1 का Font Size 16 नहीं है।");
    return isDarkBlue(a1.fontColor) ? ok() : no("A1 का Font Color Dark Blue नहीं है।");
  }),
  T(2, "font", "Row 3 की headings (A3:J3) को Bold + Italic और Fill Color Light Green करें।", "A3:J3 select → Ctrl+I (Bold पहले से है) → Fill Color ▾ → Standard Colors → Light Green।", "A3:J3 → Ctrl+I → Fill Color ▾ → Light Green", (doc) => {
    const bad = firstBad(doc, HEAD, (c) => c.bold && c.italic);
    if (bad) return no(`${bad} Bold + Italic नहीं है।`);
    const fill = firstBad(doc, HEAD, (c) => isLightGreen(c.fillColor));
    return fill ? no(`${fill} की Fill Color Light Green नहीं है।`) : ok();
  }),
  T(3, "font", "A16 (\"Total\") पर Double Accounting underline लगाएँ।", "A16 → Ctrl+1 (Format Cells) → Font tab → Underline: Double Accounting।", "A16 → Ctrl+1 → Font → Underline: Double Accounting → OK", (doc) => cell(doc, "A16").underlineStyle === "doubleAccounting" ? ok() : cell(doc, "A16").underlineStyle === "double" ? no("यह Double है — Double Accounting चाहिए (Format Cells → Font → Underline)।") : no("A16 पर Double Accounting underline नहीं है।")),
  T(4, "font", "Result \"Fail\" वाले दोनों students के नाम (B7, B11) पर Strikethrough लगाएँ।", "B7 और B11 select (Ctrl से) → Ctrl+1 → Font → Effects: Strikethrough ✔ → OK।", "B7, Ctrl+click B11 → Ctrl+1 → Font → Strikethrough ✔ → OK", (doc) => {
    if (!cell(doc, "B7").strike) return no("Neha Bairwa (B7) पर Strikethrough नहीं है।");
    if (!cell(doc, "B11").strike) return no("Pooja Verma (B11) पर Strikethrough नहीं है।");
    return ["B4", "B5", "B6", "B8"].some((ref) => cell(doc, ref).strike) ? no("सिर्फ़ Fail वाले दो नाम कटने चाहिए।") : ok();
  }),
  T(5, "font", "Headings (A3:J3) पर All Borders लगाएँ, फिर पूरी table (A3:J16) पर Thick Box Border।", "A3:J3 → Borders ▾ → All Borders; फिर A3:J16 → Borders ▾ → Thick Box Border।", "A3:J3 → All Borders → A3:J16 → Thick Box Border", (doc) => {
    const bad = firstBad(doc, HEAD, (c) => { const s = sides(c.border); return Boolean(s.t && s.b && s.l && s.r); });
    if (bad) return no(`${bad} पर चारों तरफ़ border नहीं है (All Borders)।`);
    const top = range("AJ", 3, 3).every((ref) => heavy(sides(cell(doc, ref).border).t));
    const bottom = range("AJ", TOTAL, TOTAL).every((ref) => heavy(sides(cell(doc, ref).border).b));
    const left = range("A", 3, TOTAL).every((ref) => heavy(sides(cell(doc, ref).border).l));
    const right = range("J", 3, TOTAL).every((ref) => heavy(sides(cell(doc, ref).border).r));
    return top && bottom && left && right ? ok() : no("A3:J16 के चारों ओर Thick Box Border नहीं मिला।");
  }),
  T(6, "font", "Row 15 (A15:J15) के नीचे Bottom Double Border लगाएँ।", "A15:J15 select → Borders ▾ → Bottom Double Border।", "A15:J15 → Borders ▾ → Bottom Double Border", (doc) => {
    const bad = firstBad(doc, range("AJ", 15, 15), (c) => sides(c.border).b === "double");
    return bad ? no(`${bad} के नीचे Double border नहीं है।`) : ok();
  }),
  // HOME · Alignment
  T(7, "alignment", "A1:J1 को Merge & Center करें।", "A1:J1 select → HOME → Alignment → Merge & Center।", "A1:J1 → Merge & Center", (doc) => (doc.merges ?? []).some((m) => strip(m) === "A1:J1") ? (cell(doc, "A1").align === "center" ? ok() : no("Merge हुआ पर Center नहीं — Merge & Center button दबाएँ।")) : no("A1:J1 merge नहीं हुआ (ठीक A1 से J1 तक)।")),
  T(8, "alignment", "Headings (A3:J3) पर Wrap Text, Middle Align और Center लगाएँ।", "A3:J3 → Wrap Text → Middle Align → Center (Alignment group)।", "A3:J3 → Wrap Text → Middle Align → Center", (doc) => {
    if (!allCells(doc, HEAD, (c) => Boolean(c.wrap))) return no("Wrap Text नहीं लगा।");
    if (!allCells(doc, HEAD, (c) => c.vAlign === "middle")) return no("Middle Align नहीं लगा।");
    return allCells(doc, HEAD, (c) => c.align === "center") ? ok() : no("Center नहीं लगा।");
  }),
  T(9, "alignment", "Headings (A3:J3) का text 45° तिरछा करें (Orientation → Angle Counterclockwise)।", "A3:J3 → HOME → Alignment → Orientation (ab↗) → Angle Counterclockwise।", "A3:J3 → Orientation ▾ → Angle Counterclockwise", (doc) => allCells(doc, HEAD, (c) => Number(c.rotate) === 45) ? ok() : no("Headings 45° (Angle Counterclockwise) पर नहीं हैं।")),
  T(10, "alignment", "Student Name (B4:B15) पर बाईं ओर (Left) Indent 1 लगाएँ — Increase Indent एक बार।", "B4:B15 → HOME → Alignment → Increase Indent (एक बार)।", "B4:B15 → Increase Indent", (doc) => { const bad = firstBad(doc, STUDENTS("B"), (c) => Number(c.indent) === 1); return bad ? no(`${bad} पर Indent 1 नहीं है।`) : ok(); }),
  T(11, "alignment", "City (D4:D15) को Align Right और Course (C4:C15) को Center करें।", "D4:D15 → Align Right; C4:C15 → Center।", "D4:D15 → Align Right → C4:C15 → Center", (doc) => {
    if (!allCells(doc, STUDENTS("D"), (c) => c.align === "right")) return no("City column Align Right नहीं है।");
    return allCells(doc, STUDENTS("C"), (c) => c.align === "center") ? ok() : no("Course column Center नहीं है।");
  }),
  T(12, "alignment", "Heading row की formatting Format Painter से Total row (A16:J16) पर लगाएँ।", "A3 में click (या A3:J3) → Format Painter (ब्रश) → A16:J16 पर drag।", "A3:J3 → Format Painter → A16:J16", (doc) => {
    const bad = firstBad(doc, range("AJ", TOTAL, TOTAL), (c) => c.bold && String(c.fillColor ?? "").toUpperCase() === "DDEBF7");
    return bad ? no(`${bad} पर heading वाली formatting (Bold, नीली fill) नहीं आई।`) : ok();
  }),
  // HOME · Number
  T(13, "number", "Total Fee (F4:F16) को Accounting format, ₹ Rupee symbol, 0 decimal करें।", "F4:F16 → Ctrl+1 → Number → Accounting → Decimal places 0 → Symbol: ₹ Rupee (Rs.) English (India)।", "F4:F16 → Ctrl+1 → Accounting → 0 → ₹ → OK", (doc) => {
    const bad = firstBad(doc, WITH_TOTAL("F"), (c) => c.numberFormat === "Accounting");
    if (bad) return no(`${bad} Accounting format में नहीं है।`);
    if (!allCells(doc, WITH_TOTAL("F"), (c) => (c.currency ?? "₹") === "₹")) return no("Symbol ₹ (Rupee) नहीं है।");
    return allCells(doc, WITH_TOTAL("F"), (c) => Number(c.decimals ?? 2) === 0) ? ok() : no("Decimal places 0 नहीं हैं।");
  }),
  T(14, "number", "Fee Paid (G4:G16) को Currency format, ₹, 2 decimal करें।", "G4:G16 → Ctrl+1 → Number → Currency (Accounting नहीं) → Decimal 2 → Symbol ₹।", "G4:G16 → Ctrl+1 → Currency → 2 → ₹ → OK", (doc) => {
    if (allCells(doc, WITH_TOTAL("G"), (c) => c.numberFormat === "Accounting")) return no("यह Accounting है — Currency चाहिए (Currency में ₹ अंक के साथ, Accounting में cell के किनारे)।");
    const bad = firstBad(doc, WITH_TOTAL("G"), (c) => c.numberFormat === "Currency" && (c.currency ?? "₹") === "₹");
    if (bad) return no(`${bad} Currency (₹) में नहीं है।`);
    return allCells(doc, WITH_TOTAL("G"), (c) => Number(c.decimals ?? 2) === 2) ? ok() : no("Decimal places 2 नहीं हैं।");
  }),
  T(15, "number", "Paid % (I4:I15) को Percentage format, 2 decimal करें।", "I4:I15 → Ctrl+1 → Percentage → Decimal places 2 (या % button फिर Increase Decimal दो बार)।", "I4:I15 → Ctrl+1 → Percentage → 2 → OK", (doc) => {
    const bad = firstBad(doc, STUDENTS("I"), (c) => c.numberFormat === "Percentage");
    if (bad) return no(`${bad} Percentage में नहीं है।`);
    return allCells(doc, STUDENTS("I"), (c) => Number(c.decimals ?? 2) === 2) ? ok() : no("Percentage के 2 decimal नहीं हैं (जैसे 75.00%)।");
  }),
  T(16, "number", "Admission Date (E4:E15) को Long Date format करें।", "E4:E15 → HOME → Number Format box ▾ → Long Date।", "E4:E15 → Number Format ▾ → Long Date", (doc) => { const bad = firstBad(doc, STUDENTS("E"), (c) => c.numberFormat === "LongDate"); return bad ? no(`${bad} Long Date में नहीं है।`) : ok(); }),
  T(17, "number", "Balance (H4:H16) पर Comma Style लगाएँ और फिर Decrease Decimal से 0 decimal करें।", "H4:H16 → Comma Style (,) → Decrease Decimal दो बार।", "H4:H16 → Comma Style → Decrease Decimal ×2", (doc) => {
    // Comma Style saves as Number with a thousands separator (2 decimals); the sample's Balance starts as General.
    const bad = firstBad(doc, WITH_TOTAL("H"), (c) => c.numberFormat === "Number");
    if (bad) return no(`${bad} पर Comma Style नहीं लगी (HOME → Number → , button)।`);
    return allCells(doc, WITH_TOTAL("H"), (c) => Number(c.decimals ?? 2) === 0) ? ok() : no("Decimal 0 नहीं हुए — Decrease Decimal दो बार दबाएँ।");
  }),
  T(18, "number", "S.No (A4:A15) को Text format करें।", "A4:A15 → Number Format box ▾ → Text (या Ctrl+1 → Text)।", "A4:A15 → Number Format ▾ → Text", (doc) => { const bad = firstBad(doc, STUDENTS("A"), (c) => c.numberFormat === "Text"); return bad ? no(`${bad} Text format में नहीं है।`) : ok(); }),
  T(19, "number", "F16 (Total Fee का कुल) को Increase Decimal से 1 decimal करें।", "F16 → HOME → Number → Increase Decimal (एक बार)।", "F16 → Increase Decimal", (doc) => Number(cell(doc, "F16").decimals ?? 0) === 1 ? ok() : no(`F16 में अभी ${Number(cell(doc, "F16").decimals ?? 0)} decimal हैं — 1 चाहिए।`)),
  // Conditional Formatting
  T(20, "conditional", "Balance (H4:H15) में 5000 से ज़्यादा वाले cells: Light Red Fill with Dark Red Text।", "H4:H15 → Conditional Formatting → Highlight Cells Rules → Greater Than → 5000 → Light Red Fill with Dark Red Text।", "H4:H15 → Conditional Formatting → Greater Than → 5000 → Light Red Fill with Dark Red Text", (doc) => {
    const rule = conditional(doc, "H").find((r) => r.type === "greaterThan");
    if (!rule) return no("H4:H15 पर Greater Than वाला rule नहीं मिला।");
    if (Number(rule.value) !== 5000) return no("Rule की value 5000 नहीं है।");
    return rule.style === "lightRedDarkRed" ? ok() : no("Format \"Light Red Fill with Dark Red Text\" नहीं है।");
  }),
  T(21, "conditional", "Paid % (I4:I15) पर Data Bars — Blue Data Bar लगाएँ।", "I4:I15 → Conditional Formatting → Data Bars → Blue Data Bar।", "I4:I15 → Conditional Formatting → Data Bars → Blue", (doc) => conditional(doc, "I").some((r) => r.type === "dataBar" && r.style === "blueBar") ? ok() : no("I4:I15 पर Blue Data Bar नहीं मिला।")),
  T(22, "conditional", "City (D4:D15) में Duplicate Values: Yellow Fill with Dark Yellow Text।", "D4:D15 → Conditional Formatting → Highlight Cells Rules → Duplicate Values → Yellow Fill with Dark Yellow Text।", "D4:D15 → Duplicate Values → Yellow Fill with Dark Yellow Text", (doc) => {
    const rule = conditional(doc, "D").find((r) => r.type === "duplicate");
    if (!rule) return no("D4:D15 पर Duplicate Values वाला rule नहीं मिला।");
    return rule.style === "yellowDarkYellow" ? ok() : no("Format Yellow Fill with Dark Yellow Text नहीं है।");
  }),
  T(23, "conditional", "Fee Paid (G4:G15) में Top 3: Green Fill with Dark Green Text।", "G4:G15 → Conditional Formatting → Top/Bottom Rules → Top 10 Items → 10 की जगह 3 → Green Fill with Dark Green Text।", "G4:G15 → Top/Bottom Rules → Top 10 Items → 3 → Green Fill with Dark Green Text", (doc) => {
    const rule = conditional(doc, "G").find((r) => r.type === "top");
    if (!rule) return no("G4:G15 पर Top 10 Items वाला rule नहीं मिला।");
    if (Number(rule.value) !== 3) return no("Top 10 की जगह 3 लिखना है।");
    return rule.style === "greenDarkGreen" ? ok() : no("Format Green Fill with Dark Green Text नहीं है।");
  }),
  T(24, "conditional", "Result (J4:J15) में \"Fail\" वाले cells: Red Text।", "J4:J15 → Conditional Formatting → Highlight Cells Rules → Text that Contains → Fail → Red Text।", "J4:J15 → Text that Contains → Fail → Red Text", (doc) => {
    const rule = conditional(doc, "J").find((r) => r.type === "textContains");
    if (!rule) return no("J4:J15 पर Text that Contains वाला rule नहीं मिला।");
    if (String(rule.value ?? "").trim().toLowerCase() !== "fail") return no("Text \"Fail\" नहीं लिखा।");
    return rule.style === "redText" ? ok() : no("Format Red Text नहीं है।");
  }),
  T(25, "conditional", "Total Fee (F4:F15) पर Color Scale: Green – Yellow – Red।", "F4:F15 → Conditional Formatting → Color Scales → Green - Yellow - Red Color Scale (पहला)।", "F4:F15 → Color Scales → Green - Yellow - Red", (doc) => conditional(doc, "F").some((r) => r.type === "colorScale" && r.style === "greenYellowRed") ? ok() : no("F4:F15 पर Green – Yellow – Red Color Scale नहीं मिला।")),
  // HOME · Cells & Editing
  T(26, "cells", "Column B की width 25 और Row 3 की height 30 करें।", "Column B → HOME → Format → Column Width → 25; Row 3 → Format → Row Height → 30।", "B → Format → Column Width 25 → Row 3 → Format → Row Height 30", (doc) => {
    if (Math.abs(Number(sheet(doc).colWidths?.B ?? 0) - 25) > 0.6) return no("Column B की width 25 नहीं है।");
    return Math.abs(Number(sheet(doc).rowHeights?.["3"] ?? 0) - 30) <= 0.6 ? ok() : no("Row 3 की height 30 नहीं है।");
  }),
  T(27, "cells", "Column D (City) पर AutoFit Column Width लगाएँ।", "Column D select → HOME → Format → AutoFit Column Width (या column के border पर double-click)।", "D → Format → AutoFit Column Width", (doc) => (sheet(doc).autoFitCols ?? []).includes("D") ? ok() : no("Column D पर AutoFit Column Width नहीं लगा।")),
  T(28, "cells", "Row 8 के ऊपर एक नई खाली row डालें।", "Row 8 पर right-click → Insert, या HOME → Insert → Insert Sheet Rows।", "Row 8 → Insert → Insert Sheet Rows", (doc) => {
    const empty = range("AJ", 8, 8).every((ref) => cell(doc, ref).value === null || cell(doc, ref).value === "");
    return empty && cell(doc, "B9").value === "Suresh Saini" && cell(doc, "B7").value === "Neha Bairwa" ? ok() : no("Row 8 पर खाली row नहीं मिली (Suresh Saini अब row 9 में होने चाहिए)।");
  }),
  T(29, "cells", "Column H (Balance) को Hide करें।", "Column H select → right-click → Hide (या HOME → Format → Hide & Unhide → Hide Columns)।", "H → right-click → Hide", (doc) => {
    const hidden = sheet(doc).hiddenCols ?? [];
    if (!hidden.includes(7)) return no("Column H hide नहीं हुआ।");
    return hidden.length === 1 ? ok() : no("सिर्फ़ Column H hide होना चाहिए।");
  }),
  T(30, "cells", "Sheet का नाम \"Fee Record\" करें और Tab Color Red लगाएँ।", "Sheet tab पर double-click → Fee Record → Enter; tab पर right-click → Tab Color → Red।", "Sheet1 पर double-click → Fee Record → right-click → Tab Color → Red", (doc) => {
    if (String(sheet(doc).name ?? "").trim() !== "Fee Record") return no(`Sheet का नाम अभी "${sheet(doc).name ?? "Sheet1"}" है।`);
    return isRed(sheet(doc).tabColor) ? ok() : no("Tab Color Red नहीं है।");
  }),
  T(31, "cells", "पूरे sheet में \"Jaipur\" को \"JAIPUR\" से Replace All करें।", "Ctrl+H → Find what: Jaipur → Replace with: JAIPUR → Replace All।", "Ctrl+H → Jaipur → JAIPUR → Replace All", (doc) => {
    const values = Object.values(doc.cells ?? {}).map((c) => c.value);
    if (values.includes("Jaipur")) return no("\"Jaipur\" अभी भी sheet में है।");
    return values.filter((v) => v === "JAIPUR").length === 3 ? ok() : no("तीनों Jaipur → JAIPUR नहीं हुए।");
  }),
  T(32, "cells", "A18:C18 के सिर्फ़ formats हटाएँ (Clear Formats) — text रहे।", "A18:C18 → HOME → Editing → Clear ▾ → Clear Formats।", "A18:C18 → Clear ▾ → Clear Formats", (doc) => {
    const a18 = cell(doc, "A18");
    if (!String(a18.value ?? "").startsWith("Note")) return no("A18 का text भी मिट गया — Clear All नहीं, Clear Formats चाहिए।");
    const bad = firstBad(doc, ["A18", "B18", "C18"], (c) => !c.bold && !c.italic && !c.fillColor && !c.fontColor);
    return bad ? no(`${bad} की formatting अभी बाकी है।`) : ok();
  }),
  // INSERT
  T(33, "insert", "Course summary (L3:M6) का Clustered Column chart बनाएँ और Chart Title \"Course-wise Students\" लिखें।", "L3:M6 select → INSERT → Charts → Column → Clustered Column → chart पर click → Chart Title → Course-wise Students → OK।", "L3:M6 → INSERT → Column → Clustered Column → Chart Title → Course-wise Students", (doc) => {
    const chart = (sheet(doc).charts ?? []).find((c) => c.type === "column");
    if (!chart) return no("Column chart नहीं मिला।");
    if (strip(chart.range) !== "L3:M6") return no("Chart का data L3:M6 नहीं है।");
    return chart.title.trim().toLowerCase() === "course-wise students" ? ok() : no("Chart Title \"Course-wise Students\" नहीं है।");
  }),
  T(34, "insert", "Course summary (L3:M6) का Pie chart बनाएँ।", "L3:M6 select → INSERT → Charts → Pie or Doughnut → Pie।", "L3:M6 → INSERT → Pie or Doughnut → Pie", (doc) => {
    const chart = (sheet(doc).charts ?? []).find((c) => c.type === "pie");
    if (!chart) return no("Pie chart नहीं मिला।");
    return strip(chart.range) === "L3:M6" ? ok() : no("Pie chart का data L3:M6 नहीं है।");
  }),
  T(35, "insert", "A19 (\"sctyping.com\") पर Hyperlink https://sctyping.com लगाएँ।", "A19 → INSERT → Hyperlink → Address: https://sctyping.com → OK।", "A19 → INSERT → Hyperlink → https://sctyping.com → OK", (doc) => /^https?:\/\/(www\.)?sctyping\.com\/?$/i.test(String(cell(doc, "A19").link ?? "")) ? ok() : no("A19 पर https://sctyping.com का link नहीं मिला।")),
  T(36, "insert", "Header के बीच में \"Samradhi Classes\" और Footer के दाईं ओर Page Number डालें।", "INSERT → Header & Footer → center box में Samradhi Classes → Go to Footer → right box → Page Number।", "INSERT → Header & Footer → center: Samradhi Classes → Go to Footer → right → Page Number", (doc) => {
    if (!/samradhi classes/i.test(String(sheet(doc).header?.center ?? ""))) return no("Header के center में \"Samradhi Classes\" नहीं है।");
    return String(sheet(doc).footer?.right ?? "").includes("&[Page]") ? ok() : no("Footer के right में Page Number नहीं है।");
  }),
  // PAGE LAYOUT
  T(37, "layout", "Orientation Landscape और Paper Size A4 करें।", "PAGE LAYOUT → Orientation → Landscape; Size → A4।", "PAGE LAYOUT → Orientation → Landscape → Size → A4", (doc) => {
    if (sheet(doc).orientation !== "landscape") return no("Orientation Landscape नहीं है।");
    return sheet(doc).paperSize === "A4" ? ok() : no("Paper Size A4 नहीं है (default Letter रहता है)।");
  }),
  T(38, "layout", "Margins: Narrow करें।", "PAGE LAYOUT → Margins → Narrow।", "PAGE LAYOUT → Margins → Narrow", (doc) => sheet(doc).margins === "Narrow" ? ok() : no("Margins Narrow नहीं हैं।")),
  T(39, "layout", "Custom Margins: Top 2.5 cm और Header 1 cm करें।", "PAGE LAYOUT → Margins → Custom Margins → Top: 2.5, Header: 1 → OK।", "Margins → Custom Margins → Top 2.5 → Header 1 → OK", (doc) => {
    const m = sheet(doc).marginValues;
    if (sheet(doc).margins !== "Custom" || !m) return no("Custom Margins नहीं लगे।");
    if (Math.abs(m.top - 2.5) > 0.05) return no(`Top margin ${m.top} है — 2.5 चाहिए।`);
    return Math.abs(m.header - 1) <= 0.05 ? ok() : no(`Header margin ${m.header} है — 1 चाहिए।`);
  }),
  T(40, "layout", "Print Area A3:J16 set करें।", "A3:J16 select → PAGE LAYOUT → Print Area → Set Print Area।", "A3:J16 → Print Area → Set Print Area", (doc) => strip(sheet(doc).printArea) === "A3:J16" ? ok() : no("Print Area A3:J16 नहीं है।")),
  T(41, "layout", "Print Titles: Row 3 हर page पर ऊपर repeat हो ($3:$3)।", "PAGE LAYOUT → Print Titles → Rows to repeat at top: $3:$3 → OK।", "Print Titles → Rows to repeat at top: $3:$3 → OK", (doc) => strip(sheet(doc).printTitleRows) === "3:3" ? ok() : no("Rows to repeat at top $3:$3 नहीं है।")),
  T(42, "layout", "Scale to Fit: Width 1 page करें।", "PAGE LAYOUT → Scale to Fit → Width: 1 page।", "PAGE LAYOUT → Width ▾ → 1 page", (doc) => Number(sheet(doc).fitWidth) === 1 ? ok() : no("Width 1 page नहीं है।")),
  T(43, "layout", "Sheet Options में Gridlines Print ✔ और Headings Print ✔ करें।", "PAGE LAYOUT → Sheet Options → Gridlines: Print ✔, Headings: Print ✔ (View वाले नहीं)।", "PAGE LAYOUT → Sheet Options → Gridlines Print ✔ → Headings Print ✔", (doc) => {
    if (!sheet(doc).printGridlines) return no("Gridlines का Print ✔ नहीं है (View नहीं, Print)।");
    return sheet(doc).printHeadings ? ok() : no("Headings का Print ✔ नहीं है।");
  }),
  T(44, "layout", "Page Setup में Center on page: Horizontally ✔ करें।", "PAGE LAYOUT → Margins → Custom Margins → Center on page: Horizontally ✔ → OK।", "Margins → Custom Margins → ✔ Horizontally → OK", (doc) => sheet(doc).centerHorizontally ? ok() : no("Center on page — Horizontally ✔ नहीं है।")),
  // FORMULAS · DATA
  T(45, "formulas", "G4:G15 का नाम \"FeePaid\" रखें (Define Name)।", "G4:G15 select → FORMULAS → Define Name → Name: FeePaid → OK। (या Name Box में FeePaid लिखकर Enter)", "G4:G15 → FORMULAS → Define Name → FeePaid → OK", (doc) => {
    const names = sheet(doc).definedNames ?? {};
    const key = Object.keys(names).find((name) => name.toLowerCase() === "feepaid");
    if (!key) return no("\"FeePaid\" नाम नहीं मिला।");
    return strip(names[key]) === "G4:G15" ? ok() : no(`FeePaid अभी ${names[key]} के लिए है — G4:G15 चाहिए।`);
  }),
  T(46, "data", "पूरी table (A3:J15) को Student Name के हिसाब से A → Z Sort करें।", "A3:J15 select → DATA → Sort → My data has headers ✔ → Sort by: Student Name → A to Z।", "A3:J15 → DATA → Sort → Student Name → A to Z → OK", (doc) => {
    const names = studentRows(doc).filter((row) => row <= LAST).map((row) => String(cell(doc, `B${row}`).value));
    if (names.join("|") !== [...names].sort((a, b) => a.localeCompare(b)).join("|")) return no("Names A → Z के क्रम में नहीं हैं।");
    return rowsIntact(doc) ? ok() : no("सिर्फ़ Name column sort हुआ, पूरी rows नहीं — पूरी table select करके Sort करें।");
  }),
  T(47, "data", "पूरी table (A3:J15) को Fee Paid के हिसाब से Largest to Smallest Sort करें।", "A3:J15 → DATA → Sort → Sort by: Fee Paid → Order: Largest to Smallest।", "A3:J15 → DATA → Sort → Fee Paid → Largest to Smallest → OK", (doc) => {
    const paid = studentRows(doc).filter((row) => row <= LAST).map((row) => Number(cell(doc, `G${row}`).value));
    if (paid.some((value, at) => at > 0 && value > paid[at - 1])) return no("Fee Paid बड़े से छोटे क्रम में नहीं है।");
    return rowsIntact(doc) ? ok() : no("पूरी rows साथ में sort नहीं हुईं — पूरी table select करें।");
  }),
  T(48, "data", "Filter लगाकर सिर्फ़ City = Jaipur वाले students दिखाएँ।", "A3:J15 → DATA → Filter → City के ▾ → (Select All) ✘ → Jaipur ✔ → OK।", "A3:J15 → DATA → Filter → City ▾ → सिर्फ़ Jaipur ✔ → OK", (doc) => {
    if (!sheet(doc).filter) return no("Filter नहीं लगा।");
    const hidden = new Set((sheet(doc).filterHidden?.D ?? []).map(String));
    const others = ["Ajmer", "Kota", "Jodhpur", "Udaipur", "Bikaner", "Alwar"];
    if (hidden.has("Jaipur")) return no("Jaipur छुप गया — सिर्फ़ Jaipur दिखना चाहिए।");
    return others.every((city) => hidden.has(city)) ? ok() : no("City में सिर्फ़ Jaipur ✔ रखें, बाकी सब ✘।");
  }),
  T(49, "data", "Course (C4:C15) पर Data Validation — List: LDC,Steno,Typing।", "C4:C15 → DATA → Data Validation → Allow: List → Source: LDC,Steno,Typing → OK।", "C4:C15 → Data Validation → List → LDC,Steno,Typing → OK", (doc) => {
    const rule = (sheet(doc).validations ?? []).find((v) => strip(v.range).startsWith("C4") && v.type === "list");
    if (!rule) return no("C4:C15 पर List वाला Data Validation नहीं मिला।");
    if (strip(rule.range) !== "C4:C15") return no(`Validation ${rule.range} पर है — C4:C15 चाहिए।`);
    const items = String(rule.list ?? "").split(",").map((item) => item.trim().toLowerCase());
    return ["ldc", "steno", "typing"].every((item) => items.includes(item)) && items.length === 3 ? ok() : no("Source में LDC,Steno,Typing (comma से) लिखें।");
  }),
  T(50, "data", "Table (A3:J15) में दो बार आई row (Amit Gupta) Remove Duplicates से हटाएँ।", "A3:J15 → DATA → Data Tools → Remove Duplicates → सब columns ✔ → OK।", "A3:J15 → DATA → Remove Duplicates → OK", (doc) => {
    const names = studentRows(doc).map((row) => cell(doc, `B${row}`).value);
    if (names.filter((name) => name === "Amit Gupta").length !== 1) return no("Amit Gupta अभी भी दो बार है।");
    return names.length >= 11 ? ok() : no("दूसरे students भी हट गए — सिर्फ़ duplicate row हटनी थी।");
  }),
  // REVIEW · VIEW
  T(51, "review", "B5 (Priya Meena) पर Comment \"Scholarship student\" डालें।", "B5 → REVIEW → New Comment → Scholarship student → OK।", "B5 → REVIEW → New Comment → Scholarship student", (doc) => /scholarship student/i.test(String(cell(doc, "B5").comment ?? "")) ? ok() : no("B5 पर \"Scholarship student\" comment नहीं मिला।")),
  T(52, "review", "Sheet को Protect करें (password खाली छोड़ें)।", "REVIEW → Changes → Protect Sheet → OK।", "REVIEW → Protect Sheet → OK", (doc) => sheet(doc).protected ? ok() : no("Sheet protect नहीं हुई।")),
  T(53, "view", "B4 पर Freeze Panes लगाएँ (row 1–3 और column A रुके रहें)।", "B4 में click → VIEW → Freeze Panes → Freeze Panes।", "B4 → VIEW → Freeze Panes → Freeze Panes", (doc) => strip(sheet(doc).freeze) === "B4" ? ok() : no(`Freeze ${sheet(doc).freeze ? `${sheet(doc).freeze} पर` : "नहीं"} है — B4 में click करके Freeze Panes।`)),
  T(54, "view", "Gridlines और Headings दोनों बंद करें (View)।", "VIEW → Show → Gridlines ✘, Headings ✘।", "VIEW → Gridlines ✘ → Headings ✘", (doc) => {
    if (sheet(doc).gridlines) return no("Gridlines अभी दिख रही हैं।");
    return sheet(doc).headings ? no("Headings (A B C / 1 2 3) अभी दिख रहे हैं।") : ok();
  }),
  T(55, "view", "Formula Bar बंद करें और Zoom 120% करें।", "VIEW → Show → Formula Bar ✘; VIEW → Zoom → Custom: 120 → OK।", "VIEW → Formula Bar ✘ → Zoom → 120% → OK", (doc) => {
    if (sheet(doc).formulaBar) return no("Formula Bar अभी चालू है।");
    return Number(sheet(doc).zoom) === 120 ? ok() : no(`Zoom ${sheet(doc).zoom}% है — 120% चाहिए।`);
  }),
];

// Shown numbers run 1, 2, 3 ... in tab order (owner, 12 Dec 2026: the Font tab went 1-6 then 56). The ids (E01-E250,
// the creation numbers) stay as they were: solved progress is saved under them.
export const EXCEL_FORMATTING_TASKS: ExcelFormattingTask[] = EXCEL_FORMATTING_TABS
  .flatMap((tab) => [...FIRST_TASKS, ...MORE_TASKS].filter((task) => task.tab === tab.id))
  .map((task, at) => ({ ...task, number: at + 1 }));
export const excelFormattingTask = (id: string) => EXCEL_FORMATTING_TASKS.find((task) => task.id === id.toUpperCase());
export const formattingTasksOfTab = (tab: string) => EXCEL_FORMATTING_TASKS.filter((task) => task.tab === tab);
/** The sheet a task opens on: a fresh copy of the sample, with the task's own changes (if any). */
export function formattingTaskStart(task?: ExcelFormattingTask): ExcelDocument {
  const doc = structuredClone(EXCEL_FORMATTING_SAMPLE);
  task?.start?.(doc);
  return doc;
}

export function checkExcelFormattingTask(task: ExcelFormattingTask, document: unknown): CheckResult {
  const doc = document as ExcelDocument;
  if (!doc || typeof doc !== "object" || !doc.cells) return no("Sheet नहीं पढ़ी जा सकी।");
  try { return task.check(doc); } catch { return no("Sheet check नहीं हो सकी — फिर से करें।"); }
}

// Excel Formatting, part 2 (owner, 12 Dec 2026): 195 more tasks (E56-E250) so every option of every tab and the
// options of the big dialogs (Format Cells, Page Setup, Paste Special, Series, Go To Special, Data Validation ...) get
// their own question. Five kinds: one option, a dialog option, shortcut practice, exam-style combos (E231-E250) and
// Fix the Mistake (the task opens on a sheet that is already wrong; its `start` puts the mistake in).
// The checks use the helpers of excel-formatting-tasks.ts, only inside functions (the two modules import each other).
import type { ConditionalFormat, ConditionalStyle, ConditionalType, ExcelDocument, SheetCell } from "./excel-document.ts";
import {
  BLANK, FIRST, HEAD, LAST, SAMPLE_STUDENTS, STUDENTS, TOTAL, WITH_TOTAL, cell, conditional, day, firstBad, heavy,
  isLightGreen, no, ok, range, rowsIntact, sheet, sides, strip, studentRows, type CheckResult, type ExcelFormattingTask,
} from "./excel-formatting-tasks.ts";

const T = (number: number, tab: string, prompt: string, hint: string, steps: string, check: ExcelFormattingTask["check"], start?: ExcelFormattingTask["start"]): ExcelFormattingTask =>
  ({ id: `E${String(number).padStart(2, "0")}`, number, tab, prompt, hint, steps, check, start });

// ---------- small helpers ----------
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
/** Every cell of "L3:M6" (any columns A-Z). */
function refs(area: string): string[] {
  const [a, b = a] = area.split(":");
  const pa = /^([A-Z])(\d+)$/.exec(a)!, pb = /^([A-Z])(\d+)$/.exec(b)!;
  const out: string[] = [];
  for (let c = LETTERS.indexOf(pa[1]); c <= LETTERS.indexOf(pb[1]); c++) for (let r = Number(pa[2]); r <= Number(pb[2]); r++) out.push(`${LETTERS[c]}${r}`);
  return out;
}
const hex = (value: unknown) => String(value ?? "").replace(/^#/, "").toUpperCase();
const isHex = (value: unknown, want: string) => hex(value) === want;
const near = (value: unknown, want: number, slack = 0.6) => Math.abs(Number(value) - want) <= slack;
const value = (doc: ExcelDocument, ref: string) => cell(doc, ref).value;
const text = (doc: ExcelDocument, ref: string) => String(value(doc, ref) ?? "").trim();
const isEmpty = (doc: ExcelDocument, ref: string) => { const c = cell(doc, ref); return (c.value === null || c.value === "") && !c.formula; };
/** Every cell passes, or the hint names the first one that does not. */
function every(doc: ExcelDocument, list: string[], test: (c: SheetCell) => boolean, what: string): CheckResult | null {
  const bad = firstBad(doc, list, test);
  return bad ? no(`${bad} ${what}`) : null;
}
const all = (...results: (CheckResult | null | false | undefined)[]): CheckResult => results.find((r): r is CheckResult => Boolean(r && !r.ok)) ?? ok();
const need = (condition: boolean, hint: string): CheckResult | null => (condition ? null : no(hint));
const merges = (doc: ExcelDocument) => (doc.merges ?? []).map(strip);
/** A rule of this kind on the student rows of a column, with value and format as asked. */
function rule(doc: ExcelDocument, col: string, type: ConditionalType, style: ConditionalStyle | null, label: string, values?: [unknown, unknown?]): CheckResult {
  const found = conditional(doc, col).filter((r) => r.type === type);
  if (!found.length) return no(`${col}4:${col}15 पर "${label}" वाला rule नहीं मिला।`);
  const right = found.find((r: ConditionalFormat) => (!values || (String(r.value ?? "").trim().toLowerCase() === String(values[0]).toLowerCase() && (values[1] === undefined || String(r.value2 ?? "").trim() === String(values[1])))));
  if (!right) return no(`Rule मिला पर value ${values?.[1] === undefined ? values?.[0] : `${values?.[0]} और ${values?.[1]}`} नहीं है।`);
  return !style || right.style === style ? ok() : no("Rule मिला पर format (रंग) वह नहीं जो पूछा है।");
}
const outerBorders = (doc: ExcelDocument, area: string, test: (line: string | undefined) => boolean) => {
  const list = refs(area), [a, b] = area.split(":"), top = Number(a.slice(1)), bottom = Number(b.slice(1)), left = a[0], right = b[0];
  return list.every((ref) => {
    const s = sides(cell(doc, ref).border), row = Number(ref.slice(1)), col = ref[0];
    return (row !== top || test(s.t)) && (row !== bottom || test(s.b)) && (col !== left || test(s.l)) && (col !== right || test(s.r));
  });
};
const put = (doc: ExcelDocument, ref: string, patch: Partial<SheetCell>) => { doc.cells[ref] = { ...BLANK, ...(doc.cells[ref] ?? {}), ...patch }; };
const set = (doc: ExcelDocument, patch: Partial<ExcelDocument["sheet"]>) => { doc.sheet = { ...doc.sheet, ...patch }; };
const TABLE = "A3:J15";
const studentNames = (doc: ExcelDocument) => studentRows(doc).filter((row) => row <= LAST).map((row) => text(doc, `B${row}`));
// Rows 4-15 (the student rows; FIRST/LAST are read only inside checks, as the two modules import each other).
const ROWS = Array.from({ length: 12 }, (_, i) => 4 + i);

export const MORE_TASKS: ExcelFormattingTask[] = [
  // ===== HOME · Font =====
  T(56, "font", "Student Name (B4:B15) पर Italic और Underline लगाएँ।", "B4:B15 → Ctrl+I → Ctrl+U।", "B4:B15 → Ctrl+I → Ctrl+U", (doc) => all(
    every(doc, STUDENTS("B"), (c) => c.italic, "Italic नहीं है।"), every(doc, STUDENTS("B"), (c) => c.underline || Boolean(c.underlineStyle), "पर Underline नहीं है।"))),
  T(57, "font", "Headings (A3:J3) पर Double Underline लगाएँ।", "A3:J3 → HOME → Underline (U) के ▾ → Double Underline।", "A3:J3 → Underline ▾ → Double Underline", (doc) =>
    all(every(doc, HEAD, (c) => c.underlineStyle === "double", "पर Double Underline नहीं है।"))),
  T(58, "font", "Totals (F16:H16) पर Single Accounting underline लगाएँ।", "F16:H16 → Ctrl+1 → Font → Underline: Single Accounting → OK।", "F16:H16 → Ctrl+1 → Font → Underline: Single Accounting → OK", (doc) =>
    all(every(doc, ["F16", "G16", "H16"], (c) => c.underlineStyle === "singleAccounting", "पर Single Accounting underline नहीं है।"))),
  T(59, "font", "Course summary की headings (L3:M3) को Font Size 9 और Font Color Blue करें।", "L3:M3 → Font Size 9 → Font Color ▾ → Standard Colors → Blue।", "L3:M3 → Font Size 9 → Font Color ▾ → Blue", (doc) => all(
    every(doc, ["L3", "M3"], (c) => Number(c.fontSize) === 9, "का Font Size 9 नहीं है।"), every(doc, ["L3", "M3"], (c) => isHex(c.fontColor, "0070C0"), "का Font Color Blue (Standard) नहीं है।"))),
  T(60, "font", "Student Name (B4:B15) का Font \"Times New Roman\" और Size 12 करें।", "B4:B15 → Font box ▾ → Times New Roman → Font Size 12।", "B4:B15 → Font: Times New Roman → Size 12", (doc) => all(
    every(doc, STUDENTS("B"), (c) => c.fontFamily === "Times New Roman", "का Font Times New Roman नहीं है।"), every(doc, STUDENTS("B"), (c) => Number(c.fontSize) === 12, "का Size 12 नहीं है।"))),
  T(61, "font", "A1 के title पर Increase Font Size दो बार दबाएँ (11 → 12 → 14)।", "A1 → HOME → Font → Increase Font Size (A▴) दो बार।", "A1 → Increase Font Size ×2", (doc) =>
    Number(cell(doc, "A1").fontSize) === 14 ? ok() : no(`A1 का Size अभी ${cell(doc, "A1").fontSize ?? 11} है — दो बार दबाने पर 14 होता है।`)),
  T(62, "font", "A19 (\"sctyping.com\") पर Decrease Font Size एक बार दबाएँ (11 → 10)।", "A19 → HOME → Font → Decrease Font Size (A▾) एक बार।", "A19 → Decrease Font Size", (doc) =>
    Number(cell(doc, "A19").fontSize) === 10 ? ok() : no(`A19 का Size ${cell(doc, "A19").fontSize ?? 11} है — 10 चाहिए।`)),
  T(63, "font", "L1 में \"Rank\" लिखें और उसे Superscript करें।", "L1 में Rank → Enter → L1 → Ctrl+1 → Font → Effects: Superscript ✔ → OK।", "L1: Rank → Ctrl+1 → Font → Superscript ✔ → OK", (doc) => all(
    need(text(doc, "L1").toLowerCase() === "rank", "L1 में \"Rank\" नहीं लिखा।"), need(cell(doc, "L1").vertAlign === "superscript", "L1 Superscript नहीं है।"))),
  T(64, "font", "M1 में \"Code\" लिखें और उसे Subscript करें।", "M1 में Code → Enter → M1 → Ctrl+1 → Font → Effects: Subscript ✔ → OK।", "M1: Code → Ctrl+1 → Font → Subscript ✔ → OK", (doc) => all(
    need(text(doc, "M1").toLowerCase() === "code", "M1 में \"Code\" नहीं लिखा।"), need(cell(doc, "M1").vertAlign === "subscript", "M1 Subscript नहीं है।"))),
  T(65, "font", "A1 का Font Color More Colors से Custom RGB: Red 128, Green 0, Blue 128 करें।", "A1 → Font Color ▾ → More Colors → Custom → Red 128, Green 0, Blue 128 → OK।", "A1 → Font Color ▾ → More Colors → Custom → 128, 0, 128 → OK", (doc) =>
    isHex(cell(doc, "A1").fontColor, "800080") ? ok() : no("A1 का रंग RGB 128, 0, 128 (purple) नहीं है — More Colors → Custom में तीनों अंक भरें।")),
  T(66, "font", "Headings (A3:J3) का Fill Color \"Gold, Accent 4, Lighter 60%\" करें।", "A3:J3 → Fill Color ▾ → Theme Colors → Gold, Accent 4 वाले column में ऊपर से तीसरा (Lighter 60%)।", "A3:J3 → Fill Color ▾ → Gold, Accent 4, Lighter 60%", (doc) =>
    all(every(doc, HEAD, (c) => isHex(c.fillColor, "FFE599"), "की Fill \"Gold, Accent 4, Lighter 60%\" नहीं है (mouse रखकर नाम पढ़ें)।"))),
  T(67, "font", "Note वाली cells (A18:C18) की पीली fill हटाएँ — No Fill।", "A18:C18 → Fill Color ▾ → No Fill।", "A18:C18 → Fill Color ▾ → No Fill", (doc) => all(
    every(doc, ["A18", "B18", "C18"], (c) => !c.fillColor, "में अभी भी fill है।"), need(text(doc, "A18").startsWith("Note"), "A18 का text मिट गया — सिर्फ़ fill हटानी है।"))),
  T(68, "font", "Total row (A16:J16) पर Top and Double Bottom Border लगाएँ।", "A16:J16 → Borders ▾ → Top and Double Bottom Border।", "A16:J16 → Borders ▾ → Top and Double Bottom Border", (doc) =>
    all(every(doc, range("AJ", TOTAL, TOTAL), (c) => { const s = sides(c.border); return Boolean(s.t) && s.b === "double"; }, "पर ऊपर line और नीचे Double line नहीं है।"))),
  T(69, "font", "Headings (A3:J3) के नीचे Thick Bottom Border लगाएँ।", "A3:J3 → Borders ▾ → Thick Bottom Border।", "A3:J3 → Borders ▾ → Thick Bottom Border", (doc) =>
    all(every(doc, HEAD, (c) => heavy(sides(c.border).b), "के नीचे Thick border नहीं है।"))),
  T(70, "font", "पूरी table (A3:J15) के चारों ओर Outside Borders लगाएँ।", "A3:J15 → Borders ▾ → Outside Borders। Shortcut: Ctrl+Shift+& (हटाने के लिए Ctrl+Shift+_)।", "A3:J15 → Ctrl+Shift+& (या Borders ▾ → Outside Borders)", (doc) => all(
    need(outerBorders(doc, TABLE, (line) => Boolean(line)), "A3:J15 के चारों किनारों पर border नहीं है।"), need(!sides(cell(doc, "C8").border).t, "अंदर की cells पर border नहीं चाहिए — All नहीं, Outside Borders।"))),
  T(71, "font", "Format Cells से A3:J16 पर बाहर Double line (Outline) और अंदर पतली line (Inside) लगाएँ।", "A3:J16 → Ctrl+1 → Border → Style: Double line → Outline → Style: पतली line → Inside → OK।", "A3:J16 → Ctrl+1 → Border → Double → Outline → thin → Inside → OK", (doc) => all(
    need(outerBorders(doc, "A3:J16", (line) => line === "double"), "बाहर का border Double नहीं है (Style पहले चुनें, फिर Outline)।"),
    need(["C8", "E10", "G5"].every((ref) => { const s = sides(cell(doc, ref).border); return Boolean(s.t && s.l) && s.t !== "double"; }), "अंदर की cells पर पतली line (Inside) नहीं है।"))),

  // ===== HOME · Alignment =====
  T(72, "alignment", "Headings (A3:J3) को Top Align करें।", "A3:J3 → HOME → Alignment → Top Align।", "A3:J3 → Top Align", (doc) => all(every(doc, HEAD, (c) => c.vAlign === "top", "Top Align नहीं है।"))),
  T(73, "alignment", "S.No (A4:A15) को Align Left करें।", "A4:A15 → HOME → Alignment → Align Left।", "A4:A15 → Align Left", (doc) => all(every(doc, STUDENTS("A"), (c) => c.align === "left", "Align Left नहीं है।"))),
  T(74, "alignment", "F3:I3 को Middle Align और Align Right करें।", "F3:I3 → Middle Align → Align Right।", "F3:I3 → Middle Align → Align Right", (doc) => all(
    every(doc, ["F3", "G3", "H3", "I3"], (c) => c.vAlign === "middle", "Middle Align नहीं है।"), every(doc, ["F3", "G3", "H3", "I3"], (c) => c.align === "right", "Align Right नहीं है।"))),
  T(75, "alignment", "A18:C19 पर Merge Across लगाएँ (हर row अलग merge हो)।", "A18:C19 → Merge & Center के ▾ → Merge Across।", "A18:C19 → Merge & Center ▾ → Merge Across", (doc) => all(
    need(!merges(doc).includes("A18:C19"), "पूरा block एक साथ merge हो गया — Merge Across से हर row अलग merge होती है।"),
    need(merges(doc).includes("A18:C18") && merges(doc).includes("A19:C19"), "A18:C18 और A19:C19 अलग-अलग merge नहीं हुए।"))),
  T(76, "alignment", "A19:D19 को Merge Cells करें (Center नहीं)।", "A19:D19 → Merge & Center के ▾ → Merge Cells।", "A19:D19 → Merge & Center ▾ → Merge Cells", (doc) => all(
    need(merges(doc).includes("A19:D19"), "A19:D19 merge नहीं हुआ।"), need(cell(doc, "A19").align !== "center", "Text center हो गया — Merge & Center नहीं, सिर्फ़ Merge Cells।"))),
  T(78, "alignment", "Student Name (B4:B15) को Format Cells से बाईं ओर (Left) Indent 2 दें — Horizontal: Left (Indent), Indent: 2।", "B4:B15 → Ctrl+1 → Alignment → Horizontal: Left (Indent) → Indent: 2 → OK।", "B4:B15 → Ctrl+1 → Alignment → Indent 2 → OK", (doc) => all(every(doc, STUDENTS("B"), (c) => Number(c.indent) === 2, "पर Indent 2 नहीं है।"))),
  T(79, "alignment", "Headings (A3:J3) पर Shrink to fit लगाएँ।", "A3:J3 → Ctrl+1 → Alignment → Text control: Shrink to fit ✔ → OK।", "A3:J3 → Ctrl+1 → Alignment → Shrink to fit ✔ → OK", (doc) => all(every(doc, HEAD, (c) => Boolean(c.shrink), "पर Shrink to fit नहीं है।"))),
  T(80, "alignment", "A3 (\"S.No\") को Vertical Text करें।", "A3 → Orientation (ab↗) ▾ → Vertical Text।", "A3 → Orientation ▾ → Vertical Text", (doc) => Number(cell(doc, "A3").rotate) === 255 ? ok() : no("A3 Vertical Text नहीं है (अक्षर ऊपर से नीचे)।")),
  T(81, "alignment", "B3 (\"Student Name\") को Rotate Text Up करें।", "B3 → Orientation ▾ → Rotate Text Up।", "B3 → Orientation ▾ → Rotate Text Up", (doc) => Number(cell(doc, "B3").rotate) === 90 ? ok() : no("B3 Rotate Text Up (90°) नहीं है।")),
  T(82, "alignment", "C3 (\"Course\") को Rotate Text Down करें।", "C3 → Orientation ▾ → Rotate Text Down।", "C3 → Orientation ▾ → Rotate Text Down", (doc) => Number(cell(doc, "C3").rotate) === -90 ? ok() : no("C3 Rotate Text Down (−90°) नहीं है।")),
  T(83, "alignment", "D3 (\"City\") का text 30 degree पर करें।", "D3 → Ctrl+1 → Alignment → Orientation: Degrees 30 → OK।", "D3 → Ctrl+1 → Alignment → Degrees 30 → OK", (doc) => Number(cell(doc, "D3").rotate) === 30 ? ok() : no(`D3 का angle ${cell(doc, "D3").rotate ?? 0}° है — 30° चाहिए।`)),

  // ===== HOME · Number =====
  T(84, "number", "Balance (H4:H16) को Number format, 1 decimal करें।", "H4:H16 → Ctrl+1 → Number → Number → Decimal places 1 → OK।", "H4:H16 → Ctrl+1 → Number → 1 → OK", (doc) => all(
    every(doc, WITH_TOTAL("H"), (c) => c.numberFormat === "Number", "Number format में नहीं है।"), every(doc, WITH_TOTAL("H"), (c) => Number(c.decimals ?? 2) === 1, "में 1 decimal नहीं है।"))),
  T(85, "number", "Total Fee (F4:F16) को Currency, Symbol $ (English United States), 2 decimal करें।", "F4:F16 → Ctrl+1 → Currency → Decimal 2 → Symbol: $ English (United States) → OK। (Ctrl+Shift+$ ₹ Currency लगाता है।)", "F4:F16 → Ctrl+1 → Currency → 2 → $ → OK", (doc) => all(
    every(doc, WITH_TOTAL("F"), (c) => c.numberFormat === "Currency", "Currency में नहीं है।"), every(doc, WITH_TOTAL("F"), (c) => c.currency === "$", "का Symbol $ नहीं है।"), every(doc, WITH_TOTAL("F"), (c) => Number(c.decimals ?? 2) === 2, "में 2 decimal नहीं हैं।"))),
  T(86, "number", "Fee Paid (G4:G16) को Currency, Symbol € करें।", "G4:G16 → Ctrl+1 → Currency → Symbol: € Euro → OK।", "G4:G16 → Ctrl+1 → Currency → € → OK", (doc) => all(
    every(doc, WITH_TOTAL("G"), (c) => c.numberFormat === "Currency", "Currency में नहीं है।"), every(doc, WITH_TOTAL("G"), (c) => c.currency === "€", "का Symbol € नहीं है।"))),
  T(87, "number", "Balance (H4:H16) को Accounting, Symbol £, 0 decimal करें।", "H4:H16 → Ctrl+1 → Accounting → Decimal 0 → Symbol: £ English (United Kingdom) → OK।", "H4:H16 → Ctrl+1 → Accounting → 0 → £ → OK", (doc) => all(
    every(doc, WITH_TOTAL("H"), (c) => c.numberFormat === "Accounting", "Accounting में नहीं है।"), every(doc, WITH_TOTAL("H"), (c) => c.currency === "£", "का Symbol £ नहीं है।"), every(doc, WITH_TOTAL("H"), (c) => Number(c.decimals ?? 2) === 0, "में 0 decimal नहीं हैं।"))),
  T(88, "number", "Admission Date (E4:E15) को Number format (0 decimal) करें — date के पीछे का अंक देखें।", "E4:E15 → Ctrl+1 → Number → Number → Decimal 0 → OK (05-01-2026 = 46027)।", "E4:E15 → Ctrl+1 → Number → 0 → OK", (doc) => all(
    every(doc, STUDENTS("E"), (c) => c.numberFormat === "Number" && Number(c.decimals ?? 2) === 0, "Number (0 decimal) में नहीं है।"))),
  T(89, "number", "K2 में 10:30 लिखें और उसे Time format दें।", "K2 में 10:30 → Enter → K2 → Number Format ▾ → Time। Shortcut: Ctrl+Shift+@।", "K2: 10:30 → Ctrl+Shift+@ (या Number Format ▾ → Time)", (doc) => all(
    // The editor keeps a typed 10:30 as text; Excel turns it into the time 0.4375. Either is fine here.
    need(near(value(doc, "K2"), 10.5 / 24, 0.001) || text(doc, "K2") === "10:30", "K2 में 10:30 नहीं है।"), need(cell(doc, "K2").numberFormat === "Time", "K2 Time format में नहीं है।"))),
  T(90, "number", "Paid % (I4:I15) को Fraction format करें।", "I4:I15 → Number Format ▾ → Fraction।", "I4:I15 → Number Format ▾ → Fraction", (doc) => all(every(doc, STUDENTS("I"), (c) => c.numberFormat === "Fraction", "Fraction में नहीं है।"))),
  T(91, "number", "Total Fee (F4:F15) को Scientific format करें।", "F4:F15 → Number Format ▾ → Scientific। Shortcut: Ctrl+Shift+^।", "F4:F15 → Ctrl+Shift+^ (या Number Format ▾ → Scientific)", (doc) => all(every(doc, STUDENTS("F"), (c) => c.numberFormat === "Scientific", "Scientific में नहीं है।"))),
  T(92, "number", "Totals (F16:H16) को Currency, ₹, 0 decimal करें।", "F16:H16 → Ctrl+1 → Currency → Decimal 0 → Symbol ₹ → OK।", "F16:H16 → Ctrl+1 → Currency → 0 → ₹ → OK", (doc) => all(
    every(doc, ["F16", "G16", "H16"], (c) => c.numberFormat === "Currency" && (c.currency ?? "₹") === "₹", "Currency (₹) में नहीं है।"), every(doc, ["F16", "G16", "H16"], (c) => Number(c.decimals ?? 2) === 0, "में 0 decimal नहीं हैं।"))),
  T(94, "number", "Paid % (I4:I15) पर Percent Style लगाएँ (0 decimal)।", "I4:I15 → HOME → Number → % (Percent Style)। Shortcut: Ctrl+Shift+%।", "I4:I15 → Ctrl+Shift+% (या % button)", (doc) => all(
    every(doc, STUDENTS("I"), (c) => c.numberFormat === "Percentage", "Percentage में नहीं है।"), every(doc, STUDENTS("I"), (c) => Number(c.decimals ?? 2) === 0, "में 0 decimal नहीं हैं (Percent Style 0 decimal देता है)।"))),
  T(95, "number", "Paid % (I4:I15) को Percentage, 3 decimal करें।", "I4:I15 → % (Percent Style) → Increase Decimal तीन बार।", "I4:I15 → % → Increase Decimal ×3", (doc) => all(
    every(doc, STUDENTS("I"), (c) => c.numberFormat === "Percentage", "Percentage में नहीं है।"), every(doc, STUDENTS("I"), (c) => Number(c.decimals ?? 2) === 3, "में 3 decimal नहीं हैं (जैसे 75.000%)।"))),
  T(96, "number", "Balance (H4:H16) पर Comma Style लगाएँ (2 decimal)।", "H4:H16 → HOME → Number → , (Comma Style)। Shortcut: Ctrl+Shift+!।", "H4:H16 → Comma Style (या Ctrl+Shift+!)", (doc) => all(
    every(doc, WITH_TOTAL("H"), (c) => c.numberFormat === "Number" && Number(c.decimals ?? 2) === 2, "पर Comma Style (2 decimal) नहीं है।"))),
  T(97, "number", "Fee Paid (G4:G16) पर Accounting Number Format ▾ से $ English (United States) लगाएँ।", "G4:G16 → HOME → Number → ₹ button के ▾ → $ English (United States)।", "G4:G16 → Accounting ▾ → $ English (United States)", (doc) => all(
    every(doc, WITH_TOTAL("G"), (c) => c.numberFormat === "Accounting", "Accounting में नहीं है।"), every(doc, WITH_TOTAL("G"), (c) => c.currency === "$", "का Symbol $ नहीं है।"))),

  // ===== Conditional Formatting =====
  T(98, "conditional", "Fee Paid (G4:G15) में 5000 से कम: Yellow Fill with Dark Yellow Text।", "G4:G15 → Conditional Formatting → Highlight Cells Rules → Less Than → 5000 → Yellow Fill with Dark Yellow Text।", "G4:G15 → Less Than → 5000 → Yellow Fill with Dark Yellow Text", (doc) => rule(doc, "G", "lessThan", "yellowDarkYellow", "Less Than", [5000])),
  T(99, "conditional", "Total Fee (F4:F15) में 6000 और 12000 के बीच: Green Fill with Dark Green Text।", "F4:F15 → Highlight Cells Rules → Between → 6000 and 12000 → Green Fill with Dark Green Text।", "F4:F15 → Between → 6000 and 12000 → Green Fill with Dark Green Text", (doc) => rule(doc, "F", "between", "greenDarkGreen", "Between", [6000, 12000])),
  T(100, "conditional", "Course (C4:C15) में \"Steno\" के बराबर: Light Red Fill।", "C4:C15 → Highlight Cells Rules → Equal To → Steno → Light Red Fill।", "C4:C15 → Equal To → Steno → Light Red Fill", (doc) => rule(doc, "C", "equalTo", "lightRed", "Equal To", ["steno"])),
  T(101, "conditional", "City (D4:D15) में \"pur\" वाले नाम (Jaipur, Jodhpur ...): Red Text।", "D4:D15 → Highlight Cells Rules → Text that Contains → pur → Red Text।", "D4:D15 → Text that Contains → pur → Red Text", (doc) => rule(doc, "D", "textContains", "redText", "Text that Contains", ["pur"])),
  T(102, "conditional", "Student Name (B4:B15) में Unique Values: Green Fill with Dark Green Text।", "B4:B15 → Highlight Cells Rules → Duplicate Values → पहले box में Unique → Green Fill with Dark Green Text।", "B4:B15 → Duplicate Values → Unique → Green Fill with Dark Green Text", (doc) => rule(doc, "B", "unique", "greenDarkGreen", "Unique Values")),
  T(103, "conditional", "Fee Paid (G4:G15) में सबसे कम 3: Light Red Fill with Dark Red Text।", "G4:G15 → Top/Bottom Rules → Bottom 10 Items → 3 → Light Red Fill with Dark Red Text।", "G4:G15 → Bottom 10 Items → 3 → Light Red Fill with Dark Red Text", (doc) => rule(doc, "G", "bottom", "lightRedDarkRed", "Bottom 10 Items", [3])),
  T(104, "conditional", "Balance (H4:H15) में Top 10%: Yellow Fill with Dark Yellow Text।", "H4:H15 → Top/Bottom Rules → Top 10% → 10 → Yellow Fill with Dark Yellow Text।", "H4:H15 → Top 10% → 10 → Yellow Fill with Dark Yellow Text", (doc) => rule(doc, "H", "topPercent", "yellowDarkYellow", "Top 10%", [10])),
  T(105, "conditional", "Balance (H4:H15) में Bottom 10%: Green Fill with Dark Green Text।", "H4:H15 → Top/Bottom Rules → Bottom 10% → 10 → Green Fill with Dark Green Text।", "H4:H15 → Bottom 10% → 10 → Green Fill with Dark Green Text", (doc) => rule(doc, "H", "bottomPercent", "greenDarkGreen", "Bottom 10%", [10])),
  T(106, "conditional", "Fee Paid (G4:G15) में औसत से ज़्यादा: Green Fill with Dark Green Text।", "G4:G15 → Top/Bottom Rules → Above Average → Green Fill with Dark Green Text।", "G4:G15 → Above Average → Green Fill with Dark Green Text", (doc) => rule(doc, "G", "aboveAverage", "greenDarkGreen", "Above Average")),
  T(107, "conditional", "Paid % (I4:I15) में औसत से कम: Red Text।", "I4:I15 → Top/Bottom Rules → Below Average → Red Text।", "I4:I15 → Below Average → Red Text", (doc) => rule(doc, "I", "belowAverage", "redText", "Below Average")),
  T(108, "conditional", "Fee Paid (G4:G15) पर Green Data Bar लगाएँ।", "G4:G15 → Conditional Formatting → Data Bars → Green Data Bar।", "G4:G15 → Data Bars → Green", (doc) => rule(doc, "G", "dataBar", "greenBar", "Green Data Bar")),
  T(109, "conditional", "Balance (H4:H15) पर Red Data Bar लगाएँ।", "H4:H15 → Conditional Formatting → Data Bars → Red Data Bar।", "H4:H15 → Data Bars → Red", (doc) => rule(doc, "H", "dataBar", "redBar", "Red Data Bar")),
  T(110, "conditional", "Paid % (I4:I15) पर Color Scale: Red – Yellow – Green।", "I4:I15 → Color Scales → Red - Yellow - Green Color Scale।", "I4:I15 → Color Scales → Red - Yellow - Green", (doc) => rule(doc, "I", "colorScale", "redYellowGreen", "Red - Yellow - Green Color Scale")),
  T(111, "conditional", "Total Fee (F4:F15) पर Color Scale: Green – White।", "F4:F15 → Color Scales → Green - White Color Scale।", "F4:F15 → Color Scales → Green - White", (doc) => rule(doc, "F", "colorScale", "greenWhite", "Green - White Color Scale")),
  T(112, "conditional", "Paid % (I4:I15) पर Icon Set 3 Arrows और Fee Paid (G4:G15) पर 3 Traffic Lights लगाएँ।", "I4:I15 → Icon Sets → 3 Arrows; G4:G15 → Icon Sets → 3 Traffic Lights।", "I4:I15 → Icon Sets → 3 Arrows → G4:G15 → 3 Traffic Lights", (doc) => all(
    rule(doc, "I", "iconSet", "arrows3", "3 Arrows"), rule(doc, "G", "iconSet", "trafficLights3", "3 Traffic Lights"))),

  // ===== Styles & Tables =====
  T(114, "styles", "A1 पर Cell Style \"Title\" लगाएँ।", "A1 → HOME → Styles → Cell Styles → Titles and Headings → Title।", "A1 → Cell Styles → Title", (doc) => all(
    need(Number(cell(doc, "A1").fontSize) === 18 && cell(doc, "A1").fontFamily === "Calibri Light", "A1 पर Title style नहीं है (Calibri Light, 18)।"))),
  T(115, "styles", "Headings (A3:J3) पर Cell Style \"Heading 2\" लगाएँ।", "A3:J3 → Cell Styles → Heading 2।", "A3:J3 → Cell Styles → Heading 2", (doc) =>
    all(every(doc, HEAD, (c) => Number(c.fontSize) === 13 && isHex(c.fontColor, "44546A") && heavy(sides(c.border).b), "पर Heading 2 style नहीं है।"))),
  T(116, "styles", "Total row (A16:J16) पर Cell Style \"Total\" लगाएँ।", "A16:J16 → Cell Styles → Total।", "A16:J16 → Cell Styles → Total", (doc) =>
    all(every(doc, range("AJ", TOTAL, TOTAL), (c) => c.bold && Boolean(sides(c.border).t) && heavy(sides(c.border).b), "पर Total style नहीं है।"))),
  T(117, "styles", "Result में Pass वाली cells पर Cell Style \"Good\" और Fail वाली (J7, J11) पर \"Bad\" लगाएँ।", "J4:J15 → Cell Styles → Good; फिर J7 और J11 (Ctrl से) → Cell Styles → Bad।", "J4:J15 → Good → J7, J11 → Bad", (doc) => all(
    every(doc, ["J7", "J11"], (c) => isHex(c.fillColor, "FFC7CE"), "(Fail) पर Bad style नहीं है।"),
    every(doc, STUDENTS("J").filter((ref) => !["J7", "J11"].includes(ref)), (c) => isHex(c.fillColor, "C6EFCE"), "(Pass) पर Good style नहीं है।"))),
  T(118, "styles", "A18 पर Cell Style \"Note\" और A19 पर \"Explanatory Text\" लगाएँ।", "A18 → Cell Styles → Note; A19 → Cell Styles → Explanatory Text।", "A18 → Note → A19 → Explanatory Text", (doc) => all(
    need(isHex(cell(doc, "A18").fillColor, "FFFFCC"), "A18 पर Note style नहीं है।"), need(cell(doc, "A19").italic && isHex(cell(doc, "A19").fontColor, "7F7F7F"), "A19 पर Explanatory Text style नहीं है।"))),
  T(119, "styles", "F4:G15 पर Cell Style \"Input\" और H4:H15 पर \"Calculation\" लगाएँ।", "F4:G15 → Cell Styles → Input; H4:H15 → Cell Styles → Calculation।", "F4:G15 → Input → H4:H15 → Calculation", (doc) => all(
    every(doc, [...STUDENTS("F"), ...STUDENTS("G")], (c) => isHex(c.fillColor, "FFCC99"), "पर Input style नहीं है।"), every(doc, STUDENTS("H"), (c) => isHex(c.fillColor, "F2F2F2") && isHex(c.fontColor, "FA7D00"), "पर Calculation style नहीं है।"))),
  T(120, "styles", "L4:M6 पर Cell Style \"Neutral\" और L3:M3 पर \"Heading 4\" लगाएँ।", "L4:M6 → Cell Styles → Neutral; L3:M3 → Cell Styles → Heading 4।", "L4:M6 → Neutral → L3:M3 → Heading 4", (doc) => all(
    every(doc, refs("L4:M6"), (c) => isHex(c.fillColor, "FFEB9C"), "पर Neutral style नहीं है।"), every(doc, ["L3", "M3"], (c) => c.bold && isHex(c.fontColor, "44546A"), "पर Heading 4 style नहीं है।"))),
  T(121, "styles", "Table (A3:J15) पर Format as Table → Table Style Medium 2 लगाएँ।", "A3:J15 → HOME → Styles → Format as Table → Medium → Table Style Medium 2 → OK (My table has headers ✔)।", "A3:J15 → Format as Table → Table Style Medium 2 → OK", (doc) => all(
    need(isHex(cell(doc, "A3").fillColor, "4472C4") && isHex(cell(doc, "A5").fillColor, "D9E1F2"), "Table Style Medium 2 नहीं लगा (नीली heading, हल्की नीली धारियाँ)।"), need(Boolean(sheet(doc).filter), "Format as Table से filter बटन भी आते हैं — वे नहीं मिले।"))),
  T(122, "styles", "Table (A3:J15) पर Format as Table → Table Style Light 9 लगाएँ।", "A3:J15 → Format as Table → Light → Table Style Light 9।", "A3:J15 → Format as Table → Table Style Light 9 → OK", (doc) =>
    isHex(cell(doc, "A3").fillColor, "4472C4") && isHex(cell(doc, "A5").fillColor, "FFFFFF") ? ok() : no("Table Style Light 9 नहीं लगा (नीली heading, सफ़ेद rows)।")),
  T(123, "styles", "Table (A3:J15) पर Format as Table → Table Style Medium 7 (हरा) लगाएँ।", "A3:J15 → Format as Table → Medium → Table Style Medium 7।", "A3:J15 → Format as Table → Table Style Medium 7 → OK", (doc) =>
    isHex(cell(doc, "A3").fillColor, "70AD47") && isHex(cell(doc, "A5").fillColor, "E2EFDA") ? ok() : no("Table Style Medium 7 नहीं लगा (हरी heading, हल्की हरी धारियाँ)।")),
  T(124, "styles", "Course summary (L3:M6) पर Format as Table → Table Style Medium 3 (नारंगी) लगाएँ।", "L3:M6 → Format as Table → Medium → Table Style Medium 3।", "L3:M6 → Format as Table → Table Style Medium 3 → OK", (doc) =>
    isHex(cell(doc, "L3").fillColor, "ED7D31") && isHex(cell(doc, "L5").fillColor, "FCE4D6") ? ok() : no("L3:M6 पर Table Style Medium 3 नहीं लगा।")),

  // ===== HOME · Cells =====
  T(126, "cells", "Column H (Balance) से पहले एक नया column डालें।", "Column H select → HOME → Insert ▾ → Insert Sheet Columns।", "H → Insert ▾ → Insert Sheet Columns", (doc) =>
    isEmpty(doc, "H3") && text(doc, "I3") === "Balance" ? ok() : no("Column H खाली नहीं है — Balance अब column I में होना चाहिए।")),
  T(127, "cells", "Row 15 (दोबारा आई Amit Gupta की row) को Delete करें।", "Row 15 select → HOME → Delete ▾ → Delete Sheet Rows।", "Row 15 → Delete ▾ → Delete Sheet Rows", (doc) => all(
    need(text(doc, "A15") === "Total", "Row 15 delete नहीं हुई (Total अब row 15 में आना चाहिए)।"), need(studentNames(doc).filter((name) => name === "Amit Gupta").length === 1, "Amit Gupta अभी भी दो बार है।"))),
  T(128, "cells", "A5:J5 पर Insert Cells → Shift cells down करें (Course summary न खिसके)।", "A5:J5 → HOME → Insert ▾ → Insert Cells → Shift cells down → OK।", "A5:J5 → Insert ▾ → Insert Cells → Shift cells down → OK", (doc) => all(
    need(isEmpty(doc, "B5") && text(doc, "B6") === "Priya Meena", "A5:J5 पर खाली cells नहीं आईं (Priya Meena अब row 6 में होनी चाहिए)।"),
    need(text(doc, "L5") === "Steno", "Course summary भी खिसक गई — पूरी row नहीं, सिर्फ़ A5:J5 की cells।"))),
  T(129, "cells", "K4:K15 पर Insert Cells → Shift cells right करें।", "K4:K15 → Insert ▾ → Insert Cells → Shift cells right → OK।", "K4:K15 → Insert Cells → Shift cells right → OK", (doc) =>
    text(doc, "M4") === "LDC" && Number(value(doc, "N4")) === 4 && isEmpty(doc, "L4") && text(doc, "L3") === "Course" ? ok() : no("Rows 4–15 की cells दाईं ओर नहीं खिसकीं (LDC अब M4 में होना चाहिए, L3 वहीं रहे)।")),
  T(130, "cells", "A6:J6 को Delete Cells → Shift cells up से हटाएँ (Course summary न खिसके)।", "A6:J6 → HOME → Delete ▾ → Delete Cells → Shift cells up → OK।", "A6:J6 → Delete Cells → Shift cells up → OK", (doc) => all(
    need(text(doc, "B6") === "Neha Bairwa", "A6:J6 नहीं हटीं (Neha Bairwa अब row 6 में होनी चाहिए)।"), need(text(doc, "L6") === "Typing", "Course summary भी खिसक गई — पूरी row नहीं, सिर्फ़ A6:J6।"))),
  T(131, "cells", "Rows 4 से 15 की Row Height 20 करें।", "Rows 4–15 select → HOME → Format → Row Height → 20 → OK।", "Rows 4–15 → Format → Row Height 20", (doc) => {
    const bad = ROWS.find((row) => !near(sheet(doc).rowHeights?.[String(row)], 20));
    return bad ? no(`Row ${bad} की height 20 नहीं है।`) : ok();
  }),
  T(132, "cells", "A1 का Font Size 20 करें और Row 1 पर AutoFit Row Height लगाएँ।", "A1 → Size 20 → Row 1 → HOME → Format → AutoFit Row Height।", "A1 → 20 → Format → AutoFit Row Height", (doc) => all(
    need(Number(cell(doc, "A1").fontSize) === 20, "A1 का Size 20 नहीं है।"), need((sheet(doc).autoFitRows ?? []).includes(1), "Row 1 पर AutoFit Row Height नहीं लगा।"))),
  T(133, "cells", "Columns F से I की Column Width 12 करें।", "Columns F:I select → HOME → Format → Column Width → 12 → OK।", "F:I → Format → Column Width 12", (doc) => {
    const bad = ["F", "G", "H", "I"].find((col) => !near(sheet(doc).colWidths?.[col], 12));
    return bad ? no(`Column ${bad} की width 12 नहीं है।`) : ok();
  }),
  T(134, "cells", "Rows 10, 11, 12 को Hide करें।", "Rows 10–12 select → right-click → Hide (या Format → Hide & Unhide → Hide Rows; shortcut Ctrl+9)।", "Rows 10–12 → Ctrl+9 (या right-click → Hide)", (doc) => {
    const hidden = sheet(doc).hiddenRows ?? [];
    return [10, 11, 12].every((row) => hidden.includes(row)) && hidden.length === 3 ? ok() : no("सिर्फ़ rows 10, 11, 12 hide होनी चाहिए।");
  }),
  T(136, "cells", "Sheet tab का रंग Light Green करें।", "Sheet tab पर right-click → Tab Color → Standard Colors → Light Green।", "Sheet tab → right-click → Tab Color → Light Green", (doc) => isHex(sheet(doc).tabColor, "92D050") ? ok() : no("Tab Color Light Green नहीं है।")),
  T(137, "cells", "Fee cells (F4:G15) को Unlock करें और फिर Sheet Protect करें।", "F4:G15 → HOME → Format → Lock Cell (हटाएँ) → REVIEW → Protect Sheet → OK।", "F4:G15 → Format → Lock Cell → Protect Sheet → OK", (doc) => all(
    every(doc, [...STUDENTS("F"), ...STUDENTS("G")], (c) => c.locked === false, "अभी locked है — Format → Lock Cell से unlock करें।"),
    need(cell(doc, "H4").locked !== false, "दूसरी cells locked रहनी चाहिए — सिर्फ़ F4:G15 unlock।"), need(Boolean(sheet(doc).protected), "Sheet protect नहीं हुई।"))),
  T(138, "cells", "Balance और Paid % (H4:I15) के formulas छिपाएँ: Format Cells → Protection → Hidden, फिर Protect Sheet।", "H4:I15 → Ctrl+1 → Protection → Hidden ✔ → OK → REVIEW → Protect Sheet → OK।", "H4:I15 → Ctrl+1 → Protection → Hidden ✔ → Protect Sheet", (doc) => all(
    every(doc, [...STUDENTS("H"), ...STUDENTS("I")], (c) => Boolean(c.hiddenFormula), "पर Hidden ✔ नहीं है।"), need(Boolean(sheet(doc).protected), "Sheet protect नहीं हुई — Hidden का असर protect करने पर ही होता है।"))),
  T(139, "cells", "Sheet का नाम \"Fees 2026\" करें।", "Sheet tab पर double-click → Fees 2026 → Enter।", "Sheet1 पर double-click → Fees 2026 → Enter", (doc) => String(sheet(doc).name ?? "").trim() === "Fees 2026" ? ok() : no(`Sheet का नाम अभी "${sheet(doc).name ?? "Sheet1"}" है।`)),

  // ===== Clipboard =====
  T(140, "clipboard", "Course summary (L3:M6) को Cut करके O3 पर Paste करें।", "L3:M6 → Ctrl+X → O3 → Ctrl+V।", "L3:M6 → Ctrl+X → O3 → Ctrl+V", (doc) =>
    text(doc, "O3") === "Course" && Number(value(doc, "P6")) === 4 && isEmpty(doc, "L3") ? ok() : no("Summary O3:P6 पर नहीं गई, या L3:M6 में अभी भी है (Copy नहीं, Cut)।")),
  T(141, "clipboard", "Headings (A3:J3) को Copy करके A22 पर Paste करें।", "A3:J3 → Ctrl+C → A22 → Ctrl+V।", "A3:J3 → Ctrl+C → A22 → Ctrl+V", (doc) => all(
    need(text(doc, "A22") === "S.No" && text(doc, "J22") === "Result", "A22:J22 में headings नहीं आईं।"), need(cell(doc, "A22").bold && isHex(cell(doc, "A22").fillColor, "DDEBF7"), "Format भी साथ आना चाहिए (सामान्य Paste)।"), need(text(doc, "A3") === "S.No", "A3 की heading हट गई — Cut नहीं, Copy।"))),
  T(142, "clipboard", "Balance (H4:H15) के formulas को उसी जगह Paste Values से values बना दें।", "H4:H15 → Ctrl+C → (वहीं) HOME → Paste ▾ → Paste Values (123)।", "H4:H15 → Ctrl+C → Paste ▾ → Values", (doc) => all(
    every(doc, STUDENTS("H"), (c) => !c.formula, "में अभी भी formula है।"), need(Number(value(doc, "H5")) === 6000 && Number(value(doc, "H4")) === 0, "Values बदल गईं — वही अंक रहने चाहिए।"))),
  T(143, "clipboard", "F16 (Total) को Copy करके F18 पर Paste Special → Formulas करें।", "F16 → Ctrl+C → F18 → Paste ▾ → Paste Special → Formulas → OK।", "F16 → Ctrl+C → F18 → Paste Special → Formulas → OK", (doc) => all(
    need(/^=SUM\(/i.test(String(cell(doc, "F18").formula ?? "")), "F18 में formula नहीं आया।"), need(cell(doc, "F18").numberFormat === "General", "Format भी आ गया — Paste Special में सिर्फ़ Formulas चुनें।"))),
  T(144, "clipboard", "Headings (A3:J3) को Copy करके L10 पर Paste Special → Transpose करें (खड़ी list)।", "A3:J3 → Ctrl+C → L10 → Paste ▾ → Paste Special → Transpose ✔ → OK।", "A3:J3 → Ctrl+C → L10 → Paste Special → Transpose ✔ → OK", (doc) =>
    text(doc, "L10") === "S.No" && text(doc, "L19") === "Result" && isEmpty(doc, "M10") ? ok() : no("Headings L10 से L19 तक खड़ी नहीं आईं (Transpose ✔ करें)।")),
  T(145, "clipboard", "Headings (A3:J3) का सिर्फ़ format A22:J22 पर Paste Special → Formats से लगाएँ।", "A3:J3 → Ctrl+C → A22 → Paste Special → Formats → OK।", "A3:J3 → Ctrl+C → A22 → Paste Special → Formats → OK", (doc) => all(
    every(doc, range("AJ", 22, 22), (c) => c.bold && isHex(c.fillColor, "DDEBF7"), "पर heading वाला format नहीं आया।"), every(doc, range("AJ", 22, 22), (c) => c.value === null || c.value === "", "में text भी आ गया — सिर्फ़ Formats।"))),
  T(146, "clipboard", "Table (A3:J16) में borders लगे हैं। उसे A22 पर Paste Special → All except borders करें।", "A3:J16 → Ctrl+C → A22 → Paste Special → All except borders → OK।", "A3:J16 → Ctrl+C → A22 → Paste Special → All except borders → OK", (doc) => all(
    need(text(doc, "A22") === "S.No" && text(doc, "B23") === "Rahul Sharma", "Data A22 पर नहीं आया।"), every(doc, ["A22", "B23", "J35"], (c) => !c.border, "पर border आ गया — All except borders चुनें।")),
    (doc) => { for (const ref of [...range("AJ", 3, TOTAL)]) put(doc, ref, { border: "trbl" }); }),
  T(147, "clipboard", "Column B की width Column L पर Paste Special → Column widths से लगाएँ।", "B3 (या column B) → Ctrl+C → L3 → Paste Special → Column widths → OK।", "B → Ctrl+C → L → Paste Special → Column widths → OK", (doc) => all(
    need(near(sheet(doc).colWidths?.L, 18), "Column L की width 18 (B जितनी) नहीं हुई।"), need(text(doc, "L3") === "Course", "L3 का text बदल गया — सिर्फ़ Column widths।"))),
  T(148, "clipboard", "K2 में 1.1 लिखें, Copy करें और Total Fee (F4:F15) पर Paste Special → Multiply करें (fees 10% बढ़ें)।", "K2: 1.1 → Ctrl+C → F4:F15 → Paste Special → Operation: Multiply → OK।", "K2: 1.1 → Ctrl+C → F4:F15 → Paste Special → Multiply → OK", (doc) => {
    const bad = ROWS.find((row) => !near(value(doc, `F${row}`), SAMPLE_STUDENTS[row - FIRST][5] * 1.1, 0.01));
    return bad ? no(`F${bad} में ${SAMPLE_STUDENTS[bad - FIRST][5] * 1.1} नहीं आया (Paste Special → Multiply)।`) : ok();
  }),
  T(149, "clipboard", "Format Painter पर double-click करके A3:J3 का format L3:M3 और A22:J22 दोनों पर लगाएँ।", "A3 → Format Painter पर double-click → L3:M3 पर drag → A22:J22 पर drag → Esc।", "A3:J3 → Format Painter (double-click) → L3:M3 → A22:J22 → Esc", (doc) => all(
    every(doc, ["L3", "M3"], (c) => isHex(c.fillColor, "DDEBF7"), "पर heading वाली नीली fill नहीं आई।"), every(doc, range("AJ", 22, 22), (c) => c.bold && isHex(c.fillColor, "DDEBF7"), "पर format नहीं आया।"))),

  // ===== Editing: Fill, Find, Go To =====
  T(150, "editing", "F16 खाली है — AutoSum से Total Fee का कुल लगाएँ।", "F16 → HOME → Editing → AutoSum (Σ) → Enter (=SUM(F4:F15))। Shortcut: Alt+=।", "F16 → AutoSum → Enter", (doc) =>
    strip(cell(doc, "F16").formula).replace(/\s/g, "") === "=SUM(F4:F15)" ? ok() : no("F16 में =SUM(F4:F15) नहीं है।"), (doc) => put(doc, "F16", { value: null, formula: null })),
  T(151, "editing", "K4 में =F4*10% लिखें और K4:K15 पर Fill Down करें।", "K4: =F4*10% → K4:K15 select → Ctrl+D (या HOME → Fill → Down)।", "K4: =F4*10% → K4:K15 → Ctrl+D", (doc) =>
    String(cell(doc, "K15").formula ?? "").replace(/\s/g, "").toUpperCase() === "=F15*10%" ? ok() : no("K15 में =F15*10% नहीं आया — K4:K15 select करके Ctrl+D।")),
  T(152, "editing", "F17 में =F16/12 लिखें और F17:H17 पर Fill Right करें।", "F17: =F16/12 → F17:H17 select → Ctrl+R (या Fill → Right)।", "F17: =F16/12 → F17:H17 → Ctrl+R", (doc) =>
    String(cell(doc, "H17").formula ?? "").replace(/\s/g, "").toUpperCase() === "=H16/12" ? ok() : no("H17 में =H16/12 नहीं आया — F17:H17 select करके Ctrl+R।")),
  T(153, "editing", "S.No (A4:A15) में A4 में 1 है — Fill → Series से 1 से 12 भरें।", "A4:A15 select → HOME → Fill → Series → Columns, Linear, Step value 1, Stop value 12 → OK।", "A4:A15 → Fill → Series → Columns, Linear, 1, 12 → OK", (doc) => {
    const bad = ROWS.find((row) => Number(value(doc, `A${row}`)) !== row - FIRST + 1);
    return bad ? no(`A${bad} में ${bad - FIRST + 1} नहीं है।`) : ok();
  }, (doc) => { for (const row of ROWS) put(doc, `A${row}`, { value: row === FIRST ? 1 : null }); }),
  T(154, "editing", "L8 में 1 लिखें और Series से row में 5-5 बढ़ते अंक 50 तक भरें।", "L8: 1 → L8 select → Fill → Series → Rows, Linear, Step 5, Stop 50 → OK।", "L8: 1 → Fill → Series → Rows, Step 5, Stop 50 → OK", (doc) =>
    Number(value(doc, "L8")) === 1 && Number(value(doc, "M8")) === 6 && Number(value(doc, "U8")) === 46 && isEmpty(doc, "V8") ? ok() : no("L8 से U8 तक 1, 6, 11 ... 46 नहीं आए (Rows, Step 5, Stop 50)।")),
  T(155, "editing", "E20 में 01-01-2026 लिखें और Series से हर महीने की 1 तारीख 01-12-2026 तक (नीचे) भरें।", "E20: 01-01-2026 → E20 select → Fill → Series → Columns, Date, Month, Step 1, Stop 01-12-2026 → OK।", "E20 → Fill → Series → Columns, Date, Month, Stop 01-12-2026 → OK", (doc) =>
    Number(value(doc, "E20")) === day(1, 1) && Number(value(doc, "E21")) === day(2, 1) && Number(value(doc, "E31")) === day(12, 1) ? ok() : no("E20 से E31 तक हर महीने की 1 तारीख नहीं आई (Date unit: Month)।")),
  T(156, "editing", "Course summary (L3:M6) का सिर्फ़ data हटाएँ — Clear Contents (format रहे)।", "L3:M6 → HOME → Clear ▾ → Clear Contents (या Delete key)।", "L3:M6 → Clear ▾ → Clear Contents", (doc) => all(
    every(doc, refs("L3:M6"), (c) => c.value === null || c.value === "", "में अभी भी data है।"), need(isHex(cell(doc, "L3").fillColor, "E2EFDA"), "Format भी हट गया — Clear All नहीं, Clear Contents।"))),
  T(159, "editing", "Replace से \"Steno\" को \"Stenographer\" करें — Match entire cell contents ✔ (A20 का text न बदले)।", "Ctrl+H → Find: Steno → Replace: Stenographer → Options → Match entire cell contents ✔ → Replace All।", "Ctrl+H → Steno → Stenographer → Match entire cell contents ✔ → Replace All", (doc) => all(
    need(STUDENTS("C").filter((ref) => text(doc, ref) === "Stenographer").length === 4, "चारों Steno → Stenographer नहीं हुए।"), need(text(doc, "A20") === "Steno batch starts Monday", "A20 का text भी बदल गया — Match entire cell contents ✔ करें।")),
    (doc) => put(doc, "A20", { value: "Steno batch starts Monday" })),
  T(160, "editing", "Replace से \"ldc\" (छोटे अक्षर) को \"LDC Clerk\" करें — Match case ✘ रखें।", "Ctrl+H → Find: ldc → Replace: LDC Clerk → Match case ✘ → Replace All।", "Ctrl+H → ldc → LDC Clerk → Replace All", (doc) =>
    STUDENTS("C").filter((ref) => text(doc, ref) === "LDC Clerk").length === 4 ? ok() : no("चारों LDC → LDC Clerk नहीं हुए (Match case ✘ हो तो छोटे-बड़े अक्षर का फ़र्क नहीं पड़ता)।")),
  T(161, "editing", "Table (A3:J16) की खाली cells Go To Special → Blanks से चुनें और Yellow fill करें।", "A3:J16 → HOME → Find & Select → Go To Special → Blanks → OK → Fill Color → Yellow।", "A3:J16 → Go To Special → Blanks → OK → Fill Yellow", (doc) => all(
    every(doc, ["B16", "C16", "D16", "E16", "I16", "J16"], (c) => isHex(c.fillColor, "FFFF00"), "(खाली cell) Yellow नहीं है।"), need(!isHex(cell(doc, "A4").fillColor, "FFFF00") && !isHex(cell(doc, "F16").fillColor, "FFFF00"), "भरी हुई cells भी पीली हो गईं — सिर्फ़ Blanks।"))),
  T(162, "editing", "Go To Special → Formulas से formula वाली सभी cells चुनें और Bold करें।", "किसी एक cell पर click → Find & Select → Go To Special → Formulas → OK → Ctrl+B।", "Go To Special → Formulas → OK → Ctrl+B", (doc) => all(
    every(doc, ["H4", "I9", "H15", "F16", "G16", "H16"], (c) => c.bold, "(formula) Bold नहीं है।"), need(!cell(doc, "B4").bold && !cell(doc, "F4").bold, "बिना formula वाली cells भी Bold हो गईं — सिर्फ़ Formulas।"))),
  T(163, "editing", "A4:J15 में Go To Special → Constants से बिना formula वाली cells चुनें और Italic करें।", "A4:J15 → Go To Special → Constants → OK → Ctrl+I।", "A4:J15 → Go To Special → Constants → OK → Ctrl+I", (doc) => all(
    every(doc, ["A4", "B4", "F4", "J15"], (c) => c.italic, "(constant) Italic नहीं है।"), every(doc, ["H4", "I4"], (c) => !c.italic, "(formula) भी Italic हो गई — सिर्फ़ Constants।"))),

  // ===== INSERT =====
  T(164, "insert", "Course summary (L3:M6) का Clustered Bar chart बनाएँ।", "L3:M6 → INSERT → Charts → Bar → Clustered Bar।", "L3:M6 → INSERT → Bar → Clustered Bar", (doc) => {
    const chart = (sheet(doc).charts ?? []).find((c) => c.type === "bar");
    return !chart ? no("Bar chart नहीं मिला।") : strip(chart.range) === "L3:M6" ? ok() : no("Bar chart का data L3:M6 नहीं है।");
  }),
  T(165, "insert", "Fee Paid (G3:G15) का Line chart बनाएँ और Chart Title \"Fee Paid\" लिखें।", "G3:G15 → INSERT → Line → Line with Markers → Chart Title → Fee Paid → OK।", "G3:G15 → INSERT → Line → Chart Title → Fee Paid", (doc) => {
    const chart = (sheet(doc).charts ?? []).find((c) => c.type === "line");
    if (!chart) return no("Line chart नहीं मिला।");
    if (strip(chart.range) !== "G3:G15") return no("Line chart का data G3:G15 नहीं है।");
    return chart.title.trim().toLowerCase() === "fee paid" ? ok() : no("Chart Title \"Fee Paid\" नहीं है।");
  }),
  T(166, "insert", "Course summary (L3:M6) का Pie chart बनाएँ, Chart Title \"Students\"।", "L3:M6 → INSERT → Pie or Doughnut → Pie → Chart Title → Students।", "L3:M6 → Pie → Chart Title → Students", (doc) => {
    const chart = (sheet(doc).charts ?? []).find((c) => c.type === "pie");
    if (!chart || strip(chart.range) !== "L3:M6") return no("L3:M6 का Pie chart नहीं मिला।");
    return chart.title.trim().toLowerCase() === "students" ? ok() : no("Chart Title \"Students\" नहीं है।");
  }),
  T(168, "insert", "Course summary (L3:M6) का Line chart बनाएँ।", "L3:M6 → INSERT → Charts → Line → Line with Markers।", "L3:M6 → INSERT → Line", (doc) =>
    (sheet(doc).charts ?? []).some((c) => c.type === "line" && strip(c.range) === "L3:M6") ? ok() : no("L3:M6 का Line chart नहीं मिला।")),
  T(169, "insert", "A20 में © symbol डालें।", "A20 → INSERT → Symbols → Symbol → © → Insert।", "A20 → INSERT → Symbol → © → Insert", (doc) => text(doc, "A20").includes("©") ? ok() : no("A20 में © नहीं है।")),
  T(170, "insert", "A21 में ° (degree) symbol डालें।", "A21 → INSERT → Symbol → ° → Insert।", "A21 → INSERT → Symbol → ° → Insert", (doc) => text(doc, "A21").includes("°") ? ok() : no("A21 में ° नहीं है।")),
  T(171, "insert", "A19 पर email का Hyperlink mailto:info@sctyping.com लगाएँ।", "A19 → INSERT → Hyperlink → Address: mailto:info@sctyping.com → OK।", "A19 → Hyperlink → mailto:info@sctyping.com → OK", (doc) =>
    String(cell(doc, "A19").link ?? "").trim().toLowerCase() === "mailto:info@sctyping.com" ? ok() : no("A19 पर mailto:info@sctyping.com link नहीं है।")),

  // ===== PAGE LAYOUT tab =====
  T(175, "layout", "Paper Size Legal करें।", "PAGE LAYOUT → Size → Legal।", "PAGE LAYOUT → Size → Legal", (doc) => sheet(doc).paperSize === "Legal" ? ok() : no("Paper Size Legal नहीं है।")),
  T(176, "layout", "Paper Size A3 करें।", "PAGE LAYOUT → Size → A3।", "PAGE LAYOUT → Size → A3", (doc) => sheet(doc).paperSize === "A3" ? ok() : no("Paper Size A3 नहीं है।")),
  T(177, "layout", "Margins Wide करें।", "PAGE LAYOUT → Margins → Wide।", "PAGE LAYOUT → Margins → Wide", (doc) => sheet(doc).margins === "Wide" ? ok() : no("Margins Wide नहीं हैं।")),
  T(179, "layout", "Row 10 से पहले Page Break डालें।", "A10 पर click → PAGE LAYOUT → Breaks → Insert Page Break।", "A10 → Breaks → Insert Page Break", (doc) => all(
    need((sheet(doc).rowBreaks ?? []).includes(10), "Row 10 के ऊपर page break नहीं है (A10 में click करके Insert Page Break)।"), need((sheet(doc).rowBreaks ?? []).length === 1, "सिर्फ़ एक page break चाहिए।"))),
  T(183, "layout", "Print Titles: Columns A और B हर page पर बाईं ओर repeat हों ($A:$B)।", "PAGE LAYOUT → Print Titles → Columns to repeat at left: $A:$B → OK।", "Print Titles → Columns to repeat at left: $A:$B → OK", (doc) => strip(sheet(doc).printTitleCols) === "A:B" ? ok() : no("Columns to repeat at left $A:$B नहीं है।")),
  T(184, "layout", "Scale 80% करें।", "PAGE LAYOUT → Scale to Fit → Scale: 80%।", "PAGE LAYOUT → Scale 80%", (doc) => Number(sheet(doc).scale) === 80 ? ok() : no(`Scale ${sheet(doc).scale ?? 100}% है — 80% चाहिए।`)),
  T(185, "layout", "Scale to Fit: Width 1 page और Height 1 page करें।", "PAGE LAYOUT → Width ▾ → 1 page; Height ▾ → 1 page।", "PAGE LAYOUT → Width 1 page → Height 1 page", (doc) => all(
    need(Number(sheet(doc).fitWidth) === 1, "Width 1 page नहीं है।"), need(Number(sheet(doc).fitHeight) === 1, "Height 1 page नहीं है।"))),
  T(186, "layout", "Gridlines screen पर बंद करें पर print में चालू करें।", "PAGE LAYOUT → Sheet Options → Gridlines: View ✘, Print ✔।", "Sheet Options → Gridlines View ✘ → Print ✔", (doc) => all(
    need(!sheet(doc).gridlines, "Gridlines View ✘ नहीं है।"), need(Boolean(sheet(doc).printGridlines), "Gridlines Print ✔ नहीं है।"))),
  T(187, "layout", "Headings (A B C / 1 2 3) print में चालू करें, screen पर रहने दें।", "PAGE LAYOUT → Sheet Options → Headings: Print ✔ (View ✔ ही रहे)।", "Sheet Options → Headings Print ✔", (doc) => all(
    need(Boolean(sheet(doc).printHeadings), "Headings Print ✔ नहीं है।"), need(sheet(doc).headings !== false, "Headings View बंद हो गया — उसे ✔ रहने दें।"))),

  // ===== Page Setup dialog =====
  T(188, "pagesetup", "Page Setup → Page: Landscape और Adjust to 90%।", "PAGE LAYOUT → Page Setup (कोने का ↘) → Page → Landscape → Adjust to: 90 → OK।", "Page Setup → Page → Landscape → Adjust to 90% → OK", (doc) => all(
    need(sheet(doc).orientation === "landscape", "Orientation Landscape नहीं है।"), need(Number(sheet(doc).scale) === 90, "Adjust to 90% नहीं है।"))),
  T(189, "pagesetup", "Page Setup → Page: Fit to 1 page wide by 2 tall।", "Page Setup → Page → Fit to: 1 page(s) wide by 2 tall → OK।", "Page Setup → Page → Fit to 1 wide × 2 tall → OK", (doc) => all(
    need(Number(sheet(doc).fitWidth) === 1, "Fit to 1 page wide नहीं है।"), need(Number(sheet(doc).fitHeight) === 2, "2 tall नहीं है।"))),
  T(190, "pagesetup", "Page Setup → Page: Print quality 300 dpi।", "Page Setup → Page → Print quality: 300 dpi → OK।", "Page Setup → Page → Print quality 300 dpi → OK", (doc) => sheet(doc).printQuality === "300 dpi" ? ok() : no("Print quality 300 dpi नहीं है।")),
  T(191, "pagesetup", "Page Setup → Page: First page number 5।", "Page Setup → Page → First page number: 5 (Auto की जगह) → OK।", "Page Setup → Page → First page number 5 → OK", (doc) => Number(sheet(doc).firstPageNumber) === 5 ? ok() : no("First page number 5 नहीं है।")),
  T(192, "pagesetup", "Page Setup → Margins: Left 1.5 और Right 1.5 cm।", "Page Setup → Margins → Left 1.5, Right 1.5 → OK।", "Page Setup → Margins → Left 1.5 → Right 1.5 → OK", (doc) => all(
    need(sheet(doc).margins === "Custom" && near(sheet(doc).marginValues?.left, 1.5, 0.05), "Left margin 1.5 नहीं है।"), need(near(sheet(doc).marginValues?.right, 1.5, 0.05), "Right margin 1.5 नहीं है।"))),
  T(193, "pagesetup", "Page Setup → Margins: Header 1 और Footer 1 cm।", "Page Setup → Margins → Header 1, Footer 1 → OK।", "Page Setup → Margins → Header 1 → Footer 1 → OK", (doc) => all(
    need(sheet(doc).margins === "Custom" && near(sheet(doc).marginValues?.header, 1, 0.05), "Header margin 1 नहीं है।"), need(near(sheet(doc).marginValues?.footer, 1, 0.05), "Footer margin 1 नहीं है।"))),
  T(194, "pagesetup", "Page Setup → Margins: Center on page — Vertically ✔।", "Page Setup → Margins → Center on page: Vertically ✔ → OK।", "Page Setup → Margins → Vertically ✔ → OK", (doc) => sheet(doc).centerVertically ? ok() : no("Vertically ✔ नहीं है।")),
  T(195, "pagesetup", "Page Setup → Margins: Horizontally ✔ और Vertically ✔ दोनों।", "Page Setup → Margins → Horizontally ✔, Vertically ✔ → OK।", "Page Setup → Margins → Horizontally ✔ → Vertically ✔ → OK", (doc) => all(
    need(Boolean(sheet(doc).centerHorizontally), "Horizontally ✔ नहीं है।"), need(Boolean(sheet(doc).centerVertically), "Vertically ✔ नहीं है।"))),
  T(196, "pagesetup", "Page Setup → Header/Footer: Header में \"Page 1 of ?\" चुनें।", "Page Setup → Header/Footer → Header ▾ → Page 1 of ? → OK।", "Page Setup → Header/Footer → Header: Page 1 of ? → OK", (doc) =>
    String(sheet(doc).header?.center ?? "").replace(/\s/g, "") === "Page&[Page]of&[Pages]" ? ok() : no("Header \"Page 1 of ?\" नहीं है।")),
  T(197, "pagesetup", "Page Setup → Header/Footer: Footer में \"Sheet1, Page 1\" चुनें।", "Page Setup → Header/Footer → Footer ▾ → Sheet1, Page 1 → OK।", "Page Setup → Header/Footer → Footer: Sheet1, Page 1 → OK", (doc) =>
    String(sheet(doc).footer?.center ?? "").replace(/\s/g, "") === "&[Tab],Page&[Page]" ? ok() : no("Footer \"Sheet1, Page 1\" नहीं है।")),
  T(198, "pagesetup", "Custom Header: बाईं ओर \"Samradhi Classes\", दाईं ओर आज की तारीख।", "Page Setup → Header/Footer → Custom Header → Left section: Samradhi Classes → Right section → Insert Date (📅) → OK।", "Custom Header → Left: Samradhi Classes → Right: Insert Date → OK", (doc) => all(
    need(/samradhi classes/i.test(String(sheet(doc).header?.left ?? "")), "Header के left में Samradhi Classes नहीं है।"), need(String(sheet(doc).header?.right ?? "").includes("&[Date]"), "Header के right में Date (&[Date]) नहीं है।"))),
  T(199, "pagesetup", "Custom Footer: बाईं ओर File Name, दाईं ओर Sheet Name।", "Page Setup → Header/Footer → Custom Footer → Left → Insert File Name → Right → Insert Sheet Name → OK।", "Custom Footer → Left: File Name → Right: Sheet Name → OK", (doc) => all(
    need(String(sheet(doc).footer?.left ?? "").includes("&[File]"), "Footer के left में File Name (&[File]) नहीं है।"), need(String(sheet(doc).footer?.right ?? "").includes("&[Tab]"), "Footer के right में Sheet Name (&[Tab]) नहीं है।"))),
  T(200, "pagesetup", "Page Setup → Header/Footer: Different first page ✔।", "Page Setup → Header/Footer → Different first page ✔ → OK।", "Page Setup → Header/Footer → Different first page ✔ → OK", (doc) => sheet(doc).differentFirstPage ? ok() : no("Different first page ✔ नहीं है।")),
  T(201, "pagesetup", "Page Setup → Header/Footer: Different odd and even pages ✔ और Scale with document ✘।", "Page Setup → Header/Footer → Different odd and even pages ✔ → Scale with document ✘ → OK।", "Header/Footer → Different odd and even ✔ → Scale with document ✘ → OK", (doc) => all(
    need(Boolean(sheet(doc).differentOddEven), "Different odd and even pages ✔ नहीं है।"), need(sheet(doc).scaleWithDocument === false, "Scale with document ✘ नहीं है।"))),
  T(202, "pagesetup", "Page Setup → Sheet: Black and white ✔ और Draft quality ✔।", "Page Setup → Sheet → Print: Black and white ✔, Draft quality ✔ → OK।", "Page Setup → Sheet → Black and white ✔ → Draft quality ✔ → OK", (doc) => all(
    need(Boolean(sheet(doc).blackAndWhite), "Black and white ✔ नहीं है।"), need(Boolean(sheet(doc).draftQuality), "Draft quality ✔ नहीं है।"))),
  T(203, "pagesetup", "Page Setup → Sheet: Comments \"At end of sheet\" print हों।", "Page Setup → Sheet → Comments: At end of sheet → OK।", "Page Setup → Sheet → Comments: At end of sheet → OK", (doc) => sheet(doc).printComments === "atEnd" ? ok() : no("Comments: At end of sheet नहीं है।")),
  T(204, "pagesetup", "Page Setup → Sheet: Cell errors as <blank>।", "Page Setup → Sheet → Cell errors as: <blank> → OK।", "Page Setup → Sheet → Cell errors as: <blank> → OK", (doc) => sheet(doc).cellErrorsAs === "blank" ? ok() : no("Cell errors as <blank> नहीं है।")),
  T(205, "pagesetup", "Page Setup → Sheet: Page order \"Over, then down\"।", "Page Setup → Sheet → Page order: Over, then down → OK।", "Page Setup → Sheet → Over, then down → OK", (doc) => sheet(doc).pageOrder === "overThenDown" ? ok() : no("Page order Over, then down नहीं है।")),

  // ===== FORMULAS =====
  T(206, "formulas", "Course names (L4:L6) का नाम \"Courses\" रखें।", "L4:L6 → FORMULAS → Define Name → Name: Courses → OK।", "L4:L6 → Define Name → Courses → OK", (doc) => {
    const names = sheet(doc).definedNames ?? {}, key = Object.keys(names).find((name) => name.toLowerCase() === "courses");
    return !key ? no("\"Courses\" नाम नहीं मिला।") : strip(names[key]) === "L4:L6" ? ok() : no(`Courses अभी ${names[key]} के लिए है — L4:L6 चाहिए।`);
  }),
  T(207, "formulas", "Name Box से Student Name (B4:B15) का नाम \"Students\" रखें।", "B4:B15 select → बाईं ओर Name Box में Students लिखें → Enter।", "B4:B15 → Name Box: Students → Enter", (doc) => {
    const names = sheet(doc).definedNames ?? {}, key = Object.keys(names).find((name) => name.toLowerCase() === "students");
    return !key ? no("\"Students\" नाम नहीं मिला।") : strip(names[key]) === "B4:B15" ? ok() : no(`Students अभी ${names[key]} के लिए है — B4:B15 चाहिए।`);
  }),
  T(209, "formulas", "G4:G15 का नाम \"FeePaid\" रखें और F18 में =SUM(FeePaid) लिखें।", "G4:G15 → Name Box: FeePaid → Enter → F18: =SUM(FeePaid) → Enter।", "G4:G15 → FeePaid → F18: =SUM(FeePaid)", (doc) => all(
    need(Object.keys(sheet(doc).definedNames ?? {}).some((name) => name.toLowerCase() === "feepaid"), "\"FeePaid\" नाम नहीं मिला।"),
    need(String(cell(doc, "F18").formula ?? "").replace(/\s/g, "").toUpperCase() === "=SUM(FEEPAID)", "F18 में =SUM(FeePaid) नहीं है।"))),

  // ===== DATA =====
  T(210, "data", "पूरी table (A3:J15) को Student Name पर Z → A Sort करें।", "A3:J15 → DATA → Sort Z to A (Student Name column में cursor रखकर) या Sort → Z to A।", "A3:J15 → DATA → Sort → Student Name → Z to A → OK", (doc) => {
    const names = studentNames(doc);
    if (names.join("|") !== [...names].sort((a, b) => b.localeCompare(a)).join("|")) return no("Names Z → A के क्रम में नहीं हैं।");
    return rowsIntact(doc) ? ok() : no("सिर्फ़ एक column sort हुआ — पूरी table select करें।");
  }),
  T(211, "data", "पूरी table (A3:J15) को City पर A → Z Sort करें।", "A3:J15 → DATA → Sort → Sort by: City → A to Z → OK।", "A3:J15 → DATA → Sort → City → A to Z → OK", (doc) => {
    const cities = studentRows(doc).filter((row) => row <= LAST).map((row) => text(doc, `D${row}`));
    if (cities.some((city, at) => at > 0 && city.localeCompare(cities[at - 1]) < 0)) return no("City A → Z के क्रम में नहीं है।");
    return rowsIntact(doc) ? ok() : no("पूरी rows साथ में sort नहीं हुईं।");
  }),
  T(212, "data", "पूरी table (A3:J15) को Balance पर Smallest to Largest Sort करें।", "A3:J15 → DATA → Sort → Sort by: Balance → Smallest to Largest → OK।", "A3:J15 → DATA → Sort → Balance → Smallest to Largest → OK", (doc) => {
    const balance = studentRows(doc).filter((row) => row <= LAST).map((row) => Number(value(doc, `F${row}`)) - Number(value(doc, `G${row}`)));
    if (balance.some((b, at) => at > 0 && b < balance[at - 1])) return no("Balance छोटे से बड़े क्रम में नहीं है।");
    return rowsIntact(doc) ? ok() : no("पूरी rows साथ में sort नहीं हुईं।");
  }),
  T(213, "data", "Filter से सिर्फ़ Course = LDC वाले students दिखाएँ।", "A3:J15 → DATA → Filter → Course ▾ → सिर्फ़ LDC ✔ → OK।", "DATA → Filter → Course ▾ → LDC ✔ → OK", (doc) => {
    const hidden = new Set((sheet(doc).filterHidden?.C ?? []).map(String));
    return !sheet(doc).filter ? no("Filter नहीं लगा।") : hidden.has("Steno") && hidden.has("Typing") && !hidden.has("LDC") ? ok() : no("Course में सिर्फ़ LDC ✔ रखें।");
  }),
  T(214, "data", "Filter से सिर्फ़ Jaipur और Kota के students दिखाएँ।", "DATA → Filter → City ▾ → Jaipur ✔, Kota ✔, बाकी ✘ → OK।", "DATA → Filter → City ▾ → Jaipur ✔ + Kota ✔ → OK", (doc) => {
    const hidden = new Set((sheet(doc).filterHidden?.D ?? []).map(String));
    if (!sheet(doc).filter) return no("Filter नहीं लगा।");
    if (hidden.has("Jaipur") || hidden.has("Kota")) return no("Jaipur और Kota दोनों दिखने चाहिए।");
    return ["Ajmer", "Jodhpur", "Udaipur", "Bikaner", "Alwar"].every((city) => hidden.has(city)) ? ok() : no("बाकी शहर ✘ करें।");
  }),
  T(216, "data", "Total Fee (F4:F15) पर Data Validation: Whole number between 0 और 20000।", "F4:F15 → DATA → Data Validation → Allow: Whole number → between → Minimum 0 → Maximum 20000 → OK।", "F4:F15 → Data Validation → Whole number → between 0 and 20000 → OK", (doc) => {
    const v = (sheet(doc).validations ?? []).find((r) => strip(r.range) === "F4:F15");
    if (!v) return no("F4:F15 पर Data Validation नहीं मिला।");
    return v.type === "whole" && (v.operator ?? "between") === "between" && Number(v.value1) === 0 && Number(v.value2) === 20000 ? ok() : no("Whole number, between, 0 और 20000 नहीं है।");
  }),
  T(217, "data", "Paid % (I4:I15) पर Data Validation: Decimal between 0 और 1।", "I4:I15 → Data Validation → Allow: Decimal → between → 0 → 1 → OK।", "I4:I15 → Data Validation → Decimal → between 0 and 1 → OK", (doc) => {
    const v = (sheet(doc).validations ?? []).find((r) => strip(r.range) === "I4:I15");
    if (!v) return no("I4:I15 पर Data Validation नहीं मिला।");
    return v.type === "decimal" && (v.operator ?? "between") === "between" && Number(v.value1) === 0 && Number(v.value2) === 1 ? ok() : no("Decimal, between, 0 और 1 नहीं है।");
  }),
  T(218, "data", "Admission Date (E4:E15) पर Data Validation: Date greater than 01-01-2026।", "E4:E15 → Data Validation → Allow: Date → greater than → Start date: 01-01-2026 → OK।", "E4:E15 → Data Validation → Date → greater than → 01-01-2026 → OK", (doc) => {
    const v = (sheet(doc).validations ?? []).find((r) => strip(r.range) === "E4:E15");
    if (!v) return no("E4:E15 पर Data Validation नहीं मिला।");
    const first = String(v.value1 ?? "").trim();
    const dateOk = Number(first) === day(1, 1) || /^0?1[-/.]0?1[-/.]2026$/.test(first) || first === "2026-01-01";
    return v.type === "date" && v.operator === "greater" && dateOk ? ok() : no("Date, greater than, 01-01-2026 नहीं है।");
  }),
  T(219, "data", "Student Name (B4:B15) पर Data Validation: Text length ≤ 25 और Error Alert का Title \"Name\"।", "B4:B15 → Data Validation → Allow: Text length → less than or equal to → 25 → Error Alert tab → Title: Name → OK।", "B4:B15 → Data Validation → Text length ≤ 25 → Error Alert: Title Name → OK", (doc) => {
    const v = (sheet(doc).validations ?? []).find((r) => strip(r.range) === "B4:B15");
    if (!v) return no("B4:B15 पर Data Validation नहीं मिला।");
    if (v.type !== "textLength" || v.operator !== "lessOrEqual" || Number(v.value1) !== 25) return no("Text length, less than or equal to, 25 नहीं है।");
    return String(v.title ?? "").trim().toLowerCase() === "name" ? ok() : no("Error Alert का Title \"Name\" नहीं है।");
  }),
  T(220, "data", "Column O के पूरे नाम (O4:O15) Text to Columns से Space पर दो columns (O और P) में बाँटें।", "O4:O15 → DATA → Text to Columns → Delimited → Space ✔ → Finish।", "O4:O15 → Text to Columns → Delimited → Space ✔ → Finish", (doc) =>
    text(doc, "O4") === "Rahul" && text(doc, "P4") === "Sharma" && text(doc, "P12") === "Choudhary" ? ok() : no("नाम दो columns में नहीं बँटे (O4 = Rahul, P4 = Sharma होना चाहिए)।"),
    (doc) => { put(doc, "O3", { value: "Full Name", bold: true }); for (const row of ROWS) put(doc, `O${row}`, { value: SAMPLE_STUDENTS[row - FIRST][1] }); }),
  T(221, "data", "City List (L9:L15) में दोहराए नाम Remove Duplicates से हटाएँ।", "L9:L15 → DATA → Remove Duplicates → My data has headers ✔ → OK।", "L9:L15 → DATA → Remove Duplicates → OK", (doc) => {
    const list = refs("L10:L15").map((ref) => text(doc, ref)).filter(Boolean);
    return list.length === 4 && new Set(list).size === 4 && text(doc, "L9") === "City List" ? ok() : no("City List में 4 अलग नाम (Jaipur, Kota, Ajmer, Alwar) बचने चाहिए।");
  }, (doc) => { put(doc, "L9", { value: "City List", bold: true }); ["Jaipur", "Kota", "Jaipur", "Ajmer", "Kota", "Alwar"].forEach((city, i) => put(doc, `L${10 + i}`, { value: city })); }),

  // ===== REVIEW =====
  T(222, "review", "H3 (\"Balance\") पर Comment \"F - G\" डालें।", "H3 → REVIEW → New Comment → F - G → OK। Shortcut: Shift+F2।", "H3 → Shift+F2 (या New Comment) → F - G", (doc) => /F\s*[-−–]\s*G/i.test(String(cell(doc, "H3").comment ?? "")) ? ok() : no("H3 पर \"F - G\" comment नहीं मिला।")),
  T(224, "review", "F3 पर Comment \"Total course fee\" और G3 पर \"Paid till date\" डालें।", "F3 → New Comment → Total course fee; G3 → New Comment → Paid till date।", "F3 → New Comment → G3 → New Comment", (doc) => all(
    need(/total course fee/i.test(String(cell(doc, "F3").comment ?? "")), "F3 पर \"Total course fee\" comment नहीं है।"), need(/paid till date/i.test(String(cell(doc, "G3").comment ?? "")), "G3 पर \"Paid till date\" comment नहीं है।"))),

  // ===== VIEW =====
  T(225, "view", "Freeze Panes → Freeze Top Row लगाएँ।", "VIEW → Freeze Panes → Freeze Top Row।", "VIEW → Freeze Panes → Freeze Top Row", (doc) => strip(sheet(doc).freeze) === "A2" ? ok() : no("Freeze Top Row नहीं लगा।")),
  T(226, "view", "Freeze Panes → Freeze First Column लगाएँ।", "VIEW → Freeze Panes → Freeze First Column।", "VIEW → Freeze Panes → Freeze First Column", (doc) => strip(sheet(doc).freeze) === "B1" ? ok() : no("Freeze First Column नहीं लगा।")),
  T(227, "view", "C4 पर Freeze Panes लगाएँ (rows 1–3 और columns A–B रुके रहें)।", "C4 → VIEW → Freeze Panes → Freeze Panes।", "C4 → VIEW → Freeze Panes", (doc) => strip(sheet(doc).freeze) === "C4" ? ok() : no(`Freeze ${sheet(doc).freeze ? `${sheet(doc).freeze} पर` : "नहीं"} है — C4 में click करके Freeze Panes।`)),
  T(229, "view", "Zoom 75% करें।", "VIEW → Zoom → 75% → OK।", "VIEW → Zoom → 75% → OK", (doc) => Number(sheet(doc).zoom) === 75 ? ok() : no(`Zoom ${sheet(doc).zoom}% है — 75% चाहिए।`)),
  T(230, "view", "सिर्फ़ Headings बंद करें — Gridlines चालू रहें।", "VIEW → Show → Headings ✘ (Gridlines ✔ ही रहें)।", "VIEW → Headings ✘", (doc) => all(
    need(sheet(doc).headings === false, "Headings अभी दिख रहे हैं।"), need(sheet(doc).gridlines !== false, "Gridlines भी बंद हो गईं — सिर्फ़ Headings।"))),

  // ===== Fix the Mistake =====
  T(77, "fix", "Title A1:J1 merged है — उसे Unmerge करें।", "A1 → Merge & Center के ▾ → Unmerge Cells (या Merge & Center दोबारा दबाएँ)।", "A1 → Merge & Center ▾ → Unmerge Cells", (doc) =>
    merges(doc).some((m) => m.startsWith("A1:")) ? no("A1 अभी भी merged है।") : ok(), (doc) => { doc.merges = ["A1:J1"]; put(doc, "A1", { align: "center" }); }),
  T(93, "fix", "Fee (F4:G15) गलती से Currency में है — उसे General करें।", "F4:G15 → Number Format ▾ → General। Shortcut: Ctrl+Shift+~।", "F4:G15 → Ctrl+Shift+~ (या Number Format ▾ → General)", (doc) =>
    all(every(doc, [...STUDENTS("F"), ...STUDENTS("G")], (c) => c.numberFormat === "General", "अभी General नहीं है।")),
    (doc) => { for (const ref of [...STUDENTS("F"), ...STUDENTS("G")]) put(doc, ref, { numberFormat: "Currency", decimals: 2 }); }),
  T(113, "fix", "Balance (H4:H15) पर गलत rule लगा है — Clear Rules from Selected Cells करें (Fee Paid का rule रहे)।", "H4:H15 → Conditional Formatting → Clear Rules → Clear Rules from Selected Cells।", "H4:H15 → Clear Rules → Clear Rules from Selected Cells", (doc) => all(
    need(conditional(doc, "H").length === 0, "H4:H15 पर अभी भी rule है।"), need(conditional(doc, "G").length === 1, "Fee Paid (G) का rule भी हट गया — Entire Sheet नहीं, Selected Cells।")),
    (doc) => set(doc, { conditionalFormats: [{ range: "H4:H15", type: "lessThan", value: 100000, style: "lightRedDarkRed" }, { range: "G4:G15", type: "dataBar", style: "blueBar" }] })),
  T(125, "fix", "Student Name (B4:B15) पर गलती से Cell Style \"Bad\" लगी है — Normal style से हटाएँ।", "B4:B15 → Cell Styles → Normal।", "B4:B15 → Cell Styles → Normal", (doc) =>
    all(every(doc, STUDENTS("B"), (c) => !c.fillColor && !c.fontColor, "पर अभी भी Bad (लाल) style है।")),
    (doc) => { for (const ref of STUDENTS("B")) put(doc, ref, { fillColor: "FFC7CE", fontColor: "9C0006" }); }),
  T(135, "fix", "Column D (City) छिपा हुआ है — उसे Unhide करें।", "Columns C से E select → right-click → Unhide (या Format → Hide & Unhide → Unhide Columns)।", "C:E select → right-click → Unhide", (doc) =>
    (sheet(doc).hiddenCols ?? []).includes(3) ? no("Column D अभी भी छिपा है।") : ok(), (doc) => set(doc, { hiddenCols: [3] })),
  T(157, "fix", "Sheet में पुराने comments हैं — सब Clear Comments से हटाएँ।", "Ctrl+A → HOME → Clear ▾ → Clear Comments।", "Ctrl+A → Clear ▾ → Clear Comments", (doc) => {
    const left = Object.entries(doc.cells ?? {}).find(([, c]) => c.comment);
    return left ? no(`${left[0]} पर अभी भी comment है।`) : ok();
  }, (doc) => { put(doc, "B5", { comment: "Old note" }); put(doc, "B7", { comment: "Call parents" }); put(doc, "H3", { comment: "Check" }); }),
  T(158, "fix", "A19 पर गलत hyperlink है — Clear Hyperlinks से हटाएँ (text रहे)।", "A19 → HOME → Clear ▾ → Clear Hyperlinks।", "A19 → Clear ▾ → Clear Hyperlinks", (doc) => all(
    need(!cell(doc, "A19").link, "A19 पर अभी भी link है।"), need(text(doc, "A19") === "sctyping.com", "A19 का text भी मिट गया।")),
    (doc) => put(doc, "A19", { link: "https://example.com", fontColor: "0563C1", underline: true })),
  T(167, "fix", "Course summary का Column chart बना है — Change Chart Type से उसे Pie करें।", "Chart पर click → ऊपर दाईं ओर Change Chart Type ▾ → Pie।", "Chart → Change Chart Type → Pie", (doc) => {
    const charts = sheet(doc).charts ?? [];
    return charts.length === 1 && charts[0].type === "pie" ? ok() : charts.length > 1 ? no("नया chart बन गया — पुराने chart का type बदलें।") : no("Chart अभी Pie नहीं है।");
  }, (doc) => set(doc, { charts: [{ id: "c1", type: "column", range: "L3:M6", title: "Students", anchor: "O3" }] })),
  T(172, "fix", "B7 पर comment \"Old note\" है — उसे Edit करके \"Fee due\" करें।", "B7 → REVIEW → Edit Comment → Fee due → OK।", "B7 → Edit Comment → Fee due", (doc) =>
    /^fee due$/i.test(String(cell(doc, "B7").comment ?? "").trim()) ? ok() : no("B7 का comment \"Fee due\" नहीं है।"), (doc) => put(doc, "B7", { comment: "Old note" })),
  T(173, "fix", "B7 का comment Delete करें।", "B7 → REVIEW → Delete (Comment)।", "B7 → REVIEW → Delete Comment", (doc) =>
    cell(doc, "B7").comment ? no("B7 पर अभी भी comment है।") : ok(), (doc) => put(doc, "B7", { comment: "Old note" })),
  T(174, "fix", "Sheet गलती से Landscape में है — Portrait करें।", "PAGE LAYOUT → Orientation → Portrait।", "PAGE LAYOUT → Orientation → Portrait", (doc) =>
    sheet(doc).orientation === "portrait" ? ok() : no("Orientation अभी भी Landscape है।"), (doc) => set(doc, { orientation: "landscape" })),
  T(178, "fix", "Margins Narrow लगे हैं — वापस Normal करें।", "PAGE LAYOUT → Margins → Normal।", "PAGE LAYOUT → Margins → Normal", (doc) =>
    sheet(doc).margins === "Normal" ? ok() : no("Margins Normal नहीं हैं।"), (doc) => set(doc, { margins: "Narrow" })),
  T(180, "fix", "Row 8 के ऊपर गलत page break है — उसे हटाएँ।", "A8 पर click → PAGE LAYOUT → Breaks → Remove Page Break।", "A8 → Breaks → Remove Page Break", (doc) => all(
    need(!(sheet(doc).rowBreaks ?? []).includes(8), "Row 8 का page break अभी भी है।"), need((sheet(doc).rowBreaks ?? []).includes(12), "Row 12 वाला सही page break भी हट गया — सिर्फ़ row 8 वाला।")),
    (doc) => set(doc, { rowBreaks: [8, 12] })),
  T(181, "fix", "Sheet में कई page breaks हैं — सब एक साथ हटाएँ।", "PAGE LAYOUT → Breaks → Reset All Page Breaks।", "PAGE LAYOUT → Breaks → Reset All Page Breaks", (doc) =>
    (sheet(doc).rowBreaks ?? []).length === 0 ? ok() : no("Page breaks अभी बाकी हैं।"), (doc) => set(doc, { rowBreaks: [6, 9, 13] })),
  T(182, "fix", "Print Area गलत (A1:D10) है — उसे हटाएँ।", "PAGE LAYOUT → Print Area → Clear Print Area।", "PAGE LAYOUT → Print Area → Clear Print Area", (doc) =>
    sheet(doc).printArea ? no("Print Area अभी भी लगा है।") : ok(), (doc) => set(doc, { printArea: "$A$1:$D$10" })),
  T(208, "fix", "\"OldFee\" नाम गलत बना है — Name Manager से Delete करें।", "FORMULAS → Name Manager → OldFee → Delete → Close।", "FORMULAS → Name Manager → OldFee → Delete", (doc) =>
    Object.keys(sheet(doc).definedNames ?? {}).some((name) => name.toLowerCase() === "oldfee") ? no("OldFee नाम अभी भी है।") : ok(), (doc) => set(doc, { definedNames: { OldFee: "$F$4:$F$15" } })),
  T(215, "fix", "Filter से कुछ students छिपे हैं — Clear करके सब दिखाएँ।", "DATA → Sort & Filter → Clear (या Course ▾ → Select All ✔)।", "DATA → Clear", (doc) =>
    Object.values(sheet(doc).filterHidden ?? {}).some((list) => list.length) ? no("कुछ rows अभी भी छिपी हैं।") : ok(), (doc) => set(doc, { filter: "A3:J15", filterHidden: { C: ["LDC", "Typing"] } })),
  T(223, "fix", "Sheet protected है — Unprotect करके A1 को Bold करें।", "REVIEW → Unprotect Sheet → A1 → Ctrl+B।", "REVIEW → Unprotect Sheet → A1 → Ctrl+B", (doc) => all(
    need(!sheet(doc).protected, "Sheet अभी भी protected है।"), need(cell(doc, "A1").bold, "A1 Bold नहीं है।")), (doc) => set(doc, { protected: true })),
  T(228, "fix", "Panes freeze हैं — Unfreeze Panes करें।", "VIEW → Freeze Panes → Unfreeze Panes।", "VIEW → Freeze Panes → Unfreeze Panes", (doc) =>
    sheet(doc).freeze ? no("Panes अभी भी freeze हैं।") : ok(), (doc) => set(doc, { freeze: "B4" })),

  // ===== Exam Combo (E231-E250) =====
  T(231, "combo", "Title: A1:J1 Merge & Center, Font Cambria 18 Bold, Fill Light Green, Row 1 की height 30।", "A1:J1 → Merge & Center → Font Cambria → 18 → Ctrl+B → Fill Light Green → Row 1 → Format → Row Height 30।", "Merge & Center → Cambria 18 Bold → Fill Light Green → Row Height 30", (doc) => all(
    need(merges(doc).includes("A1:J1"), "A1:J1 merge नहीं है।"), need(cell(doc, "A1").fontFamily === "Cambria" && Number(cell(doc, "A1").fontSize) === 18, "Font Cambria 18 नहीं है।"),
    need(cell(doc, "A1").bold, "A1 Bold नहीं है।"), need(isLightGreen(cell(doc, "A1").fillColor), "Fill Light Green नहीं है।"), need(near(sheet(doc).rowHeights?.["1"], 30), "Row 1 की height 30 नहीं है।"))),
  T(232, "combo", "A3:J16 पर All Borders; A3:J3 Center + Wrap Text; F4:H16 Accounting ₹ 0 decimal।", "A3:J16 → All Borders → A3:J3 → Center → Wrap Text → F4:H16 → Ctrl+1 → Accounting → 0 → ₹।", "All Borders → Center + Wrap → Accounting ₹ 0", (doc) => all(
    every(doc, ["A3", "E9", "J16"], (c) => { const s = sides(c.border); return Boolean(s.t && s.b && s.l && s.r); }, "पर All Borders नहीं है।"),
    every(doc, HEAD, (c) => c.align === "center" && Boolean(c.wrap), "पर Center + Wrap Text नहीं है।"),
    every(doc, [...WITH_TOTAL("F"), ...WITH_TOTAL("G"), ...WITH_TOTAL("H")], (c) => c.numberFormat === "Accounting" && (c.currency ?? "₹") === "₹" && Number(c.decimals ?? 2) === 0, "Accounting ₹ 0 decimal नहीं है।"))),
  T(233, "combo", "Landscape, Paper A4, Margins Narrow, Print Titles $3:$3, Footer के बीच Page Number।", "PAGE LAYOUT → Landscape → A4 → Narrow → Print Titles $3:$3 → INSERT → Header & Footer → Go to Footer → center → Page Number।", "Landscape → A4 → Narrow → $3:$3 → Footer: Page Number", (doc) => all(
    need(sheet(doc).orientation === "landscape", "Landscape नहीं है।"), need(sheet(doc).paperSize === "A4", "Paper A4 नहीं है।"), need(sheet(doc).margins === "Narrow", "Margins Narrow नहीं हैं।"),
    need(strip(sheet(doc).printTitleRows) === "3:3", "Print Titles $3:$3 नहीं है।"), need(String(sheet(doc).footer?.center ?? "").includes("&[Page]"), "Footer के center में Page Number नहीं है।"))),
  T(234, "combo", "Balance > 5000 Light Red Fill with Dark Red Text; Paid % पर Blue Data Bar; Course पर Data Validation List LDC,Steno,Typing।", "H4:H15 → Greater Than → 5000; I4:I15 → Data Bars → Blue; C4:C15 → Data Validation → List → LDC,Steno,Typing।", "Greater Than 5000 → Blue Data Bar → List", (doc) => {
    const v = (sheet(doc).validations ?? []).find((r) => strip(r.range) === "C4:C15" && r.type === "list");
    const items = String(v?.list ?? "").split(",").map((item) => item.trim().toLowerCase());
    return all(rule(doc, "H", "greaterThan", "lightRedDarkRed", "Greater Than", [5000]), rule(doc, "I", "dataBar", "blueBar", "Blue Data Bar"),
      need(Boolean(v) && ["ldc", "steno", "typing"].every((item) => items.includes(item)), "C4:C15 पर List LDC,Steno,Typing नहीं है।"));
  }),
  T(235, "combo", "Sheet का नाम \"Fee 2026\", Tab Color Dark Blue, B4 पर Freeze Panes, Zoom 90%।", "Sheet tab → Rename → Fee 2026 → Tab Color → Dark Blue → B4 → Freeze Panes → Zoom 90%।", "Rename → Tab Color → Freeze B4 → Zoom 90", (doc) => all(
    need(String(sheet(doc).name ?? "").trim() === "Fee 2026", "Sheet का नाम Fee 2026 नहीं है।"), need(isHex(sheet(doc).tabColor, "002060"), "Tab Color Dark Blue नहीं है।"),
    need(strip(sheet(doc).freeze) === "B4", "B4 पर Freeze नहीं है।"), need(Number(sheet(doc).zoom) === 90, "Zoom 90% नहीं है।"))),
  T(236, "combo", "Headings (A3:J3) Fill Dark Blue, Font Color White; Total row (A16:J16) पर Top and Double Bottom Border।", "A3:J3 → Fill Dark Blue → Font Color White → A16:J16 → Borders ▾ → Top and Double Bottom Border।", "Fill Dark Blue → White → Top and Double Bottom", (doc) => all(
    every(doc, HEAD, (c) => isHex(c.fillColor, "002060") && isHex(c.fontColor, "FFFFFF"), "पर Dark Blue fill / White font नहीं है।"),
    every(doc, range("AJ", TOTAL, TOTAL), (c) => Boolean(sides(c.border).t) && sides(c.border).b === "double", "पर Top and Double Bottom Border नहीं है।"))),
  T(237, "combo", "E4:E15 Long Date, I4:I15 Percentage 1 decimal, Column E पर AutoFit Column Width।", "E4:E15 → Long Date → I4:I15 → % → Increase Decimal → Column E → Format → AutoFit Column Width।", "Long Date → % 1 decimal → AutoFit E", (doc) => all(
    every(doc, STUDENTS("E"), (c) => c.numberFormat === "LongDate", "Long Date नहीं है।"), every(doc, STUDENTS("I"), (c) => c.numberFormat === "Percentage" && Number(c.decimals ?? 2) === 1, "Percentage 1 decimal नहीं है।"),
    need((sheet(doc).autoFitCols ?? []).includes("E"), "Column E पर AutoFit नहीं लगा।"))),
  T(238, "combo", "Table को Course पर A → Z Sort करें, फिर Filter से सिर्फ़ Pass वाले दिखाएँ।", "A3:J15 → DATA → Sort → Course → A to Z → Filter → Result ▾ → सिर्फ़ Pass ✔।", "Sort Course A-Z → Filter Result = Pass", (doc) => {
    const courses = studentRows(doc).filter((row) => row <= LAST).map((row) => text(doc, `C${row}`));
    const hidden = new Set((sheet(doc).filterHidden?.J ?? []).map(String));
    return all(need(!courses.some((c, at) => at > 0 && c.localeCompare(courses[at - 1]) < 0) && rowsIntact(doc), "Course A → Z sort नहीं है (पूरी table)।"),
      need(Boolean(sheet(doc).filter) && hidden.has("Fail") && !hidden.has("Pass"), "Filter में सिर्फ़ Pass ✔ नहीं है।"));
  }),
  T(239, "combo", "Note (A18:J18) को Merge & Center करें, Font Size 9, Italic रहे, Fill No Fill।", "A18:J18 → Merge & Center → Size 9 → Fill ▾ → No Fill।", "A18:J18 → Merge & Center → 9 → No Fill", (doc) => all(
    need(merges(doc).includes("A18:J18"), "A18:J18 merge नहीं है।"), need(Number(cell(doc, "A18").fontSize) === 9, "Size 9 नहीं है।"), need(cell(doc, "A18").italic, "Italic हट गया।"), need(!cell(doc, "A18").fillColor, "Fill अभी भी है।"))),
  T(240, "combo", "Student Name (B4:B15) Indent 1, Font Arial 12; Course और City (C4:D15) Center।", "B4:B15 → Increase Indent → Arial → 12 → C4:D15 → Center।", "Indent 1 → Arial 12 → Center", (doc) => all(
    every(doc, STUDENTS("B"), (c) => Number(c.indent) === 1 && c.fontFamily === "Arial" && Number(c.fontSize) === 12, "पर Indent 1 / Arial 12 नहीं है।"),
    every(doc, [...STUDENTS("C"), ...STUDENTS("D")], (c) => c.align === "center", "Center नहीं है।"))),
  T(241, "combo", "Remove Duplicates, L3:M6 का Column chart (Title \"Courses\"), Print Area A1:J16।", "A3:J15 → Remove Duplicates → L3:M6 → Column → Chart Title Courses → A1:J16 → Set Print Area।", "Remove Duplicates → Column chart → Print Area", (doc) => {
    const chart = (sheet(doc).charts ?? []).find((c) => c.type === "column" && strip(c.range) === "L3:M6");
    return all(need(studentNames(doc).filter((n) => n === "Amit Gupta").length === 1, "Amit Gupta अभी भी दो बार है।"), need(Boolean(chart) && chart!.title.trim().toLowerCase() === "courses", "L3:M6 का Column chart (Title Courses) नहीं मिला।"),
      need(["A1:J16", "A1:J15"].includes(strip(sheet(doc).printArea)), "Print Area A1:J16 नहीं है।"));
  }),
  T(242, "combo", "Fee Paid में Top 3 Green Fill with Dark Green Text और Bottom 3 Light Red Fill with Dark Red Text; Total row Bold।", "G4:G15 → Top 10 Items → 3 → Green...; Bottom 10 Items → 3 → Light Red...; A16:J16 → Ctrl+B।", "Top 3 → Bottom 3 → Bold", (doc) => all(
    rule(doc, "G", "top", "greenDarkGreen", "Top 10 Items", [3]), rule(doc, "G", "bottom", "lightRedDarkRed", "Bottom 10 Items", [3]), every(doc, range("AJ", TOTAL, TOTAL), (c) => c.bold, "Bold नहीं है।"))),
  T(243, "combo", "Column B width 22, Column E width 15, Row 3 height 25, Headings Middle Align।", "B → Column Width 22 → E → 15 → Row 3 → Row Height 25 → A3:J3 → Middle Align।", "Width 22, 15 → Height 25 → Middle", (doc) => all(
    need(near(sheet(doc).colWidths?.B, 22), "Column B की width 22 नहीं है।"), need(near(sheet(doc).colWidths?.E, 15), "Column E की width 15 नहीं है।"),
    need(near(sheet(doc).rowHeights?.["3"], 25), "Row 3 की height 25 नहीं है।"), every(doc, HEAD, (c) => c.vAlign === "middle", "Middle Align नहीं है।"))),
  T(244, "combo", "Header: left \"Samradhi Classes\", right Date; Footer center \"Page 1 of ?\"; Center horizontally।", "Page Setup → Header/Footer → Custom Header → Left/Right → Footer: Page 1 of ? → Margins → Horizontally ✔।", "Custom Header → Footer → Horizontally ✔", (doc) => all(
    need(/samradhi classes/i.test(String(sheet(doc).header?.left ?? "")), "Header left में Samradhi Classes नहीं है।"), need(String(sheet(doc).header?.right ?? "").includes("&[Date]"), "Header right में Date नहीं है।"),
    need(String(sheet(doc).footer?.center ?? "").replace(/\s/g, "") === "Page&[Page]of&[Pages]", "Footer \"Page 1 of ?\" नहीं है।"), need(Boolean(sheet(doc).centerHorizontally), "Horizontally ✔ नहीं है।"))),
  T(245, "combo", "Column I (Paid %) hide करें, Gridlines बंद करें, A1 Font Color Dark Red, Size 14।", "I → Ctrl+0 (या Hide) → VIEW → Gridlines ✘ → A1 → Dark Red → 14।", "Hide I → Gridlines ✘ → Dark Red 14", (doc) => all(
    need((sheet(doc).hiddenCols ?? []).includes(8), "Column I hide नहीं हुआ।"), need(sheet(doc).gridlines === false, "Gridlines बंद नहीं हुईं।"),
    need(isHex(cell(doc, "A1").fontColor, "C00000") && Number(cell(doc, "A1").fontSize) === 14, "A1 Dark Red 14 नहीं है।"))),
  T(246, "combo", "Tab Color Red करें, Fee Paid (G4:G15) unlock करें, फिर Sheet Protect करें (protect के बाद sheet नहीं बदलती)।", "Format → Tab Color → Red → G4:G15 → Format → Lock Cell (हटाएँ) → Format → Protect Sheet → OK।", "Tab Red → Unlock G → Protect", (doc) => all(
    every(doc, STUDENTS("G"), (c) => c.locked === false, "unlock नहीं है।"), need(Boolean(sheet(doc).protected), "Sheet protect नहीं है।"), need(isHex(sheet(doc).tabColor, "FF0000"), "Tab Color Red नहीं है।"))),
  T(247, "combo", "Balance (H4:H16) Comma Style 0 decimal; Totals (F16:H16) Bold और Fill Yellow।", "H4:H16 → Comma Style → Decrease Decimal ×2 → F16:H16 → Ctrl+B → Fill Yellow।", "Comma 0 → Bold → Yellow", (doc) => all(
    every(doc, WITH_TOTAL("H"), (c) => c.numberFormat === "Number" && Number(c.decimals ?? 2) === 0, "Comma Style 0 decimal नहीं है।"),
    every(doc, ["F16", "G16", "H16"], (c) => c.bold && isHex(c.fillColor, "FFFF00"), "Bold + Yellow नहीं है।"))),
  T(248, "combo", "Result में \"Fail\" पर Light Red Fill with Dark Red Text; B7 और B11 पर comment \"Fee pending\"; A1 Bold।", "J4:J15 → Text that Contains → Fail → Light Red...; B7, B11 → New Comment → Fee pending; A1 → Ctrl+B।", "Text Contains Fail → Comments → Bold", (doc) => all(
    rule(doc, "J", "textContains", "lightRedDarkRed", "Text that Contains", ["fail"]),
    every(doc, ["B7", "B11"], (c) => /fee pending/i.test(String(c.comment ?? "")), "पर \"Fee pending\" comment नहीं है।"), need(cell(doc, "A1").bold, "A1 Bold नहीं है।"))),
  T(249, "combo", "Table (A3:J15) पर Table Style Medium 7, Freeze Top Row, Width 1 page।", "A3:J15 → Format as Table → Medium 7 → VIEW → Freeze Top Row → PAGE LAYOUT → Width 1 page।", "Medium 7 → Freeze Top Row → Width 1 page", (doc) => all(
    need(isHex(cell(doc, "A3").fillColor, "70AD47"), "Table Style Medium 7 नहीं लगा।"), need(strip(sheet(doc).freeze) === "A2", "Freeze Top Row नहीं है।"), need(Number(sheet(doc).fitWidth) === 1, "Width 1 page नहीं है।"))),
  T(250, "combo", "A1 पर Cell Style Title; A19 पर Hyperlink https://sctyping.com और Italic।", "A1 → Cell Styles → Title → A19 → INSERT → Hyperlink → https://sctyping.com → Ctrl+I।", "Title → Hyperlink → Italic", (doc) => all(
    need(Number(cell(doc, "A1").fontSize) === 18 && cell(doc, "A1").fontFamily === "Calibri Light", "A1 पर Title style नहीं है।"),
    need(/^https?:\/\/(www\.)?sctyping\.com\/?$/i.test(String(cell(doc, "A19").link ?? "")), "A19 पर https://sctyping.com link नहीं है।"), need(cell(doc, "A19").italic, "A19 Italic नहीं है।"))),
].sort((a, b) => a.number - b.number);


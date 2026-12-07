// Word Practice (Efficiency section): the 50 practice tasks of the Samradhi Classes "MS Word 2013 Efficiency Booklet"
// (pages 12-15), done on the booklet's Sample Document in the Word 2013 editor and checked here on the document the
// editor saves (schema v2). Every task starts from a fresh copy of the sample (some with a small setup first).
// Checks look only at what the task asks; the rest of the document is not marked.
import { SAMPLE_PARAGRAPHS, SAMPLE_TABLE, WORD_PRACTICE_SAMPLE } from "./word-practice-sample.ts";
import type { WorkingMatterSnapshot } from "./word-docx.ts";

type Json = Record<string, unknown>;
type Run = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; underlineStyle?: string | null; strike?: boolean; superscript?: boolean; fontFamily?: string | null; fontSize?: number | null; color?: string | null; highlight?: string | null; href?: string | null; bookmark?: string | null; field?: string | null; allCaps?: boolean };
type Block = { id: string; type: string; alignment: string; runs: Run[]; attrs?: Json };
export type WordDoc = { blocks: Block[]; pageLayout?: Json };
export type CheckResult = { ok: boolean; hint?: string };

export type WordPracticeTab = { id: string; title: string; hindi: string };
export const WORD_PRACTICE_TABS: WordPracticeTab[] = [
  { id: "home", title: "HOME", hindi: "Font, Paragraph, Replace" },
  { id: "insert", title: "INSERT", hindi: "Page Break, Header, Drop Cap, Link, Table" },
  { id: "design", title: "DESIGN", hindi: "Watermark, Page Color, Page Border" },
  { id: "layout", title: "PAGE LAYOUT", hindi: "Margins, Orientation, Size, Columns, Breaks" },
  { id: "table", title: "TABLE TOOLS", hindi: "Style, Rows, Merge, Formula, Sort" },
  { id: "view", title: "VIEW", hindi: "Views, Ruler, Navigation Pane, Zoom" },
];

export type WordPracticeTask = {
  id: string; number: number; tab: string; prompt: string; hint: string; steps: string;
  setup?: (matter: WorkingMatterSnapshot) => void;
  check: (doc: WordDoc) => CheckResult;
};

// ---------- reading the saved document ----------
const textOf = (block: Block) => block.runs.map((run) => run.text).join("");
const paragraphs = (doc: WordDoc) => doc.blocks.filter((block) => block.type === "paragraph" || block.type === "list-item");
const find = (doc: WordDoc, text: string, caseless = false) => paragraphs(doc).find((block) => caseless ? textOf(block).toLowerCase().includes(text.toLowerCase()) : textOf(block).includes(text));
/** The runs that carry the given text (a phrase may be split over several runs). */
function runsFor(block: Block | undefined, text: string, from = 0): Run[] {
  if (!block) return [];
  const full = textOf(block), found = full.indexOf(text);
  if (found < 0) return [];
  const start = found + from, end = found + text.length, out: Run[] = [];
  let at = 0;
  for (const run of block.runs) { const next = at + run.text.length; if (next > start && at < end && run.text.trim()) out.push(run); at = next; }
  return out;
}
const every = (runs: Run[], test: (run: Run) => boolean) => runs.length > 0 && runs.every(test);
const tables = (doc: WordDoc) => doc.blocks.filter((block) => block.type === "table");
const marksTable = (doc: WordDoc) => tables(doc).find((block) => JSON.stringify((block.attrs as Json | undefined)?.rows ?? []).includes("Rahul Sharma"));
const rowsOf = (block: Block | undefined) => (((block?.attrs as Json | undefined)?.rows ?? []) as string[][]);
const cellFormats = (block: Block | undefined) => (((block?.attrs as Json | undefined)?.cellFormats ?? []) as Json[][]);
const layout = (doc: WordDoc) => (doc.pageLayout ?? {}) as Json;
const ok = (): CheckResult => ({ ok: true });
const no = (hint: string): CheckResult => ({ ok: false, hint });

// Colours: the editor saves hex like "FF0000"; the palette gives near shades, so colours are compared by kind.
const rgb = (hex: unknown) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? "")); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const isRed = (hex: unknown) => { const c = rgb(hex); return Boolean(c && c[0] >= 150 && c[1] <= 90 && c[2] <= 90); };
const isYellow = (hex: unknown) => { const c = rgb(hex); return Boolean(c && c[0] >= 200 && c[1] >= 190 && c[2] <= 120); };
const isLightGreen = (hex: unknown) => { const c = rgb(hex); return Boolean(c && c[1] >= 170 && c[0] >= 90 && c[0] <= 210 && c[2] <= 140); };
const isDarkBlue = (hex: unknown) => { const c = rgb(hex); return Boolean(c && c[2] >= 80 && c[0] <= 70 && c[1] <= 110 && c[2] > c[0]); };
const isWhite = (hex: unknown) => { const c = rgb(hex); return Boolean(c && c.every((v) => v >= 235)); };
const cssHex = (value: unknown) => { const text = String(value ?? ""); const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(text); if (m) return [m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, "0")).join(""); const h = /#?([0-9a-f]{6})/i.exec(text); return h ? h[1] : null; };

/** A length such as "0.5in", "12.7mm", "1.27cm", "36pt" or "48px" in inches. */
export function inches(value: unknown): number | null {
  const m = /^(-?\d+(?:\.\d+)?)\s*(in|mm|cm|pt|px)?$/.exec(String(value ?? "").trim());
  if (!m) return null;
  const n = Number(m[1]);
  return ({ in: n, mm: n / 25.4, cm: n / 2.54, pt: n / 72, px: n / 96 } as Record<string, number>)[m[2] ?? "px"];
}
const near = (a: number | null, b: number, tolerance = 0.03) => a !== null && Math.abs(a - b) <= tolerance;
/** Page margins [top, right, bottom, left] in inches, from the CSS padding shorthand the editor saves. */
function margins(doc: WordDoc): number[] | null {
  const parts = String(layout(doc).padding ?? "").trim().split(/\s+/).filter(Boolean).map(inches);
  if (!parts.length || parts.some((part) => part === null)) return null;
  const [t, r = t, b = t, l = r] = parts as number[];
  return [t, r, b, l];
}
const view = (doc: WordDoc) => (layout(doc).view ?? {}) as Json;
const pointSize = (value: unknown) => { const n = inches(value); return n === null ? null : n * 72; };

// ---------- setups (tasks that need something done first) ----------
type MatterRun = { text: string; bold: boolean; fontSize: number | null; color: string | null };
const matterRuns = (matter: WorkingMatterSnapshot, index: number) => ((matter.paragraphs[index] as unknown as { runs: MatterRun[] }).runs);

// ---------- the 50 tasks (booklet pages 12-15) ----------
const T = (number: number, tab: string, prompt: string, hint: string, steps: string, check: WordPracticeTask["check"], setup?: WordPracticeTask["setup"]): WordPracticeTask =>
  ({ id: `W${String(number).padStart(2, "0")}`, number, tab, prompt, hint, steps, check, setup });

export const WORD_PRACTICE_TASKS: WordPracticeTask[] = [
  // HOME
  T(1, "home", "\"NOTICE\" को Bold, font size 20 और Center करें।", "NOTICE को select करके Bold (Ctrl+B), Font Size box में 20 और Center (Ctrl+E) — तीनों चाहिए।", "NOTICE select → Ctrl+B → Font Size box में 20 → Ctrl+E", (doc) => {
    const block = find(doc, "NOTICE"); const runs = runsFor(block, "NOTICE");
    if (!every(runs, (r) => Boolean(r.bold))) return no("NOTICE अभी Bold नहीं है।");
    if (!every(runs, (r) => r.fontSize === 20)) return no("NOTICE का font size 20 नहीं है।");
    return block?.alignment === "center" ? ok() : no("NOTICE अभी Center नहीं है (Ctrl+E)।");
  }),
  T(2, "home", "\"Annual Sports Day 2026\" को UPPERCASE करें (Change Case)।", "HOME → Font → Aa (Change Case) → UPPERCASE, या Shift+F3।", "Line select → HOME → Font → Aa → UPPERCASE (या Shift+F3 दो बार)", (doc) => {
    const block = find(doc, "annual sports day 2026", true);
    if (!block) return no("\"Annual Sports Day 2026\" वाली line नहीं मिली।");
    return textOf(block).includes("ANNUAL SPORTS DAY 2026") || every(block.runs.filter((r) => r.text.trim()), (r) => Boolean(r.allCaps)) ? ok() : no("Line अभी पूरी UPPERCASE नहीं है।");
  }),
  T(3, "home", "पहले paragraph (All students…) को Justify करें, line spacing 1.5।", "Justify = Ctrl+J; Line spacing 1.5 = Ctrl+5 या Line and Paragraph Spacing → 1.5।", "Paragraph में triple-click → Ctrl+J → Ctrl+5", (doc) => {
    const block = find(doc, "All students are informed");
    if (block?.alignment !== "justify") return no("Paragraph अभी Justify नहीं है।");
    return Number(block.attrs?.lineHeight) === 1.5 ? ok() : no("Line spacing 1.5 नहीं है — ध्यान दें: Spacing After नहीं, Line Spacing।");
  }),
  T(4, "home", "\"15 January 2026\" पर Double underline लगाएँ।", "Underline ▾ → Double, या Ctrl+Shift+D।", "\"15 January 2026\" select → Ctrl+Shift+D", (doc) => {
    const runs = runsFor(find(doc, "15 January 2026"), "15 January 2026");
    return every(runs, (r) => Boolean(r.underline) && r.underlineStyle === "double") ? ok() : no("\"15 January 2026\" पर Double underline नहीं मिली।");
  }),
  T(5, "home", "\"Parents are also invited.\" पर Strikethrough लगाएँ।", "HOME → Font → abc (Strikethrough)।", "Sentence select → HOME → Font → Strikethrough", (doc) => every(runsFor(find(doc, "Parents are also invited"), "Parents are also invited"), (r) => Boolean(r.strike)) ? ok() : no("Sentence पर Strikethrough नहीं है।")),
  T(6, "home", "\"Events:\" वाली line के पाँचों events (race, long jump, kho-kho, kabaddi, chess) को अलग-अलग line में लिखकर Bullets लगाएँ।", "हर event के बाद Enter, फिर पाँचों lines select करके HOME → Paragraph → Bullets।", "हर event अलग line में → पाँचों select → Bullets ▾ → ●", (doc) => {
    const items = doc.blocks.filter((b) => b.type === "list-item" && String(b.attrs?.listStyle ?? "bullet").startsWith("bullet"));
    const names = ["race", "long jump", "kho-kho", "kabaddi", "chess"];
    const missing = names.filter((name) => !items.some((item) => textOf(item).toLowerCase().includes(name)));
    return missing.length ? no(`ये events bullet में नहीं मिले: ${missing.join(", ")}।`) : ok();
  }),
  T(7, "home", "NOTICE को छोड़कर पूरे document का font Times New Roman, size 12 करें।", "NOTICE के बाद से अंत तक select (Ctrl+Shift+End), फिर Font और Size।", "NOTICE के बाद click → Ctrl+Shift+End → Font: Times New Roman → Size 12", (doc) => {
    const rest = paragraphs(doc).filter((b) => textOf(b).trim() && !textOf(b).includes("NOTICE")).flatMap((b) => b.runs.filter((r) => r.text.trim()));
    if (!every(rest, (r) => r.fontFamily === "Times New Roman")) return no("कुछ text का font अभी Times New Roman नहीं है।");
    return every(rest, (r) => r.fontSize === 12) ? ok() : no("कुछ text का size 12 नहीं है।");
  }),
  T(8, "home", "\"Principal\" को Right align और Italic करें।", "Right = Ctrl+R, Italic = Ctrl+I।", "Principal में click → Ctrl+R → select → Ctrl+I", (doc) => {
    const block = paragraphs(doc).find((b) => textOf(b).trim() === "Principal");
    if (block?.alignment !== "right") return no("Principal Right align नहीं है।");
    return every(runsFor(block, "Principal"), (r) => Boolean(r.italic)) ? ok() : no("Principal Italic नहीं है।");
  }),
  T(9, "home", "\"NOTICE\" (Bold, 20, Red) की formatting Format Painter से \"Principal\" पर लगाएँ।", "NOTICE में click → HOME → Clipboard → Format Painter (ब्रश) → Principal पर drag।", "NOTICE में click → Format Painter → \"Principal\" select करें", (doc) => {
    const runs = runsFor(paragraphs(doc).find((b) => textOf(b).trim() === "Principal"), "Principal");
    return every(runs, (r) => Boolean(r.bold) && r.fontSize === 20 && isRed(r.color)) ? ok() : no("Principal पर NOTICE वाली formatting (Bold, 20, Red) नहीं आई।");
  }, (matter) => { for (const run of matterRuns(matter, 0)) { run.bold = true; run.fontSize = 20; run.color = "FF0000"; } }),
  T(10, "home", "दूसरे paragraph (The programme…) पर Bottom border और Yellow shading लगाएँ।", "Paragraph में click → Borders ▾ → Bottom Border; Shading ▾ → Yellow।", "Paragraph में click → Borders ▾ → Bottom Border → Shading ▾ → Yellow", (doc) => {
    const block = find(doc, "The programme will start"); const attrs = block?.attrs ?? {};
    if (!/bottom|solid|single/i.test(JSON.stringify(attrs.border ?? ""))) return no("Paragraph पर Bottom border नहीं है।");
    return isYellow(cssHex(attrs.backgroundColor)) ? ok() : no("Paragraph पर Yellow shading नहीं है।");
  }),
  T(11, "home", "\"9 am\" में \"am\" को Superscript करें।", "\"am\" select → Ctrl+Shift+= (Superscript)।", "\"am\" select → Ctrl+Shift+=", (doc) => {
    const block = find(doc, "9 am") ?? find(doc, "9am");
    const am = block ? runsFor(block, textOf(block).includes("9 am") ? "9 am" : "9am", textOf(block).includes("9 am") ? 2 : 1) : [];
    if (!every(am, (r) => Boolean(r.superscript))) return no("\"am\" Superscript नहीं है।");
    return block && !runsFor(block, "9").some((r) => r.superscript && /9/.test(r.text)) ? ok() : no("सिर्फ़ \"am\" Superscript होना चाहिए, 9 नहीं।");
  }),
  T(12, "home", "पूरे document में \"students\" (small s) को \"pupils\" से बदलें — Replace All, Match case के साथ।", "Ctrl+H → Find what: students → Replace with: pupils → More >> → Match case ✔ → Replace All।", "Ctrl+H → students → pupils → More >> → ✔ Match case → Replace All", (doc) => {
    const all = paragraphs(doc).map(textOf).join("\n");
    if (/\bstudents\b/.test(all)) return no("\"students\" अभी भी document में है।");
    if (!/\bpupils\b/.test(all)) return no("\"pupils\" नहीं मिला।");
    return /\bStudents\b/.test(all) ? ok() : no("\"Students\" (capital S) भी बदल गया — Match case ✔ करना था।");
  }),
  T(13, "home", "पहले paragraph (All students…) में Spacing After 12 pt करें।", "Paragraph ↘ → Indents and Spacing → Spacing After: 12 pt।", "Paragraph में click → Paragraph ↘ → After: 12 pt → OK", (doc) => near(pointSize(find(doc, "All students are informed")?.attrs?.marginBottom), 12, 0.6) ? ok() : no("Spacing After 12 pt नहीं है।")),
  T(14, "home", "\"Annual Sports Day 2026\" पर Yellow highlight और font color Red लगाएँ।", "Text Highlight Color ▾ → Yellow; Font Color ▾ → Red।", "Line select → Highlight ▾ → Yellow → Font Color ▾ → Red", (doc) => {
    const runs = runsFor(find(doc, "Annual Sports Day 2026"), "Annual Sports Day 2026");
    if (!every(runs, (r) => isYellow(r.highlight))) return no("Yellow highlight नहीं है।");
    return every(runs, (r) => isRed(r.color)) ? ok() : no("Font color Red नहीं है।");
  }),
  // INSERT
  T(15, "insert", "\"Principal\" से पहले Page Break लगाएँ।", "Principal से ठीक पहले click → Ctrl+Enter (या INSERT → Page Break)।", "Principal से पहले click → Ctrl+Enter", (doc) => {
    const at = doc.blocks.findIndex((b) => textOf(b).trim() === "Principal");
    const before = doc.blocks.slice(0, Math.max(0, at)).findLastIndex((b) => b.type === "page-break");
    return at > 0 && before >= 0 && doc.blocks.slice(before + 1, at).every((b) => !textOf(b).trim()) ? ok() : no("Principal से ठीक पहले Page Break नहीं मिला।");
  }),
  T(16, "insert", "Header में \"Samradhi Public School\" लिखें और Footer में page number — Bottom of Page, Plain Number 2 (बीच में)।", "INSERT → Header → Blank; फिर INSERT → Page Number → Bottom of Page → Plain Number 2।", "INSERT → Header → Blank → type → Page Number → Bottom of Page → Plain Number 2 → Close", (doc) => {
    if (!doc.blocks.some((b) => b.type === "header" && textOf(b).includes("Samradhi Public School"))) return no("Header में \"Samradhi Public School\" नहीं मिला।");
    return doc.blocks.some((b) => b.runs.some((r) => /^page-number(\|bottom\|center)?$/.test(String(r.field ?? "")) && (r.field === "page-number" ? b.type === "footer" : true))) ? ok() : no("नीचे बीच में page number (Plain Number 2) नहीं मिला।");
  }),
  T(17, "insert", "पहले paragraph (All students…) पर Drop Cap — Dropped, 2 lines।", "INSERT → Drop Cap → Drop Cap Options → Dropped → Lines to drop: 2।", "Paragraph में click → INSERT → Drop Cap → Options → Dropped → 2 → OK", (doc) => {
    const attrs = find(doc, "students are informed", true)?.attrs ?? {};
    if (!attrs.dropCap) return no("Drop Cap नहीं लगा।");
    if (attrs.dropCapMargin) return no("In margin नहीं — Dropped चाहिए।");
    return Number(attrs.dropCapLines) === 2 ? ok() : no("Lines to drop 2 नहीं है (default 3 होता है)।");
  }),
  T(18, "insert", "\"Principal\" के नीचे आज की date dd-mm-yyyy format में डालें।", "Principal के बाद Enter → INSERT → Date & Time → dd-mm-yyyy वाला format।", "Principal के बाद Enter → INSERT → Date & Time → format → OK", (doc) => {
    const at = doc.blocks.findIndex((b) => textOf(b).trim() === "Principal");
    const after = doc.blocks.slice(at + 1).map(textOf).join(" ");
    return at >= 0 && /\b\d{2}-\d{2}-\d{4}\b/.test(after) ? ok() : no("Principal के नीचे dd-mm-yyyy (जैसे 07-12-2026) वाली date नहीं मिली।");
  }),
  T(19, "insert", "Document के अंत में \"sctyping.com\" लिखें और उस पर Hyperlink https://sctyping.com लगाएँ।", "Text select → Ctrl+K → Address में https://sctyping.com।", "\"sctyping.com\" select → Ctrl+K → Address → OK", (doc) => doc.blocks.some((b) => b.runs.some((r) => r.text.includes("sctyping.com") && /^https?:\/\/(www\.)?sctyping\.com\/?$/i.test(String(r.href ?? "")))) ? ok() : no("\"sctyping.com\" पर https://sctyping.com का link नहीं मिला।")),
  T(20, "insert", "\"Annual Sports Day 2026\" पर Bookmark \"SportsDay\" लगाएँ।", "Line select → INSERT → Bookmark → नाम SportsDay → Add (नाम में space नहीं)।", "Line select → INSERT → Bookmark → SportsDay → Add", (doc) => runsFor(find(doc, "Annual Sports Day 2026"), "Annual Sports Day 2026").some((r) => r.bookmark === "SportsDay") ? ok() : no("Line पर \"SportsDay\" नाम का Bookmark नहीं मिला।")),
  T(21, "insert", "\"NOTICE\" के बाद © symbol लगाएँ।", "NOTICE के बाद click → INSERT → Symbol → ©, या Alt+Ctrl+C।", "NOTICE के बाद click → INSERT → Symbol → ©", (doc) => /NOTICE\s*©/.test(textOf(find(doc, "NOTICE") ?? { runs: [] } as unknown as Block)) ? ok() : no("NOTICE के ठीक बाद © नहीं मिला।")),
  T(22, "insert", "कोई भी built-in Cover Page लगाएँ।", "INSERT → Pages → Cover Page → कोई design।", "INSERT → Cover Page → कोई design", (doc) => doc.blocks.some((b) => b.type === "cover-page") ? ok() : no("Cover Page नहीं मिला।")),
  T(23, "insert", "Document के अंत में 3 columns × 4 rows की नई table लगाएँ।", "Ctrl+End → INSERT → Table → grid में 3 × 4 (पहले columns, फिर rows)।", "Ctrl+End → INSERT → Table → 3 × 4", (doc) => tables(doc).some((b) => b !== marksTable(doc) && rowsOf(b).length === 4 && rowsOf(b).every((row) => row.length === 3)) ? ok() : no("3 columns × 4 rows की नई table नहीं मिली।")),
  // DESIGN
  T(24, "design", "Watermark \"CONFIDENTIAL\" — Horizontal layout में लगाएँ।", "DESIGN → Watermark → Custom Watermark → Text watermark → CONFIDENTIAL → Layout: Horizontal।", "DESIGN → Watermark → Custom Watermark → Text: CONFIDENTIAL → Horizontal → OK", (doc) => {
    if (String(layout(doc).watermark ?? "").toUpperCase() !== "CONFIDENTIAL") return no("CONFIDENTIAL watermark नहीं मिला।");
    return layout(doc).watermarkLayout === "horizontal" ? ok() : no("Watermark Diagonal है — Horizontal चाहिए।");
  }),
  T(25, "design", "Custom text watermark \"SAMRADHI\", color Red, Diagonal लगाएँ।", "DESIGN → Watermark → Custom Watermark → Text: SAMRADHI → Color: Red → Diagonal।", "Custom Watermark → SAMRADHI → Color Red → Diagonal → OK", (doc) => {
    if (String(layout(doc).watermark ?? "").toUpperCase() !== "SAMRADHI") return no("SAMRADHI watermark नहीं मिला।");
    if (!isRed(layout(doc).watermarkColor)) return no("Watermark का color Red नहीं है।");
    return layout(doc).watermarkLayout !== "horizontal" ? ok() : no("Layout Diagonal होना चाहिए।");
  }),
  T(26, "design", "Page Color: Light Green लगाएँ।", "DESIGN → Page Color → Light Green (Standard Colors)।", "DESIGN → Page Color → Light Green", (doc) => isLightGreen(cssHex(layout(doc).backgroundColor)) ? ok() : no("Page color Light Green नहीं है।")),
  T(27, "design", "Page Border: Box, double line, 3 pt लगाएँ।", "DESIGN → Page Borders → Setting: Box → Style: double line → Width: 3 pt।", "DESIGN → Page Borders → Box → double → 3 pt → OK", (doc) => {
    const border = String(layout(doc).border ?? "");
    if (!border) return no("Page Border नहीं लगा — ध्यान दें: HOME वाला Borders नहीं, DESIGN → Page Borders।");
    if (!/double/i.test(border)) return no("Border double line नहीं है।");
    const width = /(\d+(?:\.\d+)?)(pt|px)/.exec(border);
    return width && near(width[2] === "pt" ? Number(width[1]) : Number(width[1]) * 0.75, 3, 0.3) ? ok() : no("Border की Width 3 pt नहीं है।");
  }),
  // PAGE LAYOUT
  T(28, "layout", "Margins: Narrow करें।", "PAGE LAYOUT → Margins → Narrow (हर तरफ़ 0.5\")।", "PAGE LAYOUT → Margins → Narrow", (doc) => { const m = margins(doc); return m && m.every((v) => near(v, 0.5)) ? ok() : no("Margins Narrow (हर तरफ़ 0.5\") नहीं हैं।"); }),
  T(29, "layout", "Custom margins: Top 1\", Bottom 1\", Left 1.5\", Right 1\"।", "PAGE LAYOUT → Margins → Custom Margins → चारों boxes।", "Margins → Custom Margins → Top 1, Bottom 1, Left 1.5, Right 1 → OK", (doc) => { const m = margins(doc); if (!m) return no("Margins नहीं बदले।"); const [t, r, b, l] = m; return near(t, 1) && near(b, 1) && near(l, 1.5) && near(r, 1) ? ok() : no(`Margins अभी Top ${t.toFixed(2)}", Bottom ${b.toFixed(2)}", Left ${l.toFixed(2)}", Right ${r.toFixed(2)}" हैं।`); }),
  T(30, "layout", "Orientation: Landscape करें।", "PAGE LAYOUT → Orientation → Landscape।", "PAGE LAYOUT → Orientation → Landscape", (doc) => { const m = /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(String(layout(doc).aspectRatio ?? "")); return m && Number(m[1]) > Number(m[2]) ? ok() : no("Page अभी Landscape नहीं है।"); }),
  T(31, "layout", "Paper size: A4 करें।", "PAGE LAYOUT → Size → A4 (8.27\" × 11.69\")।", "PAGE LAYOUT → Size → A4", (doc) => { const m = /^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/.exec(String(layout(doc).aspectRatio ?? "")); const a = m ? Number(m[1]) : 0, b = m ? Number(m[2]) : 0; return m && near(Math.min(a, b) / Math.max(a, b), 210 / 297, 0.005) ? ok() : no("Size A4 नहीं है (default Letter रहता है)।"); }),
  T(32, "layout", "पूरे document को Two columns में करें।", "PAGE LAYOUT → Columns → Two।", "PAGE LAYOUT → Columns → Two", (doc) => String(layout(doc).columnCount ?? "") === "2" ? ok() : no("Document Two columns में नहीं है।")),
  T(33, "layout", "Line Numbers: Restart Each Page लगाएँ।", "PAGE LAYOUT → Line Numbers → Restart Each Page।", "PAGE LAYOUT → Line Numbers → Restart Each Page", (doc) => paragraphs(doc).some((b) => b.attrs?.lineNumbers === true) ? ok() : no("Line Numbers नहीं लगे।")),
  T(34, "layout", "\"Events\" वाली line से पहले Section Break (Next Page) लगाएँ।", "\"Events\" से पहले click → PAGE LAYOUT → Breaks → Section Breaks: Next Page।", "\"Events\" से पहले click → Breaks → Next Page", (doc) => {
    const at = doc.blocks.findIndex((b) => textOf(b).startsWith("Events"));
    const before = doc.blocks.slice(0, Math.max(0, at)).findLastIndex((b) => b.type === "section-break");
    return at > 0 && before >= 0 && doc.blocks.slice(before + 1, at).every((b) => !textOf(b).trim()) ? ok() : no("\"Events\" से ठीक पहले Section Break (Next Page) नहीं मिला।");
  }),
  // TABLE TOOLS
  T(35, "table", "Marks table पर style \"Grid Table 4 – Accent 1\" लगाएँ और Banded Rows हटाएँ।", "Table में click → TABLE TOOLS DESIGN → Table Styles → Grid Table 4 – Accent 1; Table Style Options में Banded Rows ✘।", "Table में click → DESIGN → Grid Table 4 – Accent 1 → Banded Rows ✘", (doc) => {
    const attrs = (marksTable(doc)?.attrs ?? {}) as Json;
    if (attrs.tableStyle !== "grid-4-accent-1") return no("Table style Grid Table 4 – Accent 1 नहीं है।");
    return attrs.bandedRows === false ? ok() : no("Banded Rows अभी ✔ है — हटाना है।");
  }),
  T(36, "table", "Header row (Roll No … Total) को Repeat Header Rows करें।", "Header row में click → TABLE TOOLS LAYOUT → Data → Repeat Header Rows।", "Header row में click → LAYOUT → Repeat Header Rows", (doc) => (marksTable(doc)?.attrs as Json | undefined)?.repeatHeader === true ? ok() : no("Repeat Header Rows नहीं लगा।")),
  T(37, "table", "Neha Gupta वाली row के नीचे नई row डालें: 105, Suresh Bairwa, 91, 88।", "Neha की row में click → LAYOUT → Insert Below → चारों cells में type।", "Neha की row में click → Insert Below → 105, Suresh Bairwa, 91, 88", (doc) => {
    const rows = rowsOf(marksTable(doc)).map((row) => row.map((cell) => cell.trim()));
    const neha = rows.findIndex((row) => row.includes("Neha Gupta"));
    const next = rows[neha + 1] ?? [];
    return neha >= 0 && next[0] === "105" && next[1] === "Suresh Bairwa" && next[2] === "91" && next[3] === "88" ? ok() : no("Neha के ठीक नीचे 105 | Suresh Bairwa | 91 | 88 वाली row नहीं मिली।");
  }),
  T(38, "table", "आख़िरी row (Total) के पहले दो cells Merge करें।", "दोनों cells select → TABLE TOOLS LAYOUT → Merge Cells।", "Total row के पहले दो cells select → LAYOUT → Merge Cells", (doc) => {
    const formats = cellFormats(marksTable(doc)); const last = formats[formats.length - 1] ?? [];
    return Number(last[0]?.colspan) === 2 || last[1]?.merged === true ? ok() : no("Total row के पहले दो cells merge नहीं हुए।");
  }),
  T(39, "table", "हर student का Total Formula से निकालें (Rahul: =SUM(C2:D2), Priya: =SUM(C3:D3) …)।", "Total cell में click → LAYOUT → Formula → =SUM(C2:D2); हर row में row number बदलें। =SUM(LEFT) से Roll No भी जुड़ जाएगा!", "E2 → Formula → =SUM(C2:D2) → 137; E3 → 176; E4 → 93; E5 → 111", (doc) => {
    const rows = rowsOf(marksTable(doc)); const want: Record<string, string> = { "Rahul Sharma": "137", "Priya Meena": "176", "Amit Kumar": "93", "Neha Gupta": "111" };
    const wrong = Object.entries(want).filter(([name, total]) => { const row = rows.find((r) => r.includes(name)); return !row || row[row.length - 1].trim() !== total; });
    return wrong.length ? no(`इनका Total सही नहीं: ${wrong.map(([n]) => n).join(", ")}।${wrong.some(([n]) => { const row = rows.find((r) => r.includes(n)); return row && Number(row[row.length - 1]) > 200; }) ? " Roll No भी जुड़ गया — =SUM(LEFT) की जगह =SUM(C2:D2) लिखें।" : ""}`) : ok();
  }),
  T(40, "table", "आख़िरी row (Total) में Hindi और English का कुल Formula से निकालें।", "Total row के Hindi cell में click → Formula → =SUM(ABOVE) (259); English में भी (258)।", "Total row → Hindi cell → =SUM(ABOVE) → 259; English → 258", (doc) => {
    const rows = rowsOf(marksTable(doc)); const total = rows[rows.length - 1] ?? [];
    return total[2]?.trim() === "259" && total[3]?.trim() === "258" ? ok() : no(`Total row में Hindi 259 और English 258 चाहिए; अभी ${total[2] || "खाली"} और ${total[3] || "खाली"} है।`);
  }),
  T(41, "table", "Total row के English cell में English का औसत निकालें, Number format 0.00।", "Formula → =AVERAGE(D2:D5) → Number format: 0.00 → 64.50।", "Total row → English cell → =AVERAGE(D2:D5) → Number format 0.00 → 64.50", (doc) => { const rows = rowsOf(marksTable(doc)); return rows[rows.length - 1]?.[3]?.trim() === "64.50" ? ok() : no("English cell में 64.50 नहीं है (format 0.00 से 2 decimal आते हैं)।"); }),
  T(42, "table", "सिर्फ़ students वाली rows select करके Name के हिसाब से A → Z Sort करें।", "Students वाली rows select → LAYOUT → Data → Sort → Column 2, Text, Ascending।", "Rows select → Sort → Name / Column 2 → Ascending → OK", (doc) => {
    const names = rowsOf(marksTable(doc)).map((row) => row[1]?.trim()).filter((name) => ["Rahul Sharma", "Priya Meena", "Amit Kumar", "Neha Gupta"].includes(name));
    return JSON.stringify(names) === JSON.stringify(["Amit Kumar", "Neha Gupta", "Priya Meena", "Rahul Sharma"]) ? ok() : no("Names A → Z (Amit, Neha, Priya, Rahul) के क्रम में नहीं हैं।");
  }),
  T(43, "table", "पूरी table के सब cells का text बीच में (Align Center) करें।", "पूरी table select → TABLE TOOLS LAYOUT → Alignment → Align Center (बीच वाला button)।", "Table select → LAYOUT → Align Center", (doc) => {
    const formats = cellFormats(marksTable(doc)).flat();
    return formats.length && formats.every((f) => f.align === "center" && (f.valign === undefined || f.valign === "middle" || f.valign === "center")) ? ok() : no("सब cells Align Center (बीच में) नहीं हैं।");
  }),
  T(44, "table", "Table के सब columns बराबर करें — Distribute Columns।", "Table में click → TABLE TOOLS LAYOUT → Cell Size → Distribute Columns।", "Table में click → LAYOUT → Distribute Columns", (doc) => {
    const widths = (((marksTable(doc)?.attrs as Json | undefined)?.colWidths ?? []) as (number | null)[]);
    return widths.length >= 5 && widths.every((w) => w !== null && Math.abs(w - widths[0]!) < 0.02) ? ok() : no("Columns की चौड़ाई बराबर नहीं है।");
  }),
  T(45, "table", "Header row की shading Dark Blue और font color White करें।", "Header row select → TABLE TOOLS DESIGN → Shading → Dark Blue; HOME → Font Color → White।", "Header row select → DESIGN → Shading → Dark Blue → Font Color → White", (doc) => {
    const header = cellFormats(marksTable(doc))[0] ?? [];
    if (!(header.length && header.every((f) => isDarkBlue(cssHex(f.shading))))) return no("Header row की shading Dark Blue नहीं है।");
    const runs = (marksTable(doc)?.runs ?? []).slice(0, 5);
    return header.every((f) => isWhite(f.color)) || every(runs, (r) => isWhite(r.color)) ? ok() : no("Header row का font color White नहीं है।");
  }),
  T(46, "table", "Header row की height 0.5\" करें।", "Header row में click → TABLE TOOLS LAYOUT → Cell Size → Height: 0.5\"।", "Header row में click → LAYOUT → Height 0.5\"", (doc) => {
    const height = ((((marksTable(doc)?.attrs as Json | undefined)?.rowHeights ?? []) as (number | null)[])[0]);
    return height != null && (near(height, 0.5, 0.02) || near(height / 2.54, 0.5, 0.02) || near(height / 25.4, 0.5, 0.02)) ? ok() : no("Header row की height 0.5\" नहीं है।");
  }),
  T(47, "table", "\"Roll No\" column delete करें।", "Roll No column में click → TABLE TOOLS LAYOUT → Delete → Delete Columns।", "Roll No column में click → LAYOUT → Delete → Delete Columns", (doc) => { const rows = rowsOf(marksTable(doc)); return rows[0]?.[0]?.trim() === "Name" && rows.every((row) => !row.some((cell) => /^10[1-4]$/.test(cell.trim()))) ? ok() : no("Roll No column अभी भी है।"); }),
  T(48, "table", "Marks table को Convert to Text करें — Tabs से।", "Table में click → TABLE TOOLS LAYOUT → Data → Convert to Text → Tabs।", "Table में click → LAYOUT → Convert to Text → Tabs → OK", (doc) => !marksTable(doc) && paragraphs(doc).some((b) => /Rahul Sharma\t72\t65/.test(textOf(b))) ? ok() : no("Table text में नहीं बदली (Tabs से)।")),
  // VIEW
  T(49, "view", "Document को Web Layout view में खोलें।", "VIEW → Views → Web Layout।", "VIEW → Web Layout", (doc) => view(doc).mode === "web" ? ok() : no("View अभी Web Layout नहीं है।")),
  T(50, "view", "Ruler और Navigation Pane चालू करें, और Zoom 150% करें।", "VIEW → Show → ✔ Ruler, ✔ Navigation Pane; VIEW → Zoom → Percent: 150%।", "VIEW → ✔ Ruler, ✔ Navigation Pane → Zoom → 150% → OK", (doc) => {
    const v = view(doc);
    if (v.ruler !== true) return no("Ruler चालू नहीं है।");
    if (v.navigationPane !== true) return no("Navigation Pane चालू नहीं है।");
    return Number(v.zoom) === 150 ? ok() : no("Zoom 150% नहीं है।");
  }),
];

export const wordPracticeTask = (id: string) => WORD_PRACTICE_TASKS.find((task) => task.id === id.toUpperCase());
export const tasksOfTab = (tab: string) => WORD_PRACTICE_TASKS.filter((task) => task.tab === tab);

/** The sample document a task starts from (a fresh copy, with the task's setup done). */
export function taskStartDocument(task: WordPracticeTask): WorkingMatterSnapshot {
  const matter = structuredClone(WORD_PRACTICE_SAMPLE);
  task.setup?.(matter);
  return matter;
}

export function checkWordPracticeTask(task: WordPracticeTask, document: unknown): CheckResult {
  const doc = document as WordDoc;
  if (!doc || !Array.isArray(doc.blocks)) return no("Document नहीं पढ़ा जा सका।");
  try { return task.check(doc); } catch { return no("Document check नहीं हो सका — फिर से करें।"); }
}

export { SAMPLE_PARAGRAPHS, SAMPLE_TABLE };

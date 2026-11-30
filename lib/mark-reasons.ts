// "Why marks were cut" (30 Nov 2026, owner's request): the database lists, for each question that lost marks, every
// check of its marking rule with whether the student's paper passes it and what the paper actually has there
// (word_efficiency_mark_reasons / excel_efficiency_mark_reasons, migration 202611300170). This turns each check into
// short plain lines -- "Italic: asked Yes — yours No", "Margins: asked Narrow — yours Normal" -- for the result pages.
import { colorName } from "@/lib/word-colors";

export type ReasonCheck = { criterion: Record<string, unknown>; passed: boolean | null; actual: Record<string, unknown> | null };
export type QuestionReasons = { number: number; awarded: number; maximum: number; checks: ReasonCheck[]; solution?: string | null };
export type ReasonLine = { ok: boolean | null; text: string };

type Json = unknown;
const isObj = (v: Json): v is Record<string, Json> => v != null && typeof v === "object" && !Array.isArray(v);

// ---------------------------------------------------------------- values
const HIGHLIGHTS: Record<string, string> = { FFFF00: "Yellow", "00FF00": "Bright Green", "00FFFF": "Turquoise", FF00FF: "Pink", "0000FF": "Blue", FF0000: "Red", "000080": "Dark Blue", "008080": "Teal", "008000": "Green", "800080": "Violet", "800000": "Dark Red", "808000": "Dark Yellow", "808080": "Gray 50%", C0C0C0: "Gray 25%", "000000": "Black" };
const CHART_TYPES: Record<string, string> = { bar: "Clustered Bar", column: "Clustered Column", line: "Line", pie: "Pie" };

const toMm = (part: string) => {
  const n = parseFloat(part);
  if (!Number.isFinite(n)) return null;
  if (part.endsWith("in")) return n * 25.4;
  if (part.endsWith("cm")) return n * 10;
  if (part.endsWith("pt")) return (n * 25.4) / 72;
  if (part.endsWith("px")) return (n * 25.4) / 96;
  return n;
};
// Word's margin presets, from "top right bottom left" in mm.
function marginName(value: string) {
  const mm = value.trim().split(/\s+/).map(toMm);
  if (mm.length !== 4 || mm.some((v) => v == null)) return value;
  const [t, r, b, l] = mm as number[];
  const near = (a: number, x: number) => Math.abs(a - x) < 0.3;
  if ([t, r, b, l].every((v) => near(v, 25.4))) return "Normal (2.54 cm)";
  if ([t, r, b, l].every((v) => near(v, 12.7))) return "Narrow (1.27 cm)";
  if (near(t, 25.4) && near(b, 25.4) && near(l, 19.05) && near(r, 19.05)) return "Moderate";
  if (near(t, 25.4) && near(b, 25.4) && near(l, 50.8) && near(r, 50.8)) return "Wide";
  const cm = (v: number) => `${(v / 10).toFixed(2).replace(/\.?0+$/, "")} cm`;
  return `top ${cm(t)}, right ${cm(r)}, bottom ${cm(b)}, left ${cm(l)}`;
}

function show(value: Json, key = ""): string {
  if (value === null || value === undefined || value === "") return "none";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length ? value.map((v) => show(v, key)).join(" / ") : "none";
  if (isObj(value)) {
    if ("notIn" in value) return `anything except ${show(value.notIn, key)}`;
    if ("regex" in value) return "the asked text";
    return JSON.stringify(value);
  }
  const text = String(value);
  if (/^(color|fontColor|underlineColor|fillColor|backgroundColor|watermarkColor|tabColor)$/i.test(key) && /^#?[0-9a-f]{6}$/i.test(text)) return colorName(text.replace("#", "")) ?? text;
  if (/highlight/i.test(key) && /^#?[0-9a-f]{6}$/i.test(text)) return HIGHLIGHTS[text.replace("#", "").toUpperCase()] ?? colorName(text.replace("#", "")) ?? text;
  if (/^(padding|margins)$/.test(key)) return marginName(text);
  if (/type$/.test(key) && CHART_TYPES[text]) return CHART_TYPES[text];
  if (/^rgb\(/.test(text)) {
    const m = text.match(/\d+/g);
    if (m && m.length >= 3) return show(m.slice(0, 3).map((n) => Number(n).toString(16).padStart(2, "0")).join("").toUpperCase(), key);
  }
  return text.length > 60 ? `${text.slice(0, 57)}…` : text;
}

// ---------------------------------------------------------------- names
const PROP_NAMES: Record<string, string> = {
  bold: "Bold", italic: "Italic", underline: "Underline", underlineStyle: "Underline style", underlineColor: "Underline colour", underlineWordsOnly: "Underline words only",
  strike: "Strikethrough", doubleStrike: "Double strikethrough", superscript: "Superscript", subscript: "Subscript", smallCaps: "Small caps", allCaps: "All caps",
  hidden: "Hidden", emboss: "Emboss", outline: "Outline", shadow: "Shadow", engrave: "Engrave", fontFamily: "Font", fontSize: "Font size", color: "Font colour",
  highlight: "Highlight", charSpacing: "Character spacing", charScale: "Character scale", charPosition: "Character position", href: "Hyperlink",
  alignment: "Alignment", lineHeight: "Line spacing", marginLeft: "Left indent", marginRight: "Right indent", marginTop: "Spacing before", marginBottom: "Spacing after",
  textIndent: "First line / hanging indent", backgroundColor: "Shading / colour", dropCap: "Drop cap", listStyle: "Bullets / numbering", listLevel: "List level",
  padding: "Margins", columnCount: "Columns", border: "Border", borderSides: "Border sides", borderApply: "Border applies to", borderMeasure: "Border measured from",
  borderDistance: "Border distance", watermark: "Watermark", aspectRatio: "Page size", maxWidth: "Page width", orientation: "Orientation", lineNumbers: "Line numbers",
  fontColor: "Font colour", fillColor: "Fill colour", align: "Horizontal alignment", vAlign: "Vertical alignment", wrap: "Wrap text", numberFormat: "Number format",
  decimals: "Decimal places", link: "Hyperlink", rotate: "Text direction", indent: "Indent", value: "Value", formula: "Formula",
  paperSize: "Paper size", freeze: "Freeze panes", formulaBar: "Formula bar", gridlines: "Gridlines", headings: "Headings", printTitleRows: "Print titles (rows)",
  printTitleColumns: "Print titles (columns)", margins: "Margins", conditionalFormats: "Conditional formatting", name: "Sheet name", tabColor: "Sheet tab colour",
  protected: "Sheet protection", charts: "Chart", title: "Chart title", type: "Chart type", range: "Chart data", printArea: "Print area", scale: "Scaling",
  centerHorizontally: "Center on page (horizontally)", centerVertically: "Center on page (vertically)", header: "Header", footer: "Footer",
};
const humanize = (key: string) => PROP_NAMES[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

function place(c: Record<string, Json>) {
  const n = typeof c.place === "number" ? c.place + 1 : typeof c.place === "string" ? Number(c.place) + 1 : null;
  switch (c.kind) {
    case "header": return n ? `Header ${n}` : "Header";
    case "footer": return n ? `Footer ${n}` : "Footer";
    case "table": return n ? `Table ${n}` : "Table";
    case "cover-page": return "Cover page";
    case "any": return "Document";
    default: return n ? `Paragraph ${n}` : "Whole document";
  }
}

// ---------------------------------------------------------------- matching (only to mark each property ✔ / ✘)
const zeroish = (v: Json) => v == null || v === false || v === 0 || v === "" || v === "0" || v === "0pt" || v === "0in" || v === "0px";
const same = (a: Json, b: Json) => (zeroish(a) && zeroish(b)) || (typeof a === "string" && typeof b === "string" ? a.replace(/ /g, " ").toLowerCase() === b.replace(/ /g, " ").toLowerCase() : JSON.stringify(a) === JSON.stringify(b)) || (typeof a === "number" && typeof b === "number" && Math.abs(a - b) < 0.001) || (typeof a === "number" && typeof b === "string" && Number(b) === a) || (typeof b === "number" && typeof a === "string" && Number(a) === b);
function specOk(value: Json, spec: Json): boolean {
  if (Array.isArray(spec)) return spec.some((item) => same(value, item));
  if (isObj(spec) && "notIn" in spec) return !zeroish(value) && !(Array.isArray(spec.notIn) ? spec.notIn : []).some((item) => same(value, item));
  if (isObj(spec) && "regex" in spec) { try { return value != null && new RegExp(String(spec.regex), "i").test(String(value)); } catch { return false; } }
  return same(value, spec);
}

// ---------------------------------------------------------------- Word
function wordLines(c: Record<string, Json>, actual: Record<string, Json> | null, passed: boolean | null): ReasonLine[] {
  const rule = c.rule as string | undefined;
  const a = actual ?? {};
  if (rule === "anyOf" || rule === "allOf") return groupLines(rule, c, a, passed, wordLines);
  if (rule === "words" || rule === "run") {
    if (a.found === false) return [{ ok: false, text: `${place(c)}: not found in your document` }];
    const props = isObj(c.props) ? c.props : {};
    const found = isObj(a.props) ? a.props : {};
    return Object.entries(props).map(([key, spec]) => {
      const values = Array.isArray(found[key]) ? (found[key] as Json[]) : [];
      const ok = rule === "run" ? values.some((v) => specOk(v, spec)) : values.length > 0 && values.every((v) => specOk(v, spec));
      return { ok, text: `${place(c)} — ${humanize(key)}: asked ${show(spec, key)}${ok ? "" : ` — yours ${show(values, key)}`}` };
    });
  }
  if (rule === "text") {
    const word = `“${String(c.find ?? "")}”`;
    const count = typeof a.count === "number" ? a.count : 0;
    const max = c.maxCount != null ? Number(c.maxCount) : null;
    const min = c.minCount != null ? Number(c.minCount) : 1;
    const where = c.kind && c.kind !== "body" || c.place != null ? ` (${place(c)})` : "";
    const lines: ReasonLine[] = [];
    if (max === 0) lines.push({ ok: count === 0, text: `${word}${c.caseSensitive ? " (small letters)" : ""} should not be left${where}${count ? ` — still there ${count} time${count === 1 ? "" : "s"}` : ""}` });
    else lines.push({ ok: count >= min && (max == null || count <= max), text: `${word}${where}: ${max != null && max === min ? `exactly ${min}` : `at least ${min}`} time${min === 1 ? "" : "s"} — yours ${count}` });
    const props = isObj(c.props) ? c.props : {};
    const found = isObj(a.props) ? a.props : {};
    for (const [key, spec] of Object.entries(props)) {
      const values = Array.isArray(found[key]) ? (found[key] as Json[]) : [];
      const ok = values.length > 0 && values.every((v) => specOk(v, spec));
      lines.push({ ok, text: `${word} — ${humanize(key)}: asked ${show(spec, key)}${ok ? "" : ` — yours ${show(values, key)}`}` });
    }
    return lines;
  }
  if (rule === "table") {
    if (a.found === false) return [{ ok: false, text: `${place({ ...c, kind: "table" })}: not found in your document` }];
    const lines: ReasonLine[] = [];
    if (c.columns != null) lines.push({ ok: Number(a.columns) === Number(c.columns), text: `Table columns: asked ${c.columns} — yours ${show(a.columns)}` });
    if (c.rowCount != null) lines.push({ ok: Number(a.rows) === Number(c.rowCount), text: `Table rows: asked ${c.rowCount} — yours ${show(a.rows)}` });
    if (c.sortedColumn != null) lines.push({ ok: passed, text: `Table sorted by column ${Number(c.sortedColumn) + 1}` });
    if (isObj(c.headerAt)) for (const [col, text] of Object.entries(c.headerAt)) {
      const yours = Array.isArray(a.header) ? (a.header as Json[])[Number(col)] : null;
      lines.push({ ok: String(yours ?? "").trim().toLowerCase() === String(text).trim().toLowerCase(), text: `Table heading ${Number(col) + 1}: asked “${text}” — yours “${show(yours)}”` });
    }
    if (isObj(c.attrs)) lines.push({ ok: passed, text: `Table: ${Object.keys(c.attrs).map(humanize).join(", ")}` });
    if (isObj(c.cellProps)) lines.push({ ok: passed, text: `Table cells${c.columnHeader ? ` of column “${c.columnHeader}”` : c.onlyRow != null ? ` of row ${Number(c.onlyRow) + 1}` : ""}: ${Object.entries(c.cellProps).map(([k, v]) => `${humanize(k)} ${show(v, k)}`).join(", ")}` });
    return lines.length ? lines : [{ ok: passed, text: "Table as asked" }];
  }
  if (rule === "list") return [{ ok: passed, text: `Multilevel list with at least ${show(c.minItems ?? 1)} items — yours ${show(a.items)}` }];
  // value / older target checks
  const target = String(c.target ?? "");
  const key = target.split(".").pop() ?? target;
  const asked = rule === "value" ? c.spec : [c.expectedValue, ...(Array.isArray(c.alternatives) ? c.alternatives : [])];
  const where = target.startsWith("pageLayout") ? "Page" : place(c);
  if (a.found === false) return [{ ok: false, text: `${where}: not found in your document` }];
  return [{ ok: passed, text: `${where} — ${humanize(key)}: asked ${show(asked, key)}${passed ? "" : ` — yours ${show(a.value, key)}`}` }];
}

// ---------------------------------------------------------------- Excel
function excelLines(c: Record<string, Json>, actual: Record<string, Json> | null, passed: boolean | null): ReasonLine[] {
  const rule = c.rule as string | undefined;
  const a = actual ?? {};
  if (rule === "anyOf" || rule === "allOf") return groupLines(rule, c, a, passed, excelLines);
  if (rule === "cells") {
    const props = isObj(c.props) ? c.props : {};
    const found = isObj(a.props) ? a.props : {};
    const range = String(c.range ?? "");
    const cell = String(a.cell ?? "");
    const where = range.includes(":") ? `Cells ${range}${passed ? "" : cell ? ` (e.g. ${cell})` : ""}` : `Cell ${range}`;
    return Object.entries(props).map(([key, spec]) => {
      const ok = passed ? true : specOk(found[key], spec);
      return { ok, text: `${where} — ${humanize(key)}: asked ${show(spec, key)}${ok ? "" : ` — yours ${show(found[key], key)}`}` };
    });
  }
  if (rule === "value") {
    const cell = String(a.cell ?? c.cell ?? "");
    const value = a.value;
    const formula = typeof a.formula === "string" && a.formula ? a.formula : null;
    if (passed) return [{ ok: true, text: `Cell ${cell}: ${show(c.equals)}` }];
    if (value == null || value === "") return [{ ok: false, text: `Cell ${cell}: asked ${show(c.equals)} — yours empty` }];
    if (String(c.formula) === "true" && !formula) return [{ ok: false, text: `Cell ${cell}: needs a formula — yours a typed value (${show(value)})` }];
    return [{ ok: false, text: `Cell ${cell}: asked ${show(c.equals)} — yours ${show(value)}${formula ? ` (from ${formula})` : ""}` }];
  }
  if (rule === "sheet") {
    const path = String(c.path ?? "");
    const parts = path.split(".");
    const key = parts.at(-1) ?? path;
    const label = parts[0] === "charts" ? `Chart — ${humanize(key)}` : humanize(path);
    const asked = "equals" in c ? c.equals : "in" in c ? c.in : "includes" in c ? c.includes : "includesAll" in c ? c.includesAll : c.contains;
    const askedText = isObj(asked) ? Object.entries(asked).map(([k, v]) => `${humanize(k)} ${show(v, k)}`).join(", ") : show(asked, key);
    let yours = a.value;
    if (path === "formulaBar") return [{ ok: passed, text: `Formula bar: asked ${asked === false ? "Hidden" : "Shown"}${passed ? "" : ` — yours ${yours === false ? "Hidden" : "Shown"}`}` }];
    if (Array.isArray(yours) && parts[0] === "conditionalFormats") yours = yours.length ? `${yours.length} rule${yours.length === 1 ? "" : "s"}` : null;
    if (parts[0] === "charts" && yours == null) return [{ ok: false, text: `${label}: asked ${askedText} — no chart found` }];
    return [{ ok: passed, text: `${label}: asked ${askedText}${passed ? "" : ` — yours ${show(yours, key)}`}` }];
  }
  if (rule === "merged") {
    const merges = Array.isArray(a.merges) ? (a.merges as Json[]) : [];
    return (Array.isArray(c.ranges) ? c.ranges : []).map((range) => ({ ok: merges.some((m) => String(m).toUpperCase() === String(range).toUpperCase()), text: `Merge cells ${range}` }));
  }
  if (rule === "sameFormat") return [{ ok: passed, text: `Same formatting as cell ${String(c.source ?? "")} for ${(Array.isArray(c.targets) ? c.targets : []).join(", ")}` }];
  return [{ ok: passed, text: "As asked in the question" }];
}

// anyOf: show the option that came closest (most of its parts right); allOf: every part.
function groupLines(rule: string, c: Record<string, Json>, a: Record<string, Json>, passed: boolean | null, lines: (c: Record<string, Json>, a: Record<string, Json> | null, p: boolean | null) => ReasonLine[]): ReasonLine[] {
  const criteria = Array.isArray(c.criteria) ? (c.criteria as Record<string, Json>[]) : [];
  const options = Array.isArray(a.options) ? (a.options as { passed: boolean; actual: Record<string, Json> | null }[]) : [];
  const each = criteria.map((sub, i) => lines(sub, options[i]?.actual ?? null, options[i]?.passed ?? null));
  if (rule === "allOf") return each.flat();
  if (passed) { const i = options.findIndex((o) => o.passed); return i >= 0 ? each[i] : [{ ok: true, text: "As asked" }]; }
  let best = 0, bestScore = -1;
  each.forEach((group, i) => { const score = group.filter((line) => line.ok).length - group.length * 0.001; if (score > bestScore) { best = i; bestScore = score; } });
  return each[best] ?? [];
}

export function reasonLines(kind: "word" | "excel", question: QuestionReasons): ReasonLine[] {
  const out: ReasonLine[] = [];
  const seen = new Set<string>();
  for (const check of question.checks) {
    const c = isObj(check.criterion) ? check.criterion : {};
    const lines = kind === "word" ? wordLines(c, check.actual, check.passed) : excelLines(c, check.actual, check.passed);
    // A failed check whose listed values all look right (e.g. only part of the text was changed): still say so.
    if (check.passed === false && lines.every((line) => line.ok !== false)) lines.push({ ok: false, text: kind === "word" ? "Not done on all of the asked text (check every word / paragraph)" : "Not done on all of the asked cells" });
    for (const line of lines) {
      const ok = check.passed === true ? true : line.ok;
      if (seen.has(line.text)) continue;
      seen.add(line.text);
      out.push({ ok, text: line.text });
    }
  }
  return shorten(out);
}

// A whole column of checked cells (Excel Test 27 Q2 checks H2:H101 one by one) would list 100 lines: keep the first
// few wrong ones and the first few right ones, then say how many more there are.
const MAX_WRONG = 4, MAX_RIGHT = 3;
function shorten(lines: ReasonLine[]): ReasonLine[] {
  const wrong = lines.filter((line) => line.ok === false), right = lines.filter((line) => line.ok !== false);
  if (wrong.length <= MAX_WRONG + 1 && right.length <= MAX_RIGHT + 1) return lines;
  const keep = new Set([...wrong.slice(0, MAX_WRONG), ...right.slice(0, MAX_RIGHT)]);
  const out = lines.filter((line) => keep.has(line));
  if (wrong.length > MAX_WRONG) out.push({ ok: false, text: `… and ${wrong.length - MAX_WRONG} more wrong in the same way` });
  if (right.length > MAX_RIGHT) out.push({ ok: true, text: `… and ${right.length - MAX_RIGHT} more right` });
  return out;
}

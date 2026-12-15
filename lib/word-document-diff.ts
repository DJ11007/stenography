// Powers "Model Answer" grading: an admin solves the question paper in the
// same rich document editor a student uses, and this compares their
// finished document against the original Working Matter to find every
// leaf-level change. Each detected change becomes a candidate grading
// criterion the admin can assign to a question -- so grading a question
// means "does the student's final document match these exact values",
// rather than the admin hand-typing a JSON path.
//
// Scope, stated plainly: this detects changes to an EXISTING block's
// alignment, run-level formatting (bold/italic/underline/strike/
// superscript/subscript/font/color/highlight), run text, table cell text,
// paragraph-level attrs (margins, line spacing, shading, border), and page
// layout. It does not attempt to diff a paragraph whose run count changed
// (e.g. bolding only part of a sentence splits one run into three) -- that
// whole block is reported as a single "block changed" entry instead of a
// misleading partial match. Blocks inserted or removed entirely are
// reported the same way. This covers every example in the reference
// question set (bold/italic/underline, color, alignment, indent, table
// cell edits, list item text, margins) without needing a full tree-edit
// distance algorithm.

import { defaultBorderDistance, pageBorderApply, pageBorderDistance, pageBorderMeasure, parsePageBorder } from "./word-page-border.ts";

export type WordDetectedChange = {
  /** The same target-path syntax word_efficiency_grading_target_value already resolves. */
  target: string;
  expectedValue: unknown;
  /** Human-readable, e.g. "Paragraph 6: bold changed to true". */
  label: string;
  /** 1-based position of the affected block, for grouping in the UI. */
  blockPosition: number;
  /** Text changes only: true when the new text differs from the old one in letter case alone (a Change Case question). */
  caseOnly?: boolean;
};

type JsonRecord = Record<string, unknown>;
type WordBlock = JsonRecord & { id?: unknown; type?: unknown; alignment?: unknown; runs?: unknown; attrs?: unknown };

function isObject(value: unknown): value is JsonRecord {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function blocksOf(document: unknown): WordBlock[] {
  if (!isObject(document) || !Array.isArray(document.blocks)) return [];
  return document.blocks.filter(isObject) as WordBlock[];
}
function runsOf(block: WordBlock): JsonRecord[] {
  return Array.isArray(block.runs) ? (block.runs.filter(isObject) as JsonRecord[]) : [];
}
function equalValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
function runText(run: JsonRecord): string {
  return typeof run.text === "string" ? run.text : "";
}
function paragraphText(block: WordBlock): string {
  return runsOf(block).map(runText).join("");
}
// The runs that carry visible text, in order. Grading reads "the k-th run
// that has text" (word_efficiency_grading_target_matches_at), so detected
// run targets use that same numbering instead of the raw array index -- an
// empty run the editor leaves behind must not shift which run is meant.
function textRuns(block: WordBlock): JsonRecord[] {
  return runsOf(block).filter((run) => runText(run).trim() !== "");
}

/** Headers and footers are counted apart from the body ("the 3rd body block"). */
export function blockKind(block: unknown): "header" | "footer" | "body" {
  const type = isObject(block) ? block.type : undefined;
  return type === "header" ? "header" : type === "footer" ? "footer" : "body";
}

/** A paragraph or list item with no visible text. */
export function isBlankParagraph(block: unknown): boolean {
  if (!isObject(block)) return false;
  const type = block.type ?? "paragraph";
  if (type !== "paragraph" && type !== "list-item") return false;
  return paragraphText(block as WordBlock).trim() === "";
}

// Real reported bug: an admin's saved Model Answer had four stray empty
// paragraphs the editor had created (16 blocks against the student paper's
// 12), and line spacing/indents meant for paragraph 1 sat on one of them. Every
// grading rule addresses a paragraph by position, so each stray line shifted
// what "paragraph 6" meant and the model answer failed its own rules on every
// question. Grading positions therefore count text-bearing paragraphs only:
// the Model Answer is saved without blank paragraphs, the diff below compares
// documents with them removed, and the server maps a rule's position to the
// same text-bearing paragraph in each student's document.
export function stripBlankParagraphs<T>(document: T): T {
  if (!isObject(document) || !Array.isArray(document.blocks)) return document;
  return { ...document, blocks: document.blocks.filter((block) => !isBlankParagraph(block)) } as T;
}

// Reads a detected-change target from a document the way the server grades
// it: run text means the whole paragraph's text, and runs.k.<field> means the
// k-th run that has text.
export function wordTargetValue(document: unknown, target: string): unknown {
  const parts = target.split(".");
  if (parts[0] === "pageLayout") {
    // Derived values the server also computes from pageLayout.border (borderSides: 202610191300; measure and distance:
    // 202610291200; borderApply, Page Border > Apply to: 202611222200).
    if (parts.length === 2 && ["borderSides", "borderMeasure", "borderDistance", "borderApply"].includes(parts[1])) {
      const border = isObject(document) && isObject(document.pageLayout) ? (document.pageLayout.border as string | null | undefined) : null;
      return parts[1] === "borderSides" ? pageBorderSides(border) : parts[1] === "borderMeasure" ? pageBorderMeasure(border) : parts[1] === "borderApply" ? pageBorderApply(border) : pageBorderDistance(border);
    }
    let value: unknown = isObject(document) ? document.pageLayout : undefined;
    for (const part of parts.slice(1)) value = isObject(value) ? value[part] : undefined;
    return value ?? null;
  }
  if (parts[0] !== "blocks" || !/^[0-9]+$/.test(parts[1] ?? "")) return undefined;
  const block = blocksOf(document)[Number(parts[1])];
  if (!block) return undefined;
  if (parts.length === 5 && parts[2] === "runs" && /^[0-9]+$/.test(parts[3])) {
    if (parts[4] === "text") return paragraphText(block);
    const run = textRuns(block)[Number(parts[3])];
    return run ? normalizedRunField(run, parts[4]) : undefined;
  }
  let value: unknown = block;
  for (const part of parts.slice(2)) {
    if (Array.isArray(value)) value = value[Number(part)];
    else value = isObject(value) ? value[part] : undefined;
  }
  return value ?? null;
}


const RUN_FIELDS = ["text", "bold", "italic", "underline", "underlineStyle", "underlineColor", "underlineThickness", "underlineWordsOnly", "strike", "doubleStrike", "superscript", "subscript", "smallCaps", "allCaps", "hidden", "outline", "emboss", "fontFamily", "fontSize", "color", "highlight", "field", "charScale", "charSpacing", "charPosition", "kerningEnabled", "kerningMin", "textFill", "textLine", "textShadow", "textReflection", "textGlow", "text3d", "textBorder"] as const;
// Newer optional boolean run fields (smallCaps/allCaps/hidden, added after
// doubleStrike) can be absent on one side of a diff -- e.g. a document
// captured before these fields existed, or any snapshot that simply never
// set them -- without that meaning anything actually changed. Missing is
// the same as "off" for every one of these, exactly like the schema
// validator already treats them (optional, type-checked only when
// present), so the diff must use the same default before comparing, or it
// reports a false "changed to undefined" for every single run.
const BOOLEAN_RUN_FIELDS = new Set(["bold", "italic", "underline", "underlineWordsOnly", "strike", "doubleStrike", "superscript", "subscript", "smallCaps", "allCaps", "hidden", "outline", "emboss", "kerningEnabled"]);
function normalizedRunField(run: JsonRecord, field: string): unknown {
  const value = run[field];
  return BOOLEAN_RUN_FIELDS.has(field) ? Boolean(value) : (value ?? null);
}
const PARAGRAPH_ATTR_FIELDS = ["marginLeft", "marginRight", "marginTop", "marginBottom", "lineHeight", "backgroundColor", "border", "padding", "hyphens", "lineNumbers", "dropCap", "dropCapLines", "dropCapDistance", "dropCapMargin", "horizontalLine", "ruleWidth", "ruleHeight", "ruleColor", "ruleAlign", "tabStops", "listStyle", "specialIndentMode", "specialIndentAmount"] as const;
// Table Tools settings (lib/word-table-model.ts), each its own gradable field.
const TABLE_ATTR_FIELDS = ["tableLayout", "tableStyle", "headerRow", "totalRow", "bandedRows", "firstColumn", "lastColumn", "bandedColumns", "repeatHeader", "tableAlign", "cellMarginTop", "cellMarginBottom", "cellMarginLeft", "cellMarginRight", "rowHeights", "colWidths", "tableWidth", "tableWidthUnit", "tableIndent", "tableWrap", "cellSpacing", "rowHeightRules", "rowCantSplit", "tableTitle", "tableDescription"] as const;
const PAGE_LAYOUT_FIELDS = ["padding", "maxWidth", "aspectRatio", "columnCount", "backgroundColor", "border", "watermark", "gutter", "gutterPosition", "defaultTabStop"] as const;

function fieldLabel(field: string): string {
  const labels: Record<string, string> = {
    text: "text", bold: "bold", italic: "italic", underline: "underline", underlineStyle: "underline style", underlineColor: "underline color", underlineThickness: "underline thickness", underlineWordsOnly: "underline words only", strike: "strikethrough", doubleStrike: "double strikethrough",
    superscript: "superscript", subscript: "subscript", smallCaps: "small caps", allCaps: "all caps", hidden: "hidden text", outline: "outline", emboss: "emboss", fontFamily: "font", fontSize: "font size", color: "text color", highlight: "highlight color", field: "inserted field",
    charScale: "character scale", charSpacing: "character spacing", charPosition: "character position", kerningEnabled: "kerning", kerningMin: "kerning minimum size", textFill: "text fill", textLine: "text outline", textShadow: "text shadow", textReflection: "text reflection", textGlow: "text glow", text3d: "3-D format", textBorder: "text border",
    marginLeft: "left indent", marginRight: "right indent", marginTop: "space before", marginBottom: "space after", lineHeight: "line spacing",
    backgroundColor: "shading", border: "border", padding: "border distance from text", hyphens: "hyphenation", lineNumbers: "line numbers", dropCap: "drop cap", listStyle: "list style",
    specialIndentMode: "special indent", specialIndentAmount: "special indent amount", tableLayout: "table AutoFit behavior", tableStyle: "table style", headerRow: "header row", totalRow: "total row", bandedRows: "banded rows", firstColumn: "first column", lastColumn: "last column", bandedColumns: "banded columns", repeatHeader: "repeat header rows", tableAlign: "table alignment", cellMarginTop: "top cell margin", cellMarginBottom: "bottom cell margin", cellMarginLeft: "left cell margin", cellMarginRight: "right cell margin", rowHeights: "row height", colWidths: "column width", tableWidth: "table preferred width", tableWidthUnit: "table width unit", tableIndent: "indent from left", tableWrap: "text wrapping", cellSpacing: "spacing between cells", rowHeightRules: "row height is exactly", rowCantSplit: "allow row to break across pages", tableTitle: "alt text title", tableDescription: "alt text description", shading: "shading", borderTop: "top border", borderRight: "right border", borderBottom: "bottom border", borderLeft: "left border", borderDiagonal: "diagonal border", textDirection: "text direction", rowspan: "merged rows", colspan: "merged columns", merged: "merged", padTop: "top cell margin", padBottom: "bottom cell margin", padLeft: "left cell margin", padRight: "right cell margin", noWrap: "wrap text off", fitText: "fit text", align: "alignment", valign: "vertical alignment",
    dropCapLines: "drop cap lines to drop", dropCapDistance: "drop cap distance from text", dropCapMargin: "drop cap in margin",
    horizontalLine: "horizontal line", ruleWidth: "horizontal line width", ruleHeight: "horizontal line height", ruleColor: "horizontal line color", ruleAlign: "horizontal line alignment", tabStops: "tab stops", defaultTabStop: "default tab stops",
  };
  return labels[field] ?? field;
}

function diffBlock(before: WordBlock, after: WordBlock, position: number, changes: WordDetectedChange[]) {
  // Target paths address the block by its ARRAY INDEX (position - 1), not
  // its `id` field. Block ids are assigned fresh on every toSnapshot() call
  // ("block-0", "block-1", ... by position at THAT render) or inherited
  // from the pristine working-matter render ("matter-p-1", ...) -- neither
  // is stable across sessions: the admin's authoring document and a
  // student's independently-submitted document almost never share the same
  // id for "paragraph 6", even when the content is byte-for-byte identical.
  // A grading rule stored with an id-based target (blocks.block-5.runs.0.bold)
  // therefore matched essentially nothing in any real student submission --
  // every criterion silently evaluated to "block not found", so every
  // attempt scored 0 regardless of what was actually typed or formatted.
  // Confirmed live: every submitted attempt against a version graded this
  // way showed 0/50. Position is stable as long as the student doesn't
  // insert/delete whole paragraphs, which is the same assumption
  // diffWordDocuments already makes elsewhere (before/after compared
  // strictly by array index).
  const index = position - 1;
  if (!equalValue(before.alignment, after.alignment)) {
    changes.push({ target: `blocks.${index}.alignment`, expectedValue: after.alignment, label: `Paragraph ${position}: alignment changed to ${String(after.alignment)}`, blockPosition: position });
  }
  const beforeAttrs = isObject(before.attrs) ? before.attrs : {};
  const afterAttrs = isObject(after.attrs) ? after.attrs : {};
  if (Array.isArray(afterAttrs.rows) && Array.isArray(beforeAttrs.rows)) {
    for (const field of TABLE_ATTR_FIELDS) {
      if (!(field in beforeAttrs) && !(field in afterAttrs)) continue;
      if (!equalValue(beforeAttrs[field], afterAttrs[field])) changes.push({ target: `blocks.${index}.attrs.${field}`, expectedValue: afterAttrs[field] ?? null, label: `Paragraph ${position} (table): ${fieldLabel(field)} changed to ${String(afterAttrs[field])}`, blockPosition: position });
    }
    // Cell formatting (see lib/word-table-format.ts): each changed field of each
    // cell is its own criterion, so "font size 10 in the first column" is graded
    // on exactly those cells and nothing else. A field that is absent means off.
    const beforeFormats = Array.isArray(beforeAttrs.cellFormats) ? beforeAttrs.cellFormats as unknown[][] : [];
    const afterFormats = Array.isArray(afterAttrs.cellFormats) ? afterAttrs.cellFormats as unknown[][] : [];
    afterFormats.forEach((row, rowIndex) => {
      if (!Array.isArray(row)) return;
      row.forEach((cell, colIndex) => {
        const after = isObject(cell) ? cell : {};
        const beforeRow = beforeFormats[rowIndex];
        const before = Array.isArray(beforeRow) && isObject(beforeRow[colIndex]) ? beforeRow[colIndex] as JsonRecord : {};
        for (const field of new Set([...Object.keys(before), ...Object.keys(after)])) {
          const beforeValue = before[field] ?? (typeof after[field] === "boolean" ? false : null);
          const afterValue = after[field] ?? (typeof before[field] === "boolean" ? false : null);
          if (afterValue === null || equalValue(beforeValue, afterValue)) continue;
          changes.push({ target: `blocks.${index}.attrs.cellFormats.${rowIndex}.${colIndex}.${field}`, expectedValue: afterValue, label: `Paragraph ${position} (table), row ${rowIndex + 1} column ${colIndex + 1}: ${fieldLabel(field)} changed to ${String(afterValue)}`, blockPosition: position });
        }
      });
    });
    const beforeRows = beforeAttrs.rows as unknown[][];
    const afterRows = afterAttrs.rows as unknown[][];
    if (beforeRows.length === afterRows.length && beforeRows.every((row, rowIdx) => Array.isArray(row) && Array.isArray(afterRows[rowIdx]) && row.length === (afterRows[rowIdx] as unknown[]).length)) {
      afterRows.forEach((row, rowIndex) => {
        (row as unknown[]).forEach((cell, colIndex) => {
          const beforeCell = beforeRows[rowIndex][colIndex];
          if (!equalValue(beforeCell, cell)) changes.push({ target: `blocks.${index}.attrs.rows.${rowIndex}.${colIndex}`, expectedValue: cell, label: `Paragraph ${position} (table), row ${rowIndex + 1} column ${colIndex + 1}: text changed to "${String(cell)}"`, blockPosition: position });
        });
      });
      return;
    }
    // Row/column count changed -- too structural to diff cell-by-cell reliably; report the whole table.
    if (!equalValue(beforeRows, afterRows)) changes.push({ target: `blocks.${index}.attrs.rows`, expectedValue: afterRows, label: `Paragraph ${position} (table): the table's rows or columns changed`, blockPosition: position });
    return;
  }
  for (const field of PARAGRAPH_ATTR_FIELDS) {
    if (!(field in beforeAttrs) && !(field in afterAttrs)) continue;
    // A field the editor simply stopped writing is serialization noise, not
    // something the admin did, and "0pt" against an absent margin is the same
    // indent. Either used to become a criterion no student could reliably
    // reproduce ("marginLeft must be null").
    if (afterAttrs[field] == null) continue;
    if (isZeroAttr(beforeAttrs[field]) && isZeroAttr(afterAttrs[field])) continue;
    if (!equalValue(beforeAttrs[field], afterAttrs[field])) changes.push({ target: `blocks.${index}.attrs.${field}`, expectedValue: afterAttrs[field] ?? null, label: `Paragraph ${position}: ${fieldLabel(field)} changed to ${String(afterAttrs[field])}`, blockPosition: position });
  }
  const beforeText = paragraphText(before);
  const afterText = paragraphText(after);
  if (beforeText !== afterText) {
    // One criterion per paragraph, on its whole text: grading compares the
    // joined text of every run, so how the editor happened to split the
    // paragraph into runs never matters.
    changes.push({ target: `blocks.${index}.runs.0.text`, expectedValue: afterText, label: `Paragraph ${position}: text changed to "${afterText}"`, blockPosition: position, caseOnly: beforeText.toLowerCase() === afterText.toLowerCase() });
  }
  // Formatting is compared run by run among the runs that carry text. When
  // the run count changed (formatting only part of a paragraph, e.g. its
  // first line, splits it), each new run is compared with the formatting the
  // paragraph had before -- its first text run -- so "run 0 is highlighted"
  // is still a precise, checkable criterion instead of one opaque
  // whole-paragraph value no student could match character for character.
  const beforeRuns = textRuns(before);
  const afterRuns = textRuns(after);
  const sameShape = beforeRuns.length === afterRuns.length;
  // When the run count changed, a run whose text was already a run of the paragraph before is compared with THAT run,
  // not with the paragraph's first run. Otherwise formatting an earlier question had left on one run (Q5: "Ajay sir"
  // purple) was reported again as a change made by this question (Q6: replace words), so the replace question was
  // also marked on the earlier question's work, at a run position that moves with every other split.
  const beforeByText = new Map<string, JsonRecord[]>();
  for (const beforeRun of beforeRuns) beforeByText.set(runText(beforeRun), [...(beforeByText.get(runText(beforeRun)) ?? []), beforeRun]);
  afterRuns.forEach((run, runIndex) => {
    const sameTextBefore = sameShape ? undefined : beforeByText.get(runText(run));
    const beforeCandidates = sameShape ? [beforeRuns[runIndex] ?? {}] : sameTextBefore ?? [beforeRuns[0] ?? {}];
    const beforeRun = beforeCandidates[0];
    // A paragraph is frequently more than one run (e.g. bolding only part of
    // a sentence), so two different runs in the same paragraph can easily
    // pick up the exact same field change (both set to font size 16, say).
    // Without a text snippet those show up as identical-looking rows in the
    // Model Answer diff panel -- they're genuinely separate grading targets,
    // not a duplicate, so the label needs to say which text each one is.
    const text = runText(run).trim();
    const snippet = text ? ` ("${text.length > 24 ? `${text.slice(0, 24)}…` : text}")` : "";
    for (const field of RUN_FIELDS) {
      if (field === "text") continue;
      const afterValue = normalizedRunField(run, field);
      if (!beforeCandidates.some((candidate) => equalValue(normalizedRunField(candidate, field), afterValue))) {
        changes.push({ target: `blocks.${index}.runs.${runIndex}.${field}`, expectedValue: afterValue, label: `Paragraph ${position}${snippet}: ${fieldLabel(field)} changed to ${String(afterValue)}`, blockPosition: position });
      }
    }
  });
}

function isZeroAttr(value: unknown): boolean {
  return value == null || value === "" || value === 0 || value === "0" || value === "0pt" || value === "0in" || value === "0px";
}

/** Compares two schema-2 Word editor documents (or a schema-1 Working
 * Matter promoted to that shape) and returns every leaf-level change found
 * in `after` relative to `before`, in document order. */
export function diffWordDocuments(before: unknown, after: unknown): WordDetectedChange[] {
  // Paragraphs are paired by their place among text-bearing paragraphs, never
  // by id: ids are "block-<position>" at the moment a snapshot was taken (or
  // "matter-p-<n>" in the pristine render), so a single stray blank line --
  // or a checkpoint and a save rendered by different code paths -- used to
  // pair every later paragraph with the wrong one and report dozens of
  // unrelated "changes" (one real question carried 52 criteria).
  //
  // Headers and footers are paired only with headers and footers, and body
  // blocks only with body blocks: inserting a header (Insert > Header) puts a
  // new block at the top, which used to pair every paragraph with the one
  // above it and report all of them as changed.
  const beforeBlocks = blocksOf(stripBlankParagraphs(before));
  const afterBlocks = blocksOf(stripBlankParagraphs(after));
  const changes: WordDetectedChange[] = [];
  const beforeByKind = new Map<string, WordBlock[]>();
  for (const block of beforeBlocks) beforeByKind.set(blockKind(block), [...(beforeByKind.get(blockKind(block)) ?? []), block]);
  const seen = new Map<string, number>();
  afterBlocks.forEach((block, index) => {
    const kind = blockKind(block);
    const place = seen.get(kind) ?? 0;
    seen.set(kind, place + 1);
    const beforeBlock = beforeByKind.get(kind)?.[place];
    const position = index + 1;
    if (!beforeBlock) {
      // A block that did not exist before (a header from Insert > Header, a
      // new paragraph): compared with an empty block of the same type, so its
      // text AND its formatting -- bold, alignment, underline style and colour
      // -- become criteria. Only the text used to be checked, so a header
      // question awarded marks for typing the words alone.
      const empty: WordBlock = { type: block.type, alignment: "left", runs: [{ text: "" }], attrs: {} };
      diffBlock(empty, block, position, changes);
      return;
    }
    if (beforeBlock.type !== block.type) {
      // Same position-based path as every other target (this used to embed
      // the block's id -- "blocks.block-10.type" -- which the server can't
      // resolve, so list-numbering questions could never be awarded). The
      // rest of the block (list style, formatting) is still compared below.
      changes.push({ target: `blocks.${index}.type`, expectedValue: block.type ?? null, label: `Paragraph ${position}: element type changed to ${String(block.type)}`, blockPosition: position });
    }
    diffBlock(beforeBlock, block, position, changes);
  });
  const beforeLayout = isObject(before) && isObject(before.pageLayout) ? before.pageLayout : {};
  const afterLayout = isObject(after) && isObject(after.pageLayout) ? after.pageLayout : {};
  for (const field of PAGE_LAYOUT_FIELDS) {
    // A field missing from an older document (gutter) is the same as null.
    if (equalValue(beforeLayout[field] ?? null, afterLayout[field] ?? null)) continue;
    // A page border is marked by its sides only (server target pageLayout.borderSides): the line
    // style, colour and width a student picks are not what "bottom and right border" asks for.
    if (field === "border") { const sides = pageBorderSides(afterLayout.border); changes.push({ target: "pageLayout.borderSides", expectedValue: sides, label: sides ? `Page border on ${sides.split(",").join(", ")}` : "Page border removed", blockPosition: 0 });
      // Page Border > Options: only what differs from Word's defaults is asked (a border measured from the text, or
      // with other distances than 24 pt from the edge / 4 pt from the text), so "apply a green page border" is not
      // marked on the measure the student happened to leave.
      const options = sides ? parsePageBorder(afterLayout.border as string)?.options : null;
      if (options?.measure === "text") changes.push({ target: "pageLayout.borderMeasure", expectedValue: "text", label: "Page border measured from the text", blockPosition: 0 });
      if (options && [options.top, options.right, options.bottom, options.left].some((distance) => distance !== defaultBorderDistance(options.measure))) {
        changes.push({ target: "pageLayout.borderDistance", expectedValue: pageBorderDistance(afterLayout.border as string), label: `Page border distance from ${options.measure === "text" ? "the text" : "the edge of the page"}: ${pageBorderDistance(afterLayout.border as string)} pt (top, right, bottom, left)`, blockPosition: 0 });
      }
      // Apply to: asked only when it is not the whole document (This section, first page only, all except first).
      const apply = sides ? pageBorderApply(afterLayout.border as string) : null;
      if (apply && apply !== "whole") changes.push({ target: "pageLayout.borderApply", expectedValue: apply, label: `Page border applied to ${apply.replace(/^s(\d+)/, "section $1").replace("-first", ", first page only").replace("-rest", ", all except first page")}`, blockPosition: 0 });
      continue; }
    changes.push({ target: `pageLayout.${field}`, expectedValue: afterLayout[field] ?? null, label: `Page ${fieldLabel(field)} changed to ${String(afterLayout[field])}`, blockPosition: 0 });
  }
  return changes;
}

// Mirrors public.word_efficiency_page_border_sides: "<css>" = all four sides, "<css> sides:right,bottom"
// = those sides; returned sorted ("bottom,right"), null when there is no border.
export function pageBorderSides(border: unknown): string | null {
  if (typeof border !== "string" || !border.trim() || /(^|\s)none(\s|$)/i.test(border)) return null;
  const match = / sides:([a-z,]+)$/.exec(border);
  if (!match) return "bottom,left,right,top";
  const sides = [...new Set(match[1].split(",").filter(side => ["top", "right", "bottom", "left"].includes(side)))].sort();
  return sides.length ? sides.join(",") : null;
}

// What a question's own edit changed: the target, the value it had right
// after that question was saved, and (text only) whether the edit was a
// letter-case change.
export type ModelAnswerCriterion = { target: string; savedValue: unknown; caseOnly?: boolean };

// Real reported bug: each question's rule used to freeze the values present
// at the moment it was saved, so a later question that edited the same
// paragraph (Q3 capitalising paragraph six after Q1 bolded it, or a
// Find & Replace touching every paragraph) left the earlier rule expecting
// text the finished paper no longer had -- the Model Answer failed its own
// rules on all 13 questions of a real test. A question's saved edit now only
// decides WHICH targets it is graded on; the expected values are read from
// the finished Model Answer every time any question is saved, so the order the
// admin solved the paper in doesn't matter. The value at save time stays
// accepted too, so a student who did this question but skipped a later one
// that edits the same text isn't penalised for it, and a text check from a
// question that changed wording (not letter case) ignores case, so another
// question's Change Case doesn't cost it either.
export function modelAnswerRuleCriteria(finalDocument: unknown, criteria: ModelAnswerCriterion[]) {
  return criteria.flatMap((criterion) => {
    const finalValue = wordTargetValue(finalDocument, criterion.target);
    if (finalValue === undefined) return [];
    const isText = criterion.target.endsWith(".text");
    const alternatives = criterion.savedValue !== undefined && JSON.stringify(criterion.savedValue) !== JSON.stringify(finalValue) ? [criterion.savedValue] : [];
    // Which block this is among blocks of its own kind, so grading finds "the
    // 3rd body paragraph" in a student's document whether or not they added a
    // header (see the 202610151200 migration).
    const parts = criterion.target.split(".");
    const located = parts[0] === "blocks" && /^[0-9]+$/.test(parts[1] ?? "") ? locateBlock(finalDocument, Number(parts[1])) : null;
    return [{ target: criterion.target, expectedValue: finalValue, alternatives, ignoreCase: isText && !criterion.caseOnly, ...(located ?? {}) }];
  });
}

// A formatting question about a whole paragraph ("highlight the first paragraph's words", "make paragraph 2 bold")
// is saved by the diff as one criterion per RUN ("blocks.0.runs.37.highlight"). Which runs a paragraph is split
// into depends on how it was formatted (word by word, or the whole paragraph in one go), so such a rule is met
// only by a student who happened to split the paragraph exactly the same way, and a long paragraph can need more
// criteria than one rule may hold (300). When EVERY word of the paragraph (every run with a letter or digit) ends
// up with the same value of the field, the run criteria are replaced by one rule that says just that
// (migration 202610201200: {"rule":"words"}). Highlighting is "words only": when the model's spaces are NOT highlighted
// the rule requires that too (spaceProps), so highlighting the spaces as well does not earn the mark. Other formatting
// (bold, colour...) leaves the spaces unconstrained. Anything else (only some words formatted, different values)
// keeps its run criteria... unless the formatted runs are a word or phrase (see "Find and Replace" below).
//
// "Replace every 'rajasthan' with 'punjab' in 24 pt red" formats SOME runs only: the replaced words. Those runs are
// found by their position ("run 1, run 3, run 5 of paragraph 3 are 24 pt"), and which run number a word gets depends
// on how everything else in the paragraph was split by earlier work, so a student who did the same thing (even the
// same questions in a different order) was marked wrong. When the formatted runs are one word or phrase, and EVERY
// occurrence of it in the model answer has that same formatting, the run criteria are replaced by one rule per field
// that says just that (migration 202610201200: {"rule":"text","find":"punjab","props":{...}}): every occurrence of
// the word in the document has the formatting, wherever it is and however the runs are split.
const WORDS_ONLY_FIELDS = new Set(["highlight"]);
const RUN_CRITERION = /^blocks\.([0-9]+)\.runs\.[0-9]+\.([A-Za-z]+)$/;
const RUN_CRITERION_RUN = /^blocks\.[0-9]+\.runs\.([0-9]+)\.[A-Za-z]+$/;
export type ModelAnswerRuleCriterion = ReturnType<typeof modelAnswerRuleCriteria>[number] | { rule: "words"; kind: "header" | "footer" | "body"; place: number; props: Record<string, unknown[]>; spaceProps?: Record<string, unknown[]> } | { rule: "text"; kind: "header" | "footer" | "body"; find: string; wholeWord: true; minCount: number; props: Record<string, unknown[]> };

const isWordChar = (character: string | undefined) => character !== undefined && /[\p{L}\p{N}]/u.test(character);
// Where a whole word or phrase occurs in the paragraph (case-insensitively, a no-break space counting as a space), and
// the runs that cover each place: what the database's text rule looks at.
function phraseSpans(block: WordBlock, phrase: string): { runs: JsonRecord[] }[] {
  const runs = runsOf(block), lengths = runs.map((run) => runText(run).length);
  const joined = runs.map(runText).join("").replace(/\u00a0/g, " ").toLowerCase(), needle = phrase.toLowerCase();
  const found: { runs: JsonRecord[] }[] = [];
  for (let at = joined.indexOf(needle); at >= 0; at = joined.indexOf(needle, at + Math.max(1, needle.length))) {
    if (isWordChar(joined[at - 1]) || isWordChar(joined[at + needle.length])) continue;
    let start = 0;
    const covering = runs.filter((_, index) => { const from = start, to = start + lengths[index]; start = to; return lengths[index] > 0 && from < at + needle.length && at < to; });
    found.push({ runs: covering });
  }
  return found;
}
const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function formattedWordRules(finalDocument: unknown, criteria: ReturnType<typeof modelAnswerRuleCriteria>, skip: Set<string>): Map<string, ModelAnswerRuleCriterion> {
  type Entry = { criterion: ReturnType<typeof modelAnswerRuleCriteria>[number]; field: string; run: string; accepted: unknown[] };
  const phrases = new Map<string, { phrase: string; kind: "header" | "footer" | "body"; entries: Entry[] }>();
  const blocks = blocksOf(finalDocument);
  for (const criterion of criteria) {
    const match = /^blocks\.([0-9]+)\.runs\.([0-9]+)\.([A-Za-z]+)$/.exec(criterion.target);
    if (!match || match[3] === "text" || criterion.kind === undefined || skip.has(`${match[1]}.${match[3]}`)) continue;
    const block = blocks[Number(match[1])], run = block ? textRuns(block)[Number(match[2])] : undefined;
    if (!block || !run) continue;
    const phrase = runText(run).replace(/\u00a0/g, " ").trim();
    if (!phrase || phrase.length > 80 || !/[\p{L}\p{N}]/u.test(phrase) || /[\r\n\t]/.test(phrase)) continue;
    const key = `${criterion.kind}|${phrase.toLowerCase()}`, entry = phrases.get(key) ?? { phrase, kind: criterion.kind, entries: [] };
    entry.entries.push({ criterion, field: match[3], run: `${match[1]}.${match[2]}`, accepted: [criterion.expectedValue, ...criterion.alternatives] });
    phrases.set(key, entry);
  }
  const rules = new Map<string, ModelAnswerRuleCriterion>();
  for (const { phrase, kind, entries } of phrases.values()) {
    // Every changed run of the phrase must have been changed in the same way (the same fields, the same values)...
    const byRun = new Map<string, Entry[]>();
    for (const entry of entries) byRun.set(entry.run, [...(byRun.get(entry.run) ?? []), entry]);
    const signatures = [...byRun.values()].map((list) => JSON.stringify(list.map((entry) => [entry.field, entry.accepted]).sort((a, b) => String(a[0]).localeCompare(String(b[0])))));
    if (new Set(signatures).size !== 1) continue;
    const fields = new Map(entries.map((entry) => [entry.field, entry.accepted]));
    // ...and every occurrence of the phrase in the model answer must have that formatting too, or "every occurrence"
    // would be a rule the model answer itself fails.
    let total = 0, allFormatted = true;
    for (const block of blocks) {
      if (blockKind(block) !== kind) continue;
      for (const span of phraseSpans(block, phrase)) {
        total += 1;
        for (const [field, accepted] of fields) if (!span.runs.every((run) => accepted.some((value) => sameJson(value, normalizedRunField(run, field))))) allFormatted = false;
      }
    }
    if (!allFormatted || total < byRun.size) continue;
    for (const [field, accepted] of fields) {
      const values = accepted.filter((value, index, all) => all.findIndex((other) => sameJson(other, value)) === index).slice(0, 5);
      rules.set(`${kind}|${phrase.toLowerCase()}|${field}`, { rule: "text", kind, find: phrase, wholeWord: true, minCount: total, props: { [field]: values } });
    }
  }
  return rules;
}
export function compressRunCriteria(finalDocument: unknown, criteria: ReturnType<typeof modelAnswerRuleCriteria>): ModelAnswerRuleCriterion[] {
  const groups = new Map<string, ReturnType<typeof modelAnswerRuleCriteria>>();
  for (const criterion of criteria) {
    const match = RUN_CRITERION.exec(criterion.target);
    if (!match) continue;
    const key = `${match[1]}.${match[2]}`;
    groups.set(key, [...(groups.get(key) ?? []), criterion]);
  }
  const compressed = new Map<string, ModelAnswerRuleCriterion>();
  for (const [key, items] of groups) {
    const [blockIndex, field] = key.split(".");
    const block = blocksOf(finalDocument)[Number(blockIndex)];
    if (!block || items[0].kind === undefined || items[0].place === undefined) continue;
    const wordRuns = textRuns(block).filter((run) => /[\p{L}\p{N}]/u.test(runText(run)));
    const values = new Set(wordRuns.map((run) => JSON.stringify(normalizedRunField(run, field))));
    if (!wordRuns.length || values.size !== 1) continue;
    // The value an earlier question saved stays accepted too (see modelAnswerRuleCriteria), as in the run criteria.
    const accepted = [normalizedRunField(wordRuns[0], field), ...items.flatMap((item) => item.alternatives)].filter((value, index, all) => all.findIndex((other) => JSON.stringify(other) === JSON.stringify(value)) === index).slice(0, 5);
    // Every run holding a space (the database applies spaceProps to any run with a space in it), when they all agree
    // with each other and differ from the words.
    let spaceProps: Record<string, unknown[]> | undefined;
    if (WORDS_ONLY_FIELDS.has(field)) {
      const spaceValues = new Set(runsOf(block).filter((run) => /[\s\u00a0]/.test(runText(run))).map((run) => JSON.stringify(normalizedRunField(run, field))));
      if (spaceValues.size === 1 && !values.has([...spaceValues][0])) spaceProps = { [field]: [JSON.parse([...spaceValues][0])] };
    }
    compressed.set(key, { rule: "words", kind: items[0].kind, place: items[0].place, props: { [field]: accepted }, ...(spaceProps ? { spaceProps } : {}) });
  }
  const wordRules = formattedWordRules(finalDocument, criteria, new Set(compressed.keys()));
  const out: ModelAnswerRuleCriterion[] = [], placed = new Set<string>();
  for (const criterion of criteria) {
    const match = RUN_CRITERION.exec(criterion.target), key = match ? `${match[1]}.${match[2]}` : "";
    const rule = compressed.get(key);
    if (rule) { if (!placed.has(key)) { placed.add(key); out.push(rule); } continue; }
    // A run criterion that is one formatted word or phrase: one text rule for the field instead of one per run.
    const run = match && match[2] !== "text" && criterion.kind !== undefined ? textRuns(blocksOf(finalDocument)[Number(match[1])] ?? {})[Number(RUN_CRITERION_RUN.exec(criterion.target)?.[1])] : undefined;
    const phrase = run ? runText(run).replace(/\u00a0/g, " ").trim().toLowerCase() : "", wordKey = match && criterion.kind ? `${criterion.kind}|${phrase}|${match[2]}` : "";
    const wordRule = wordKey ? wordRules.get(wordKey) : undefined;
    if (wordRule) { if (!placed.has(wordKey)) { placed.add(wordKey); out.push(wordRule); } continue; }
    out.push(criterion);
  }
  return out;
}

function locateBlock(document: unknown, index: number): { kind: "header" | "footer" | "body"; place: number } | null {
  const blocks = blocksOf(document);
  const block = blocks[index];
  if (!block) return null;
  const kind = blockKind(block);
  return { kind, place: blocks.slice(0, index).filter((item) => blockKind(item) === kind).length };
}

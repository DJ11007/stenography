import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HATCH_PATTERNS, SHADING_PATTERN_ATTR, hatchBackground, isHatchPattern } from "../lib/word-shading-patterns.ts";
import { validateWordEditorDocument } from "../lib/word-editor-document.ts";

// Owner, 14 Dec 2026: Shading > Patterns > Style has Word 2013's Dk / Lt line patterns, and Apply to: Text shades the
// characters only.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const dialogs = read("components/word-efficiency/word-2013-dialogs.tsx");
const editor = read("app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx");
const migration = read("supabase/migrations/202612141100_word_shading_line_patterns.sql");

test("the pattern list ends with Word 2013's twelve Dk / Lt line patterns, in Word's order", () => {
  assert.deepEqual(HATCH_PATTERNS.map(item => item.label), ["Dk Horizontal", "Dk Vertical", "Dk Dwn Diagonal", "Dk Up Diagonal", "Dk Grid", "Dk Trellis", "Lt Horizontal", "Lt Vertical", "Lt Dwn Diagonal", "Lt Up Diagonal", "Lt Grid", "Lt Trellis"]);
  assert.match(dialogs, /\.\.\.HATCH_PATTERNS\.map\(item => \(\{ id: item\.id, label: item\.label, strength: item\.strength \}\)\)/);
  assert.ok(isHatchPattern("ltTrellis") && !isHatchPattern("30") && !isHatchPattern("clear"));
});

test("a line pattern is drawn over the fill and saved as attrs.shadingPattern", () => {
  assert.match(hatchBackground("dkGrid", "ED7D31", null), /repeating-linear-gradient\(0deg, #ED7D31 0 2px.*repeating-linear-gradient\(90deg.*linear-gradient\(#FFFFFF, #FFFFFF\)$/);
  assert.match(hatchBackground("ltTrellis", "4472C4", "FFF2CC"), /45deg, #4472C4 0 1px.*-45deg.*#FFF2CC/);
  for (const ok of ["ltTrellis:4472C4:none", "dkHorizontal:ED7D31:FFF2CC"]) assert.match(ok, SHADING_PATTERN_ATTR);
  for (const bad of ["dkHorizontal:ed7d31:none", "zz:000000:none", "dkHorizontal:ED7D31"]) assert.doesNotMatch(bad, SHADING_PATTERN_ATTR);
  const run = { text: "x", bold: false, italic: false, underline: false, strike: false, superscript: false, subscript: false, fontFamily: null, fontSize: null, color: null, highlight: "FFE699", doubleStrike: false, href: null, bookmark: null, field: null };
  const doc = shadingPattern => ({ schemaVersion: "2", savedAt: "2026-12-14T00:00:00Z", operations: [], pageLayout: { padding: null, maxWidth: null, aspectRatio: null, columnCount: null, backgroundColor: null, border: null, watermark: null }, blocks: [{ id: "b1", type: "paragraph", alignment: "left", attrs: { shadingPattern }, runs: [run] }] });
  assert.doesNotThrow(() => validateWordEditorDocument(doc("dkVertical:000000:none")));
  assert.throws(() => validateWordEditorDocument(doc("bad")), /Invalid shading pattern/);
  assert.match(editor, /if\(typeof source\.shadingPattern==="string"\)attrs\.shadingPattern=source\.shadingPattern;/);
  assert.match(editor, /setBlockShadingPattern\(html,block\.attrs\.shadingPattern\)/);
  assert.match(migration, /\^\(dk\|lt\)\(Horizontal\|Vertical\|DownDiagonal\|UpDiagonal\|Grid\|Trellis\)/);
});

test("Shading > Apply to: Text shades the selected text (the runs' highlight), not the paragraph", () => {
  assert.match(editor, /if\(values\.shadingApplyTo==="text"\)\{applyPageBorder\(values\);setDialog\(null\);shadeText\(blocks,shade\);return\}/);
  assert.match(editor, /applyRunStyles\(\{backgroundColor:shade\?`#\$\{shade\}`:"transparent"\}\)/);
  // HOME > Shading replaces a line pattern instead of leaving its lines over the new colour.
  assert.match(editor, /block\.style\.backgroundColor=color==="transparent"\?"":color;setBlockShadingPattern\(block,null\)/);
});

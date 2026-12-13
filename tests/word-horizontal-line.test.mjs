import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DEFAULT_HORIZONTAL_LINE, horizontalLineAttrs, parseHorizontalLineAttrs } from "../lib/word-horizontal-line.ts";

// HOME > Borders > Horizontal Line and its Format Horizontal Line dialog (double-click the line), as in Word 2013
// (owner, 13 Dec 2026, for Word Test 25).
const editor = readFileSync(new URL("../app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx", import.meta.url), "utf8");
const dialogs = readFileSync(new URL("../components/word-efficiency/word-2013-dialogs.tsx", import.meta.url), "utf8");
const document = readFileSync(new URL("../lib/word-editor-document.ts", import.meta.url), "utf8");

test("a new horizontal line is Word's default: 100%, 1.5 pt, shaded grey, centred", () => {
  assert.deepEqual(horizontalLineAttrs(DEFAULT_HORIZONTAL_LINE), { horizontalLine: "true", ruleWidth: "100%", ruleHeight: "1.5pt", ruleColor: "shaded", ruleAlign: "center" });
});

test("the dialog's settings are saved as plain strings and come back the same", () => {
  const red = { width: 50, unit: "percent", height: 3, solid: true, color: "ff0000", align: "right" };
  const saved = horizontalLineAttrs(red);
  assert.deepEqual(saved, { horizontalLine: "true", ruleWidth: "50%", ruleHeight: "3pt", ruleColor: "FF0000", ruleAlign: "right" });
  assert.deepEqual(parseHorizontalLineAttrs(saved), { ...red, color: "FF0000" });
  assert.equal(horizontalLineAttrs({ ...red, unit: "inches", width: 4.5 }).ruleWidth, "4.5in");
  assert.equal(parseHorizontalLineAttrs({ border: "x" }), null);
});

test("the editor inserts the line, opens Format Horizontal Line on double-click, saves and reloads it", () => {
  assert.match(editor, /anchor\.after\(line\);applyHorizontalLine\(line,DEFAULT_HORIZONTAL_LINE\);changed\(\)/);
  assert.match(editor, /closest\('\[data-horizontal-line="true"\]'\)[^;]*;if\(ruled&&editor\.current\.contains\(ruled\)&&ruled\.querySelector\("\[data-hl-bar\]"\)\)\{event\.preventDefault\(\);openHorizontalLine\(ruled\);return\}/);
  assert.match(editor, /dialog\.kind==="horizontalLine"&&<HorizontalLineDialog2013 values=\{dialog\.values\} onSubmit=\{onHorizontalLine\}\/>/);
  assert.match(editor, /Object\.assign\(attrs,horizontalLineAttrs\(readHorizontalLine\(element as HTMLElement\)\)\)/);
  assert.match(editor, /const ruled=parseHorizontalLineAttrs\(block\.attrs\);if\(ruled\)applyHorizontalLine\(html,ruled\)/);
  assert.match(document, /"horizontalLine", "ruleWidth", "ruleHeight", "ruleColor", "ruleAlign"/);
});

test("the dialog has Word's fields: Width + Measure in, Height, Use solid color (no shade), Left/Center/Right", () => {
  for (const text of ['title="Format Horizontal Line"', 'label: "Horizontal Line"', "<u>M</u>easure in:", '<option value="percent">Percent</option><option value="inches">Inches</option>', "<u>U</u>se solid color (no shade)", '["left", "Left"], ["center", "Center"], ["right", "Right"]'])
    assert.ok(dialogs.includes(text), text);
});

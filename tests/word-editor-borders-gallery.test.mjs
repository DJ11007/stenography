import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("the Borders gallery offers the real Word option set (per-side, All, Outside, None) plus a Horizontal Line action, not just a two-option toggle", async () => {
  const ribbon = await read("components/word-efficiency/word-editor-ribbon.tsx");
  assert.match(ribbon, /if\(option\.id==="borders"\)return <BordersMenu option=\{option\} preview=\{preview\} onPick=\{value=>onValueCommand\?\.\("borders",value\)\}\/>;/);
  for (const label of ["Bottom Border","Top Border","Left Border","Right Border","No Border","All Borders","Outside Borders","Inside Borders","Inside Horizontal Border","Inside Vertical Border","Diagonal Down Border","Diagonal Up Border","Horizontal Line","Draw Table","View Gridlines","Borders and Shading..."]) assert.ok(ribbon.includes(`label:"${label}"`), label);
});

test("applying a per-side border clears the other sides first (so switching from Top to Left doesn't leave a stray top border), and Horizontal Line inserts its own line instead of being treated as a border side", async () => {
  const editor = await read("app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx");
  assert.match(editor, /function applyBorderStyle\(html:HTMLElement,kind:string\)\{html\.style\.borderTop=html\.style\.borderRight=html\.style\.borderBottom=html\.style\.borderLeft=html\.style\.border="";/);
  assert.match(editor, /if\(id==="borders"\)\{if\(value==="horizontal-line"\)\{insertHorizontalLine\(\);return\}/);
  // An <hr> is saved as a page break, so the line is its own paragraph (9 Dec 2026); since 13 Dec it holds a bar with
  // Word's Format Horizontal Line settings (tests/word-horizontal-line.test.mjs).
  // Since 15 Dec 2026 it goes where the cursor is (before / after / splitting the paragraph / in an empty one), as in Word.
  assert.match(editor, /if\(where==="before"\)anchor\.before\(line\);else if\(where==="replace"\)anchor\.replaceWith\(line\);else anchor\.after\(line\);applyHorizontalLine\(line,DEFAULT_HORIZONTAL_LINE\)/);
  assert.match(editor, /where=!hasBefore&&!hasAfter\?"replace":!hasBefore\?"before":!hasAfter\?"after":"split";/);
  assert.match(editor, /if\(where==="split"\)\{tail=block\.cloneNode\(false\)as HTMLElement;tail\.append\(after\.extractContents\(\)\);block\.after\(tail\)\}/);
});

test("a saved border (per-side keyword or legacy raw CSS) round-trips: makeBlock captures it from the dataset marker, renderSnapshot restores the correct sides and re-attaches the marker", async () => {
  const editor = await read("app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx");
  assert.match(editor, /if\(html\?\.dataset\.borderKind\)attrs\.border=html\.dataset\.borderKind;/);
  assert.match(editor, /if\(typeof block\.attrs\.border==="string"\)\{applyBorderStyle\(html,block\.attrs\.border\);if\(isBorderSideKind\(block\.attrs\.border\)\|\|PARAGRAPH_SHADOW\.test\(block\.attrs\.border\)\)html\.dataset\.borderKind=block\.attrs\.border\}/);
});

test("border values remain plain, length-bounded strings, so this change needed no schema or capability migration on either the client or Postgres validator", async () => {
  const clientValidator = await read("lib/word-editor-document.ts");
  assert.match(clientValidator, /if \(\["lineNumbers", "dropCap", "dropCapMargin"\]\.includes\(key\) && typeof item !== "boolean"\)/);
  assert.doesNotMatch(clientValidator, /"top"|"bottom"|"outside"/); // no new enum was added for border -- it stays a free-form bounded string
});

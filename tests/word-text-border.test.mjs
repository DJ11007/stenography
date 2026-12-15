import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { TEXT_BORDER_ATTR, isTextBorder, textBorderValue } from "../lib/word-text-border.ts";
import { validateWordEditorDocument } from "../lib/word-editor-document.ts";

// Owner, 15 Dec 2026: Borders and Shading > Borders > Apply to: Text boxes the selected characters only, as Word does.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const dialogs = read("components/word-efficiency/word-2013-dialogs.tsx");
const editor = read("app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx");
const migration = read("supabase/migrations/202612151000_word_text_border.sql");

test("the text border value is style, pixels, colour and an optional shadow", () => {
  assert.equal(textBorderValue("solid", 2, "#ed7d31", true), "solid:2:ED7D31:shadow");
  assert.equal(textBorderValue("double", 3, "000000", false), "double:3:000000");
  for (const ok of ["solid:1:000000", "dashed:19:4472C4:shadow"]) assert.ok(isTextBorder(ok));
  for (const bad of ["solid:0:000000", "wave:1:000000", "solid:1:red", "solid:1:000000:glow"]) assert.ok(!isTextBorder(bad));
  const migrationRegex = new RegExp(/'(\^\(solid[^']+)'/.exec(migration)[1]);
  for (const value of ["solid:1:000000", "double:3:ED7D31:shadow", "solid:20:000000", "solid:1:ed7d31"]) assert.equal(migrationRegex.test(value), TEXT_BORDER_ATTR.test(value), value);
});

test("a run's textBorder is checked when the answer is saved", () => {
  const run = textBorder => ({ text: "x", bold: false, italic: false, underline: false, strike: false, superscript: false, subscript: false, fontFamily: null, fontSize: null, color: null, highlight: null, doubleStrike: false, href: null, bookmark: null, field: null, ...(textBorder === undefined ? {} : { textBorder }) });
  const doc = textBorder => ({ schemaVersion: "2", savedAt: "2026-12-15T00:00:00Z", operations: [], pageLayout: { padding: null, maxWidth: null, aspectRatio: null, columnCount: null, backgroundColor: null, border: null, watermark: null }, blocks: [{ id: "b1", type: "paragraph", alignment: "left", attrs: {}, runs: [run(textBorder)] }] });
  assert.doesNotThrow(() => validateWordEditorDocument(doc("solid:1:000000:shadow")));
  assert.doesNotThrow(() => validateWordEditorDocument(doc(undefined)));
  assert.throws(() => validateWordEditorDocument(doc("solid:1:red")), /Invalid text border/);
});

test("Apply to: Text borders the characters, saves and restores them, and the dialog keeps to Box / Shadow", () => {
  assert.match(editor, /if\(values\.applyTo==="text"\)borderText\(blocks,values\.setting==="none"\?null:textBorderValue\(values\.style,px,values\.color,values\.setting==="shadow"\)\);\s*else blocks\.forEach/);
  assert.match(editor, /for\(const span of wrapped\.spans\)\{clearTextBorder\(span\);if\(value\)setTextBorder\(span,value\)\}/);
  assert.match(editor, /\.\.\.\(textBorderOf\(own\)\?\{textBorder:textBorderOf\(own\)\}:\{\}\)/);
  assert.match(editor, /if\(isTextBorder\(border\)\)setTextBorder\(span,border\)/);
  assert.match(editor, /\.\.\.lastLineValues\(\),\.\.\.savedTextBorder\(\)\}\};/);
  assert.match(dialogs, /current\.applyTo === "text" \? current :/);
  assert.match(dialogs, /applyTo === "text" && \(values\.setting === "custom" \|\| values\.setting === "3d"\) \? \{ applyTo, setting: "box", edges: boxEdges \}/);
  assert.match(migration, /assert_word_efficiency_document_schema_before_text_border/);
  assert.match(migration, /assert_word_efficiency_underline_styles_before_text_border/);
});

test("the dialog previews show Apply to: Text as Word does", () => {
  // Borders: each text line is boxed (with the shadow) and the side buttons are greyed; Shading: each line is shaded
  // on its own for Text, one block for Paragraph (15 Dec 2026).
  assert.match(dialogs, /values\.applyTo === "text"\s*\/\/[^\n]*\n\s*\? <div data-text-preview="true">/);
  assert.match(dialogs, /className="w13-text-box" style=\{\{ width: index === 3 \? "52%" : "100%", border: cssLine\(values\.style, values\.width, values\.color\), boxShadow: values\.setting === "shadow"/);
  assert.match(dialogs, /edgeButton\(values\.edges\[key\], \(\) => toggle\(key\), drawing, name, values\.applyTo === "text"\)/);
  assert.match(dialogs, /if \(values\.shadingApplyTo === "text"\) return Array\.from\(\{ length: 9 \}, \(_, index\) => index > 1 && index < 7 \? <span key=\{index\} data-shade-text="true"/);
  assert.match(dialogs, /data-shade-paragraph="true"/);
});

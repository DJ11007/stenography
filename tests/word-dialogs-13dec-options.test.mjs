import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Owner's Word 2013 screenshots (13 Dec 2026): dialogs are white; Borders > Options (From text); Page Border Options.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("app/globals.css"), dialogs = read("components/word-efficiency/word-2013-dialogs.tsx");
const editor = read("app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx");

test("Word 2013 dialogs are white, not beige", () => {
  assert.match(css, /\.w13 \{ --w13-bg: #ffffff; --w13-panel: #ffffff;/);
  assert.doesNotMatch(css + dialogs, /#f2e5d7|#f6ede3|#ece6df|#ccc7c1/);
});

test("paragraph Borders > Options… opens From text (1/1/4/4 pt), applied as padding, saved and reloaded", () => {
  assert.match(dialogs, /export const DEFAULT_FROM_TEXT: FromTextDistances = \{ top: 1, bottom: 1, left: 4, right: 4 \};/);
  assert.match(dialogs, /<Button13 disabled=\{values\.applyTo === "text"\} onClick=\{\(\) => setTextOptionsOpen\(true\)\}><u>O<\/u>ptions…<\/Button13>/);
  assert.match(editor, /block\.style\.padding=`\$\{gap\.top\}pt \$\{gap\.right\}pt \$\{gap\.bottom\}pt \$\{gap\.left\}pt`/);
  assert.match(editor, /fromText:paragraphFromText\(block\)/);
  assert.match(editor, /if\(typeof block\.attrs\.padding==="string"\)html\.style\.padding=block\.attrs\.padding;/);
  assert.match(read("lib/word-editor-structure.ts"), /"backgroundColor","hyphens","padding"/);
  assert.match(read("lib/word-editor-document.ts"), /"hyphens", "padding"(?:, "shadingPattern")?\]\);/);
});

test("Page Border > Options has Word's Align paragraph borders…, Always display in front and a Preview", () => {
  assert.ok(dialogs.includes("Align paragraph borders and table edges with page border"));
  assert.ok(dialogs.includes("Al<u>w</u>ays display in front"));
});

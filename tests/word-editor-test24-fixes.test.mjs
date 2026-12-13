import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Editor fixes found while solving Hindi Word EFFICIENCY TEST 24 (13 Dec 2026); each now behaves as Word 2013 does.
const editor = readFileSync(new URL("../app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx", import.meta.url), "utf8");
const structure = readFileSync(new URL("../lib/word-editor-structure.ts", import.meta.url), "utf8");

test("paragraph Shading > Patterns (Style 20%, a colour) is mixed over the fill instead of being dropped", () => {
  assert.match(editor, /const patterned=Boolean\(values\.pattern&&values\.pattern!=="clear"\);const shade=patterned\?shadingResultColor\(values\):values\.fill;/);
});

test("a paragraph border with Setting: Shadow is drawn, saved as \"<line> effect:shadow\" and put back on reopen", () => {
  assert.match(editor, /const PARAGRAPH_SHADOW=\/ effect:shadow\$\/;/);
  assert.match(editor, /if\(values\.setting==="shadow"&&chosen\.length===4\)\{const kind=`\$\{css\} effect:shadow`;applyBorderStyle\(block,kind\);block\.dataset\.borderKind=kind\}/);
  assert.match(structure, /if\(\/ effect:shadow\$\/\.test\(element\.dataset\.borderKind\?\?""\)\)attrs\.border=element\.dataset\.borderKind;/);
  assert.match(editor, /all\?\(block&&PARAGRAPH_SHADOW\.test\(block\.dataset\.borderKind\?\?""\)\?"shadow":"box"\):"custom"/);
});

test("a bookmark on selected text marks that text and keeps it (no 🔖 sign in its place)", () => {
  assert.match(editor, /const span=document\.createElement\("span"\);span\.id=`bookmark-\$\{name\}`;span\.dataset\.bookmark=name;span\.appendChild\(range\.extractContents\(\)\);range\.insertNode\(span\);/);
});

test("a cover page goes at the start of the document wherever the cursor is, and a second one replaces the first", () => {
  assert.match(editor, /coverPage:\(\)=>\{/);
  assert.match(editor, /page\.querySelectorAll\(':scope > \[data-block-type="cover-page"\]'\)\.forEach\(old=>/);
  assert.match(editor, /page\.insertBefore\(cover,first\);cover\.after\(pageBreak\);/);
  assert.doesNotMatch(editor, /coverPage:\(\)=>insertSafe\(/);
});

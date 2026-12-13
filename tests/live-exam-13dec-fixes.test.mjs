// Owner, 13 Dec 2026 (Live Exam 28 feedback): Word paragraph selection in a bullet, answer copies with Full Screen and
// the Excel header/footer, old live exams in a drop-down, Excel Alt+; (visible cells only) and a bare Alt.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const word = read("app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx");
const sheet = read("app/typing/excel-efficiency/[language]/[testId]/workspace/rich-sheet-editor.tsx");
const excelCopy = read("app/typing/excel-efficiency/results/[attemptId]/document/answer-review.tsx");
const wordCopy = read("app/typing/word-efficiency/results/[attemptId]/document/answer-review.tsx");
const liveList = read("app/live-exam/page.tsx");

test("Word: a margin double-click beside a bullet selects that item, and every triple-click the whole paragraph", () => {
  assert.match(word, /const item=anchor\?\.closest\("li"\);/);
  assert.doesNotMatch(word, /if \(!block\?\.querySelector\("\[data-page-split\]"\)\) return;/);
});

test("answer copies have a Full Screen button; the Excel copy lists its header and footer", () => {
  for (const copy of [excelCopy, wordCopy]) assert.match(copy, /<FullScreenButton isFull=\{full\.isFull\} onToggle=\{full\.toggle\}/);
  assert.match(excelCopy, /<HeaderFooterStrip document=\{document \?\? original\} \/>/);
  assert.ok(excelCopy.includes('[/&\\[Date\\]/gi, "[Current Date]"]'));
});

test("old live exams are in one drop-down", () => {
  assert.match(liveList, /<OldExamPicker options=/);
  assert.doesNotMatch(liveList, />Ended<\/h2>/);
});

test("Excel: Alt+; selects visible cells only, and a bare Alt stays in the sheet", () => {
  assert.match(sheet, /if \(key === "Alt"\) \{ event\.preventDefault\(\); return; \}/);
  assert.match(sheet, /event\.altKey && !ctrl && \(key === ";" \|\| event\.code === "Semicolon"\)\) \{ event\.preventDefault\(\); selectVisibleCells\(\); return; \}/);
  assert.match(sheet, /if \(choice === "visible"\) \{ selectVisibleCells\(\); return; \}/);
});

test("Excel header/footer boxes are labelled Left / Center / Right section while editing", () => {
  const view = read("app/typing/excel-efficiency/[language]/[testId]/workspace/excel-header-footer-view.tsx");
  assert.match(view, /side === "left" \? "Left section" : side === "center" \? "Center section" : "Right section"/);
});

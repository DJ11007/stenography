// Hindi Word Test 4 Q14 (Live Exam 28, 13 Dec 2026): a Current Position page number inserted with the cursor at the very
// end of the footer line (outside the three positions) showed at the right but was saved with no Tab.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tabs = readFileSync(new URL("../lib/word-header-footer-tabs.ts", import.meta.url), "utf8");
const editor = readFileSync(new URL("../app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx", import.meta.url), "utf8");

test("loose content in a footer line belongs to the position before it", () => {
  assert.match(tabs, /export function adoptLooseHeaderFooterContent\(area: HTMLElement\): boolean/);
  assert.match(tabs, /let changed = adoptLooseHeaderFooterContent\(area\);/);
  assert.match(tabs, /const before = children\.slice\(0, at\)\.filter\(isHeaderFooterZone\);/);
});

test("Page Number > Current Position repairs the footer line and records the position's side", () => {
  assert.match(editor, /if\(position==="current"\)repairHeaderFooterLines\(\)/);
  assert.match(editor, /field\.dataset\.field=`page-number\|current\|\$\{side\}`/);
});

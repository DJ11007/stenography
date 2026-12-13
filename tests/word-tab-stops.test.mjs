import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { TAB_STOPS_PATTERN, formatTabStops, parseTabPosition, parseTabStops } from "../lib/word-tab-stops.ts";

// Paragraph > Tabs… and the Tab key, as in Word 2013 (owner's screenshots, 13 Dec 2026).
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const editor = read("app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx");
const dialogs = read("components/word-efficiency/word-2013-dialogs.tsx");

test("tab stops are saved compactly and read back in position order", () => {
  const stops = [{ position: 8, align: "right", leader: 2 }, { position: 2.5, align: "left", leader: 1 }, { position: 12.25, align: "bar", leader: 1 }];
  const saved = formatTabStops(stops);
  assert.equal(saved, "2.5:l1,8:r2,12.25:b1");
  assert.ok(TAB_STOPS_PATTERN.test(saved));
  assert.deepEqual(parseTabStops(saved).map(stop => stop.position), [2.5, 8, 12.25]);
  assert.deepEqual(parseTabStops("8:r2")[0], { position: 8, align: "right", leader: 2 });
  assert.deepEqual(parseTabStops("junk"), []);
});

test("the Tab stop position box reads cm (default), mm, inches and points like Word", () => {
  assert.equal(parseTabPosition("8"), 8);
  assert.equal(parseTabPosition("2.5 cm"), 2.5);
  assert.equal(parseTabPosition("25mm"), 2.5);
  assert.equal(parseTabPosition('1"'), 2.54);
  assert.equal(parseTabPosition("72 pt"), 2.54);
  assert.equal(parseTabPosition("abc"), null);
});

test("the Tabs dialog has Word's fields and the Paragraph dialog's Tabs… opens it", () => {
  for (const text of ['title="Tabs"', "<u>T</u>ab stop position:", "Def<u>a</u>ult tab stops:", "Tab stops to be cleared:", "<u>D</u>ecimal", "<u>B</u>ar", "<u>2</u> .......", "<u>4</u> ____", "Clear <u>A</u>ll"])
    assert.ok(dialogs.includes(text), text);
  assert.match(dialogs, /<Button13 disabled=\{!onTabs\} onClick=\{\(\) => onTabs\?\.\(values\)\}><u>T<\/u>abs…<\/Button13>/);
  assert.match(editor, /onTabs=\{values=>\{onParagraph\(\{\.\.\.values,kind:"paragraph"\}\);onOpenTabs\(\)\}\}/);
});

test("the Tab key types a tab in body text, tabs are laid out to their stops, and tabs and stops are saved", () => {
  assert.match(editor, /\|\|\(!event\.shiftKey&&insertTabCharacter\(\)\)\)\)\{event\.preventDefault\(\);return\}/);
  assert.match(editor, /layoutTabStops\(el,zoomScale\|\|1\);paginatePages\(/);
  assert.match(editor, /parent!\.classList\.contains\("word-tab"\)/);
  assert.match(editor, /attrs\.tabStops=\(element as HTMLElement\)\.dataset\.tabStops/);
  assert.match(editor, /html\.dataset\.tabStops=block\.attrs\.tabStops/);
  assert.match(editor, /defaultTabStop:`\$\{editor\.dataset\.defaultTabStop\}cm`/);
});

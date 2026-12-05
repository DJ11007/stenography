// A1 (5 Dec 2026): boards that give a fixed-length passage and mark only those words, besides RSMSSB LDC / DEO --
// Patna High Court (400 English / 300 Hindi, official notice), Jharkhand High Court (200 in 5 min / 300 in 10 min),
// Supreme Court JCA (350 English) and Allahabad High Court RO/ARO (500 English in 20 min).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXAM_CATEGORY_PRESETS, boardPassageWordLimit } from "../lib/typing-curriculum.ts";
import { examCategoryPresetId } from "../lib/exam-categories.ts";

const presetFor = (slug, language) => EXAM_CATEGORY_PRESETS.find((preset) => preset.id === examCategoryPresetId(slug, language));
const words = (text) => text.trim().split(/\s+/u).length;

for (const [slug, language, limit] of [
  ["patna-hc-computer-operator", "English", 400], ["patna-hc-computer-operator", "Hindi", 300],
  ["jharkhand-hc-assistant", "English", 200], ["jharkhand-hc-assistant", "Hindi", 300],
  ["supreme-court-jca", "English", 350], ["allahabad-hc-ro-aro", "English", 500],
  ["rajasthan-ldc", "English", 500], ["rajasthan-ldc", "Hindi", 400], ["rajasthan-deo", "Hindi", 1250],
]) {
  test(`${slug} ${language}: a fixed ${limit}-word passage`, () => {
    const preset = presetFor(slug, language);
    assert.ok(preset, "preset exists");
    assert.equal(boardPassageWordLimit(preset), limit);
    assert.equal(words(preset.passage), limit);
  });
}

test("a language a board does not fix keeps the usual passage, and other boards have no limit", () => {
  assert.equal(boardPassageWordLimit(presetFor("supreme-court-jca", "Hindi")), undefined);
  assert.equal(boardPassageWordLimit(presetFor("ssc-chsl", "English")), undefined);
  assert.equal(boardPassageWordLimit(presetFor("rrb-ntpc", "Hindi")), undefined);
});

test("stenography never takes a typing board's limit", () => {
  assert.equal(boardPassageWordLimit({ category: "stenography", passageWordLimit: 300 }), undefined);
});

test("admin tests take the limit of the category they are attempted under", () => {
  const source = readFileSync(new URL("../lib/admin-tests.ts", import.meta.url), "utf8");
  assert.match(source, /passageWordLimit: effectiveCategory\?\.passageWordLimit\?\.\[version\.language === "Hindi" \? "Hindi" : "English"\]/);
});

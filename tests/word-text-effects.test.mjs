import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { GLOW_PRESETS, REFLECTION_PRESETS, SHADOW_PRESETS, TEXT_EFFECT_PATTERNS, formatThreeD, parseThreeD, textEffectsCss, textEffectsFromRun } from "../lib/word-text-effects.ts";

// Font > Text Effects… > Format Text Effects, as in Word 2013 (owner's screenshots, 13 Dec 2026).
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const dialogs = read("components/word-efficiency/word-2013-dialogs.tsx");
const editor = read("app/typing/word-efficiency/[language]/[testId]/workspace/rich-document-editor.tsx");
const migration = read("supabase/migrations/202612132200_word_text_effects.sql");

test("every preset is a value the saved-answer check accepts", () => {
  for (const preset of SHADOW_PRESETS) if (preset.value) assert.ok(TEXT_EFFECT_PATTERNS.shadow.test(preset.value), preset.label);
  for (const preset of REFLECTION_PRESETS) if (preset.value) assert.ok(TEXT_EFFECT_PATTERNS.reflection.test(preset.value), preset.label);
  for (const preset of GLOW_PRESETS) if (preset.value) assert.ok(TEXT_EFFECT_PATTERNS.glow.test(preset.value), preset.label);
  assert.equal(GLOW_PRESETS.length, 25);
  assert.ok(TEXT_EFFECT_PATTERNS.fill.test("gradient:5B9BD5") && TEXT_EFFECT_PATTERNS.fill.test("solid:FF0000:40") && TEXT_EFFECT_PATTERNS.fill.test("none"));
  assert.ok(TEXT_EFFECT_PATTERNS.line.test("solid:FF0000:0:1.5") && TEXT_EFFECT_PATTERNS.line.test("gradient:000000:0.75"));
  assert.ok(!TEXT_EFFECT_PATTERNS.glow.test("red:8:60"));
});

test("3-D format round-trips, and the plain default saves nothing", () => {
  const three = { ...parseThreeD(null), top: "circle", topWidth: 6, topHeight: 6, depth: 4, material: "metal" };
  const saved = formatThreeD(three);
  assert.equal(saved, "circle:6:6|none:0:0|000000:4|000000:0|metal");
  assert.ok(TEXT_EFFECT_PATTERNS.threeD.test(saved));
  assert.deepEqual(parseThreeD(saved), three);
  assert.equal(formatThreeD(parseThreeD(null)), null);
});

test("the effects are drawn: gradient fill, outline width, shadow/glow behind the text, reflection", () => {
  const css = textEffectsCss({ fill: "gradient:5B9BD5", line: "solid:FF0000:0:1.5", shadow: "000000:60:100:4:45:3", reflection: "55:55:0.5:0", glow: "ED7D31:8:60", threeD: null });
  assert.match(css.backgroundImage, /linear-gradient/);
  assert.equal(css.webkitTextFillColor, "transparent");
  assert.equal(css.webkitTextStroke, "2.00px rgba(255, 0, 0, 1.00)");
  assert.match(css.filter, /^drop-shadow\(0 0 [\d.]+px rgba\(237, 125, 49, 0.40\)\)( drop-shadow\(0 0 [\d.]+px rgba\(237, 125, 49, 0.40\)\)){3} drop-shadow\(2.8px 2.8px 2.7px rgba\(0, 0, 0, 0.40\)\)$/);
  assert.match(css.webkitBoxReflect, /^below 0.0px linear-gradient/);
  assert.deepEqual(textEffectsFromRun({ textGlow: "ED7D31:8:60", textShadow: "bad" }), { fill: null, line: null, shadow: null, reflection: null, glow: "ED7D31:8:60", threeD: null });
});

test("Format Text Effects has Word's two pages and sections, Soft Edges greyed, and opens from Font > Text Effects…", () => {
  for (const text of ['title="Format Text Effects"', '"TEXT FILL"', '"TEXT OUTLINE"', '"SHADOW"', '"REFLECTION"', '"GLOW"', '"SOFT EDGES"', '"3-D FORMAT"', "<u>N</u>o fill", "<u>S</u>olid fill", "<u>G</u>radient fill", "<u>N</u>o line", "<u>G</u>radient line", "<u>T</u>op bevel", "<u>B</u>ottom bevel", "<u>M</u>aterial", "<u>R</u>eset", 'aria-label="Soft edges presets"'])
    assert.ok(dialogs.includes(text), text);
  assert.match(dialogs, /<select className="w13-select" disabled aria-label="Soft edges presets"/);
  assert.match(dialogs, /<Button13 onClick=\{\(\) => setEffectsOpen\(true\)\}>Text <u>E<\/u>ffects…<\/Button13>/);
  // The classic Outline (No fill + Solid line) and Emboss stay the old flags so earlier papers mark the same.
  assert.match(dialogs, /const outline = next\.fill === "none" && lineKind === "solid"/);
});

test("the editor applies, saves and reloads the effects, and the migration checks both run-key lists", () => {
  assert.match(editor, /if\(values\.textEffects\)\{clearTextEffects\(target\);if\(hasTextEffects\(values\.textEffects\)\)applyTextEffects\(target,values\.textEffects\)\}/);
  assert.match(editor, /emboss:effectOn\(parent,'emboss'\),\.\.\.textEffectRunAttrs\(own\),(?:\.\.\.\(textBorderOf\(own\)\?\{textBorder:textBorderOf\(own\)\}:\{\}\),)?fontFamily:/);
  assert.match(editor, /const effects=textEffectsFromRun\(run as Record<string,unknown>\);if\(hasTextEffects\(effects\)\)applyTextEffects\(span,effects\)/);
  assert.match(migration, /rename to assert_word_efficiency_document_schema_before_text_effects/);
  assert.match(migration, /rename to assert_word_efficiency_underline_styles_before_text_effects/);
});

// Word 2013 Font > Text Effects… > Format Text Effects (owner's screenshots, 13 Dec 2026).
// Text Fill & Outline: TEXT FILL (No fill / Solid fill / Gradient fill, Color, Transparency) and TEXT OUTLINE (No line /
// Solid line / Gradient line, Color, Transparency, Width). Text Effects: SHADOW, REFLECTION, GLOW, SOFT EDGES (not for
// text, greyed as in Word) and 3-D FORMAT (bevels, depth, contour, material).
// Saved on the run as compact strings (null when not set):
//   textFill "none" | "solid:RRGGBB:T" | "gradient:RRGGBB"          T = transparency %
//   textLine "none" | "solid:RRGGBB:T:W" | "gradient:RRGGBB:W"      W = width pt
//   textShadow "RRGGBB:T:S:B:A:D"   transparency %, size %, blur pt, angle °, distance pt
//   textReflection "T:S:B:D"        transparency %, size %, blur pt, distance pt
//   textGlow "RRGGBB:S:T"           size pt, transparency %
//   text3d "top:W:H|bottom:W:H|RRGGBB:S|RRGGBB:S|material"  bevels, depth colour + size, contour colour + size
// The classic Outline effect (No fill + Solid line) stays the run's outline flag + colour, as earlier papers mark it.

export type TextEffects = { fill: string | null; line: string | null; shadow: string | null; reflection: string | null; glow: string | null; threeD: string | null };
export const NO_TEXT_EFFECTS: TextEffects = { fill: null, line: null, shadow: null, reflection: null, glow: null, threeD: null };
export const TEXT_EFFECT_RUN_KEYS = { fill: "textFill", line: "textLine", shadow: "textShadow", reflection: "textReflection", glow: "textGlow", threeD: "text3d" } as const;
const DATA_KEYS = { fill: "teFill", line: "teLine", shadow: "teShadow", reflection: "teReflection", glow: "teGlow", threeD: "te3d" } as const;

const HEX = "[0-9A-F]{6}", NUM = "\\d{1,3}(?:\\.\\d{1,2})?";
export const TEXT_EFFECT_PATTERNS: Record<keyof TextEffects, RegExp> = {
  fill: new RegExp(`^(?:none|solid:${HEX}:${NUM}|gradient:${HEX})$`),
  line: new RegExp(`^(?:none|solid:${HEX}:${NUM}:${NUM}|gradient:${HEX}:${NUM})$`),
  shadow: new RegExp(`^${HEX}:${NUM}:${NUM}:${NUM}:${NUM}:${NUM}$`),
  reflection: new RegExp(`^${NUM}:${NUM}:${NUM}:${NUM}$`),
  glow: new RegExp(`^${HEX}:${NUM}:${NUM}$`),
  threeD: new RegExp(`^[a-zA-Z]+:${NUM}:${NUM}\\|[a-zA-Z]+:${NUM}:${NUM}\\|${HEX}:${NUM}\\|${HEX}:${NUM}\\|[a-zA-Z]+$`),
};

export const BEVELS = ["none", "circle", "relaxedInset", "cross", "coolSlant", "angle", "softRound", "convex", "slope", "divot", "riblet", "hardEdge", "artDeco"] as const;
export const BEVEL_LABELS: Record<string, string> = { none: "No Bevel", circle: "Circle", relaxedInset: "Relaxed Inset", cross: "Cross", coolSlant: "Cool Slant", angle: "Angle", softRound: "Soft Round", convex: "Convex", slope: "Slope", divot: "Divot", riblet: "Riblet", hardEdge: "Hard Edge", artDeco: "Art Deco" };
export const MATERIALS = ["warmMatte", "matte", "plastic", "metal", "darkEdge", "softEdge", "flat", "wireframe", "powder", "translucentPowder", "clear", "softMetal"] as const;
export const MATERIAL_LABELS: Record<string, string> = { warmMatte: "Warm Matte", matte: "Matte", plastic: "Plastic", metal: "Metal", darkEdge: "Dark Edge", softEdge: "Soft Edge", flat: "Flat", wireframe: "Wireframe", powder: "Powder", translucentPowder: "Translucent Powder", clear: "Clear", softMetal: "Soft Metal" };

// Word 2013's Outer shadow presets (black, 60% transparent, 100% size, 4 pt blur, 3 pt distance) and Offset Center.
export const SHADOW_PRESETS: { id: string; label: string; value: string | null }[] = [
  { id: "none", label: "No Shadow", value: null },
  { id: "br", label: "Offset Diagonal Bottom Right", value: "000000:60:100:4:45:3" },
  { id: "b", label: "Offset Bottom", value: "000000:60:100:4:90:3" },
  { id: "bl", label: "Offset Diagonal Bottom Left", value: "000000:60:100:4:135:3" },
  { id: "r", label: "Offset Right", value: "000000:60:100:4:0:3" },
  { id: "c", label: "Offset Center", value: "000000:60:102:5:0:0" },
  { id: "l", label: "Offset Left", value: "000000:60:100:4:180:3" },
  { id: "tr", label: "Offset Diagonal Top Right", value: "000000:60:100:4:315:3" },
  { id: "t", label: "Offset Top", value: "000000:60:100:4:270:3" },
  { id: "tl", label: "Offset Diagonal Top Left", value: "000000:60:100:4:225:3" },
];
export const REFLECTION_PRESETS: { id: string; label: string; value: string | null }[] = [
  { id: "none", label: "No Reflection", value: null },
  { id: "tight0", label: "Tight Reflection, touching", value: "55:35:0.5:0" },
  { id: "half0", label: "Half Reflection, touching", value: "55:55:0.5:0" },
  { id: "full0", label: "Full Reflection, touching", value: "55:90:0.5:0" },
  { id: "tight4", label: "Tight Reflection, 4 pt offset", value: "55:35:0.5:4" },
  { id: "half4", label: "Half Reflection, 4 pt offset", value: "55:55:0.5:4" },
  { id: "full4", label: "Full Reflection, 4 pt offset", value: "55:90:0.5:4" },
  { id: "tight8", label: "Tight Reflection, 8 pt offset", value: "55:35:0.5:8" },
  { id: "half8", label: "Half Reflection, 8 pt offset", value: "55:55:0.5:8" },
  { id: "full8", label: "Full Reflection, 8 pt offset", value: "55:90:0.5:8" },
];
const GLOW_COLORS: [string, string][] = [["5B9BD5", "Blue, Accent color 1"], ["ED7D31", "Orange, Accent color 2"], ["A5A5A5", "Gray, Accent color 3"], ["FFC000", "Gold, Accent color 4"], ["4472C4", "Blue, Accent color 5"], ["70AD47", "Green, Accent color 6"]];
export const GLOW_PRESETS: { id: string; label: string; value: string | null }[] = [
  { id: "none", label: "No Glow", value: null },
  ...[5, 8, 11, 18].flatMap(size => GLOW_COLORS.map(([hex, name]) => ({ id: `${hex}-${size}`, label: `${size} pt glow, ${name}`, value: `${hex}:${size}:60` }))),
];

const parts = (value: string | null | undefined) => (value ?? "").split(":");
const num = (value: string | undefined, fallback = 0) => { const n = Number(value); return Number.isFinite(n) ? n : fallback; };
const rgba = (hex: string, transparency: number) => {
  const n = Number.parseInt(hex, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, 1 - transparency / 100)).toFixed(2)})`;
};
const lighter = (hex: string) => {
  const n = Number.parseInt(hex, 16), mix = (c: number) => Math.round(c + (255 - c) * 0.6);
  return `#${[mix((n >> 16) & 255), mix((n >> 8) & 255), mix(n & 255)].map(c => c.toString(16).padStart(2, "0")).join("")}`;
};
const PT = 4 / 3;

export type ThreeD = { top: string; topWidth: number; topHeight: number; bottom: string; bottomWidth: number; bottomHeight: number; depthColor: string; depth: number; contourColor: string; contour: number; material: string };
export const DEFAULT_THREE_D: ThreeD = { top: "none", topWidth: 0, topHeight: 0, bottom: "none", bottomWidth: 0, bottomHeight: 0, depthColor: "000000", depth: 0, contourColor: "000000", contour: 0, material: "warmMatte" };
export function parseThreeD(value: string | null | undefined): ThreeD {
  if (!value) return DEFAULT_THREE_D;
  const [top, bottom, depth, contour, material] = value.split("|");
  const [t, tw, th] = parts(top), [b, bw, bh] = parts(bottom), [dc, ds] = parts(depth), [cc, cs] = parts(contour);
  return { top: t || "none", topWidth: num(tw), topHeight: num(th), bottom: b || "none", bottomWidth: num(bw), bottomHeight: num(bh), depthColor: dc || "000000", depth: num(ds), contourColor: cc || "000000", contour: num(cs), material: material || "warmMatte" };
}
export function formatThreeD(value: ThreeD): string | null {
  const plain = value.top === "none" && value.bottom === "none" && value.depth === 0 && value.contour === 0 && value.material === "warmMatte";
  return plain ? null : `${value.top}:${value.topWidth}:${value.topHeight}|${value.bottom}:${value.bottomWidth}:${value.bottomHeight}|${value.depthColor}:${value.depth}|${value.contourColor}:${value.contour}|${value.material}`;
}

/** The CSS that draws these effects (on top of the run's own colour). */
export function textEffectsCss(effects: TextEffects): Record<string, string> {
  const css: Record<string, string> = {};
  const shadows: string[] = [], behind: string[] = [];
  const [fillKind, fillHex, fillT] = parts(effects.fill);
  if (fillKind === "none") css.webkitTextFillColor = "transparent";
  else if (fillKind === "solid") { css.color = rgba(fillHex, num(fillT)); css.webkitTextFillColor = rgba(fillHex, num(fillT)); }
  else if (fillKind === "gradient") { css.backgroundImage = `linear-gradient(180deg, ${lighter(fillHex)}, #${fillHex})`; css.webkitBackgroundClip = "text"; css.backgroundClip = "text"; css.webkitTextFillColor = "transparent"; }
  const [lineKind, lineHex, a, b] = parts(effects.line);
  if (lineKind === "solid") css.webkitTextStroke = `${Math.max(0.5, num(b, 0.75) * PT).toFixed(2)}px ${rgba(lineHex, num(a))}`;
  else if (lineKind === "gradient") css.webkitTextStroke = `${Math.max(0.5, num(a, 0.75) * PT).toFixed(2)}px #${lineHex}`;
  else if (lineKind === "none") css.webkitTextStroke = "0px transparent";
  if (effects.shadow) {
    const [hex, t, , blur, angle, distance] = parts(effects.shadow);
    const radians = (num(angle) * Math.PI) / 180, d = num(distance) * PT;
    behind.push(`drop-shadow(${(Math.cos(radians) * d).toFixed(1)}px ${(Math.sin(radians) * d).toFixed(1)}px ${(num(blur) * PT / 2).toFixed(1)}px ${rgba(hex, num(t))})`);
  }
  if (effects.glow) {
    const [hex, size, t] = parts(effects.glow);
    // Word's glow is a soft halo behind the letters: four stacked drop-shadows (a filter draws behind gradient or no-fill text,
    // where a text-shadow would paint over it).
    const glow = `drop-shadow(0 0 ${(num(size) * PT / 4).toFixed(1)}px ${rgba(hex, num(t))})`;
    behind.unshift(glow, glow, glow, glow);
  }
  if (effects.threeD) {
    const three = parseThreeD(effects.threeD);
    if (three.top !== "none" || three.bottom !== "none") shadows.push("-1px -1px 0 rgba(255,255,255,.65)", "1px 1px 0 rgba(0,0,0,.35)");
    for (let step = 1; step <= Math.min(24, Math.round(three.depth * PT)); step++) shadows.push(`${step * 0.5}px ${step * 0.5}px 0 #${three.depthColor}`);
    if (three.contour > 0 && !css.webkitTextStroke) css.webkitTextStroke = `${(three.contour * PT).toFixed(2)}px #${three.contourColor}`;
  }
  if (shadows.length) css.textShadow = shadows.join(", ");
  if (behind.length) css.filter = behind.join(" ");
  if (effects.reflection) {
    const [t, size, , distance] = parts(effects.reflection);
    css.display = "inline-block";
    css.webkitBoxReflect = `below ${(num(distance) * PT).toFixed(1)}px linear-gradient(transparent ${100 - num(size, 50)}%, rgba(255,255,255,${(1 - num(t) / 100).toFixed(2)}))`;
  }
  return css;
}

const STYLE_PROPS: Record<string, string> = { color: "color", webkitTextFillColor: "-webkit-text-fill-color", backgroundImage: "background-image", webkitBackgroundClip: "-webkit-background-clip", backgroundClip: "background-clip", webkitTextStroke: "-webkit-text-stroke", textShadow: "text-shadow", filter: "filter", display: "display", webkitBoxReflect: "-webkit-box-reflect" };

/** Put these effects on a span: data-te-* (read back when saving) and the CSS that draws them. */
export function applyTextEffects(span: HTMLElement, effects: TextEffects) {
  for (const key of Object.keys(DATA_KEYS) as (keyof TextEffects)[]) {
    const value = effects[key];
    if (value) span.dataset[DATA_KEYS[key]] = value; else delete span.dataset[DATA_KEYS[key]];
  }
  for (const [key, value] of Object.entries(textEffectsCss(effects))) span.style.setProperty(STYLE_PROPS[key], value);
}

/** The effects a node is inside (its nearest span with each data-te-* attribute). */
export function readTextEffects(node: Element | null): TextEffects {
  const result: TextEffects = { ...NO_TEXT_EFFECTS };
  for (const key of Object.keys(DATA_KEYS) as (keyof TextEffects)[]) {
    const attribute = `data-${DATA_KEYS[key].replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`;
    const value = node?.closest(`[${attribute}]`)?.getAttribute(attribute) ?? null;
    result[key] = value && TEXT_EFFECT_PATTERNS[key].test(value) ? value : null;
  }
  return result;
}

export function hasTextEffects(effects: TextEffects) { return Object.values(effects).some(Boolean); }

/** The run keys to save for a text node inside `node` (only the effects that are set, so plain runs stay as they were). */
export function textEffectRunAttrs(node: Element | null): Partial<Record<(typeof TEXT_EFFECT_RUN_KEYS)[keyof TextEffects], string>> {
  const effects = readTextEffects(node), out: Partial<Record<string, string>> = {};
  for (const key of Object.keys(TEXT_EFFECT_RUN_KEYS) as (keyof TextEffects)[]) if (effects[key]) out[TEXT_EFFECT_RUN_KEYS[key]] = effects[key]!;
  return out;
}
/** A saved run's effects (unknown or malformed values are ignored). */
export function textEffectsFromRun(run: Record<string, unknown>): TextEffects {
  const effects: TextEffects = { ...NO_TEXT_EFFECTS };
  for (const key of Object.keys(TEXT_EFFECT_RUN_KEYS) as (keyof TextEffects)[]) {
    const value = run[TEXT_EFFECT_RUN_KEYS[key]];
    effects[key] = typeof value === "string" && TEXT_EFFECT_PATTERNS[key].test(value) ? value : null;
  }
  return effects;
}
/** Removes every Format Text Effects mark (data-te-* and its CSS) inside `root`, the root included. */
export function clearTextEffects(root: HTMLElement) {
  const marked = [root, ...root.querySelectorAll<HTMLElement>("[data-te-fill],[data-te-line],[data-te-shadow],[data-te-reflection],[data-te-glow],[data-te3d]")];
  for (const element of marked) {
    if (!Object.keys(DATA_KEYS).some(key => element.dataset[DATA_KEYS[key as keyof TextEffects]])) continue;
    const hadSolidFill = element.dataset.teFill?.startsWith("solid");
    for (const key of Object.values(DATA_KEYS)) delete element.dataset[key];
    for (const property of Object.values(STYLE_PROPS)) if (property !== "color" || hadSolidFill) element.style.removeProperty(property);
  }
}

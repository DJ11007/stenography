// Word 2013 Borders and Shading > Shading > Patterns > Style: after Clear, Solid (100%) and the percentages come the
// line patterns (owner, 14 Dec 2026): Dk Horizontal, Dk Vertical, Dk Dwn Diagonal, Dk Up Diagonal, Dk Grid,
// Dk Trellis, then the same six as Lt (light, thinner lines).
// A paragraph with a line pattern is saved as
//   attrs.shadingPattern "dkHorizontal:RRGGBB:FILL"   pattern colour (Automatic = 000000), FILL = fill hex or "none"
// and attrs.backgroundColor keeps the pattern mixed over the fill at the pattern's average strength, so a paper that
// only looks at the paragraph colour still sees shading. On screen the lines are drawn over the fill.

export const HATCH_PATTERNS = [
  { id: "dkHorizontal", label: "Dk Horizontal", strength: 0.5 },
  { id: "dkVertical", label: "Dk Vertical", strength: 0.5 },
  { id: "dkDownDiagonal", label: "Dk Dwn Diagonal", strength: 0.5 },
  { id: "dkUpDiagonal", label: "Dk Up Diagonal", strength: 0.5 },
  { id: "dkGrid", label: "Dk Grid", strength: 0.75 },
  { id: "dkTrellis", label: "Dk Trellis", strength: 0.75 },
  { id: "ltHorizontal", label: "Lt Horizontal", strength: 0.25 },
  { id: "ltVertical", label: "Lt Vertical", strength: 0.25 },
  { id: "ltDownDiagonal", label: "Lt Dwn Diagonal", strength: 0.25 },
  { id: "ltUpDiagonal", label: "Lt Up Diagonal", strength: 0.25 },
  { id: "ltGrid", label: "Lt Grid", strength: 0.4375 },
  { id: "ltTrellis", label: "Lt Trellis", strength: 0.4375 },
] as const;
export type HatchPatternId = (typeof HATCH_PATTERNS)[number]["id"];

export const SHADING_PATTERN_ATTR = /^(?:dk|lt)(?:Horizontal|Vertical|DownDiagonal|UpDiagonal|Grid|Trellis):[0-9A-F]{6}:(?:[0-9A-F]{6}|none)$/;
export const isHatchPattern = (id: string | null | undefined): id is HatchPatternId => HATCH_PATTERNS.some(item => item.id === id);

/** CSS background-image layers drawing the pattern's lines in `color` over `fill` (null = no fill, white page). */
export function hatchBackground(id: string, color: string, fill: string | null) {
  const dark = id.startsWith("dk"), line = dark ? 2 : 1, period = 4, c = `#${color}`;
  const stripes = (angle: number) => `repeating-linear-gradient(${angle}deg, ${c} 0 ${line}px, transparent ${line}px ${period}px)`;
  const diagonal = (angle: number) => `repeating-linear-gradient(${angle}deg, ${c} 0 ${line}px, transparent ${line}px ${period * 1.414}px)`;
  const kind = id.slice(2);
  const layers = kind === "Horizontal" ? [stripes(0)] : kind === "Vertical" ? [stripes(90)]
    : kind === "DownDiagonal" ? [diagonal(45)] : kind === "UpDiagonal" ? [diagonal(-45)]
      : kind === "Grid" ? [stripes(0), stripes(90)] : [diagonal(45), diagonal(-45)];
  const base = `linear-gradient(#${fill ?? "FFFFFF"}, #${fill ?? "FFFFFF"})`;
  return [...layers, base].join(", ");
}

/** Sets (or, with null, removes) a paragraph's line pattern. */
export function setBlockShadingPattern(block: HTMLElement, value: string | null) {
  if (value && SHADING_PATTERN_ATTR.test(value)) {
    const [id, color, fill] = value.split(":");
    block.dataset.shadingPattern = value;
    block.style.backgroundImage = hatchBackground(id, color, fill === "none" ? null : fill);
  } else {
    delete block.dataset.shadingPattern;
    block.style.backgroundImage = "";
  }
}

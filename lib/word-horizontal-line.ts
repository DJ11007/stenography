// Word 2013 HOME > Borders > Horizontal Line, and its Format Horizontal Line dialog (double-click the line).
// The line is its own paragraph holding one bar. Its settings are saved on that paragraph as plain strings:
//   horizontalLine "true", ruleWidth "100%" | "6.5in", ruleHeight "3pt", ruleColor "FF0000" | "shaded", ruleAlign "left|center|right".
// (13 Dec 2026, owner: same as Word, for Word Test 25.)

export type HorizontalLineValues = { width: number; unit: "percent" | "inches"; height: number; solid: boolean; color: string; align: "left" | "center" | "right" };

// What Word 2013 inserts: full width, 1.5 pt, grey and shaded (Use solid color off), centred.
export const DEFAULT_HORIZONTAL_LINE: HorizontalLineValues = { width: 100, unit: "percent", height: 1.5, solid: false, color: "A0A0A0", align: "center" };

const round = (value: number) => String(Number(value.toFixed(2)));
const clean = (hex: string) => hex.replace(/^#/, "").toUpperCase();

export function horizontalLineAttrs(values: HorizontalLineValues): Record<string, string> {
  return {
    horizontalLine: "true",
    ruleWidth: values.unit === "percent" ? `${round(values.width)}%` : `${round(values.width)}in`,
    ruleHeight: `${round(values.height)}pt`,
    ruleColor: values.solid ? clean(values.color) : "shaded",
    ruleAlign: values.align,
  };
}

export function parseHorizontalLineAttrs(attrs: Record<string, unknown>): HorizontalLineValues | null {
  if (attrs.horizontalLine !== "true") return null;
  const width = /^(\d+(?:\.\d+)?)(%|in)$/.exec(String(attrs.ruleWidth ?? ""));
  const height = /^(\d+(?:\.\d+)?)pt$/.exec(String(attrs.ruleHeight ?? ""));
  const color = String(attrs.ruleColor ?? "shaded");
  const align = String(attrs.ruleAlign ?? "center");
  return {
    width: width ? Number(width[1]) : DEFAULT_HORIZONTAL_LINE.width,
    unit: width?.[2] === "in" ? "inches" : "percent",
    height: height ? Number(height[1]) : DEFAULT_HORIZONTAL_LINE.height,
    solid: /^[0-9A-F]{6}$/i.test(color),
    color: /^[0-9A-F]{6}$/i.test(color) ? color.toUpperCase() : DEFAULT_HORIZONTAL_LINE.color,
    align: align === "left" || align === "right" ? align : "center",
  };
}

/** Read the settings off a horizontal-line paragraph in the editor. */
export function readHorizontalLine(paragraph: HTMLElement): HorizontalLineValues {
  const data = paragraph.dataset;
  return parseHorizontalLineAttrs({ horizontalLine: "true", ruleWidth: data.ruleWidth, ruleHeight: data.ruleHeight, ruleColor: data.ruleColor, ruleAlign: data.ruleAlign }) ?? DEFAULT_HORIZONTAL_LINE;
}

/** Make `paragraph` a horizontal line with these settings (its one bar is drawn from them). */
export function applyHorizontalLine(paragraph: HTMLElement, values: HorizontalLineValues) {
  const attrs = horizontalLineAttrs(values);
  paragraph.dataset.horizontalLine = "true";
  paragraph.dataset.ruleWidth = attrs.ruleWidth;
  paragraph.dataset.ruleHeight = attrs.ruleHeight;
  paragraph.dataset.ruleColor = attrs.ruleColor;
  paragraph.dataset.ruleAlign = attrs.ruleAlign;
  // An older line was the paragraph's own grey bottom border; the bar replaces it.
  paragraph.style.border = "";
  paragraph.style.borderBottom = "";
  paragraph.style.padding = "";
  delete paragraph.dataset.borderKind;
  let bar = paragraph.querySelector<HTMLElement>("[data-hl-bar]");
  if (!bar) {
    paragraph.replaceChildren();
    bar = document.createElement("span");
    bar.dataset.hlBar = "true";
    bar.contentEditable = "false";
    bar.title = "Horizontal Line (double-click to format)";
    paragraph.appendChild(bar);
  }
  const px = Math.max(1, Math.round((values.height * 96) / 72));
  bar.style.display = "block";
  bar.style.boxSizing = "border-box";
  bar.style.width = values.unit === "percent" ? `${Math.min(100, Math.max(1, values.width))}%` : `${values.width}in`;
  bar.style.maxWidth = "100%";
  bar.style.height = `${px}px`;
  bar.style.marginLeft = values.align === "left" ? "0" : "auto";
  bar.style.marginRight = values.align === "right" ? "0" : "auto";
  bar.style.cursor = "default";
  if (values.solid) {
    bar.style.background = `#${clean(values.color)}`;
    bar.style.borderTop = bar.style.borderBottom = "none";
  } else {
    // Word's shaded line: grey with a darker top edge and a lighter bottom edge.
    bar.style.background = "#A0A0A0";
    bar.style.borderTop = "1px solid #7A7A7A";
    bar.style.borderBottom = "1px solid #D4D4D4";
  }
}

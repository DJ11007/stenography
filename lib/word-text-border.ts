// Borders and Shading > Borders > Apply to: Text (Word 2013, 15 Dec 2026). Word draws a box (or a shadow box) round
// the selected characters only. It is saved on each run as
//   textBorder 'STYLE:PX:RRGGBB'  or  'STYLE:PX:RRGGBB:shadow'
// STYLE is solid | double | dotted | dashed and PX the line width in pixels (as the paragraph borders store it).
// Before this, Apply to: Text drew the border round the whole paragraph.

export const TEXT_BORDER_ATTR = /^(?:solid|double|dotted|dashed):(?:[1-9]|1[0-9]):[0-9A-F]{6}(?::shadow)?$/;

export function isTextBorder(value: unknown): value is string { return typeof value === "string" && TEXT_BORDER_ATTR.test(value); }

export function textBorderValue(style: string, px: number, color: string, shadow: boolean) {
  const value = `${style}:${Math.min(19, Math.max(1, Math.round(px)))}:${color.replace("#", "").toUpperCase()}${shadow ? ":shadow" : ""}`;
  return isTextBorder(value) ? value : null;
}

/** Draws (or with null removes) a text border on one span. */
export function setTextBorder(span: HTMLElement, value: string | null) {
  if (!value || !isTextBorder(value)) {
    delete span.dataset.textBorder;
    for (const property of ["border", "padding", "box-shadow", "box-decoration-break", "-webkit-box-decoration-break"]) span.style.removeProperty(property);
    if (span.getAttribute("style") === "") span.removeAttribute("style");
    return;
  }
  const [style, px, color, shadow] = value.split(":");
  span.dataset.textBorder = value;
  span.style.border = `${px}px ${style} #${color}`;
  span.style.padding = "0 1px";
  span.style.setProperty("box-decoration-break", "clone");
  span.style.setProperty("-webkit-box-decoration-break", "clone");
  if (shadow) span.style.boxShadow = `${Number(px) + 1}px ${Number(px) + 1}px 0 #${color}`; else span.style.removeProperty("box-shadow");
}

/** The saved value for a text node whose own element is `node` (null when the text has no border). */
export function textBorderOf(node: Element | null): string | null {
  const value = (node?.closest("[data-text-border]") as HTMLElement | null)?.dataset.textBorder;
  return isTextBorder(value) ? value : null;
}

const STOP = /^(P|LI|TD|TH|DIV|H[1-6]|BLOCKQUOTE|HEADER|FOOTER|SECTION|ARTICLE|BODY)$/;
/**
 * Takes the text border off everything inside `span` and off the runs around it: a border drawn by an outer element
 * cannot be switched off from inside, so the outer run is split into before / span / after and only the span's part
 * loses it (as clearInnerUnderline does for underlines).
 */
export function clearTextBorder(span: HTMLElement) {
  for (const element of [...span.querySelectorAll<HTMLElement>("[data-text-border]")]) setTextBorder(element, null);
  for (let guard = 0; guard < 20; guard++) {
    let outer: HTMLElement | null = null;
    for (let at = span.parentElement; at && !STOP.test(at.tagName) && at.getAttribute("contenteditable") !== "true"; at = at.parentElement) if (at.dataset.textBorder) { outer = at; break; }
    if (!outer) return;
    let child: Node = span;
    for (let at = span.parentElement!; ;) {
      const before = at.cloneNode(false) as HTMLElement, middle = at.cloneNode(false) as HTMLElement, after = at.cloneNode(false) as HTMLElement;
      let seen = false;
      for (const node of [...at.childNodes]) { if (node === child) { middle.append(node); seen = true; } else (seen ? after : before).append(node); }
      const done = at === outer;
      if (done) setTextBorder(middle, null);
      const parent = at.parentElement!;
      at.replaceWith(...[before, middle, after].filter(part => part === middle || part.textContent !== ""));
      if (done) break;
      child = middle; at = parent;
    }
  }
}

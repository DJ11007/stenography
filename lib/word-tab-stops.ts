// Word 2013 tab stops (owner, 13 Dec 2026): the Tab key types a tab, and Paragraph > Tabs… sets the paragraph's tab
// stops (Left / Center / Right / Decimal / Bar, Leader 1 None / 2 dots / 3 dashes / 4 line) and the document's
// Default tab stops (1.27 cm). A tab is a "\t" in the text, drawn as a span.word-tab whose width reaches the next stop.
// Saved: paragraph attr tabStops "2.5:l1,7:r2" (cm : align letter + leader), pageLayout.defaultTabStop "1.27cm".

export type TabAlign = "left" | "center" | "right" | "decimal" | "bar";
export type TabLeader = 1 | 2 | 3 | 4;
export type TabStop = { position: number; align: TabAlign; leader: TabLeader };

export const DEFAULT_TAB_STOP_CM = 1.27;
export const CM_PX = 96 / 2.54;
const LETTER: Record<TabAlign, string> = { left: "l", center: "c", right: "r", decimal: "d", bar: "b" };
const ALIGN: Record<string, TabAlign> = { l: "left", c: "center", r: "right", d: "decimal", b: "bar" };

const roundCm = (value: number) => Math.round(value * 100) / 100;

export function formatTabStops(stops: TabStop[]): string {
  return [...stops].sort((a, b) => a.position - b.position).map(stop => `${roundCm(stop.position)}:${LETTER[stop.align]}${stop.leader}`).join(",");
}

export function parseTabStops(text: string | null | undefined): TabStop[] {
  const stops: TabStop[] = [];
  for (const part of (text ?? "").split(",")) {
    const match = /^(\d{1,2}(?:\.\d{1,2})?):([lcrdb])([1-4])$/.exec(part.trim());
    if (match) stops.push({ position: Number(match[1]), align: ALIGN[match[2]], leader: Number(match[3]) as TabLeader });
  }
  return stops.sort((a, b) => a.position - b.position);
}

export const TAB_STOPS_PATTERN = /^\d{1,2}(?:\.\d{1,2})?:[lcrdb][1-4](?:,\d{1,2}(?:\.\d{1,2})?:[lcrdb][1-4]){0,19}$/;

/** "2.5 cm" / "2.5" / "1 in" / "36 pt" -> cm, as Word reads the Tab stop position box. */
export function parseTabPosition(text: string): number | null {
  const match = /^\s*(\d*\.?\d+)\s*(cm|mm|in|"|pt)?\s*$/i.exec(text.replace(",", "."));
  if (!match) return null;
  const amount = Number(match[1]), unit = (match[2] ?? "cm").toLowerCase();
  const cm = unit === "mm" ? amount / 10 : unit === "in" || unit === '"' ? amount * 2.54 : unit === "pt" ? (amount * 2.54) / 72 : amount;
  return cm >= 0 && cm <= 55 ? roundCm(cm) : null;
}

const SKIP = "header,footer,table,[data-hf-tab],[data-field]";

/** Wrap every typed or pasted "\t" in the body in its own span.word-tab (once), so it can be sized. */
export function wrapTabCharacters(page: HTMLElement) {
  const walker = page.ownerDocument.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  const found: Text[] = [];
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    if (!node.data.includes("\t")) continue;
    const parent = node.parentElement;
    if (!parent || parent.classList.contains("word-tab") || parent.closest(SKIP)) continue;
    found.push(node);
  }
  for (const node of found) {
    let rest: Text | null = node;
    while (rest && rest.data.includes("\t")) {
      const at: number = rest.data.indexOf("\t");
      const tab: Text = at > 0 ? rest.splitText(at) : rest;
      const after: Text | null = tab.data.length > 1 ? tab.splitText(1) : null;
      tab.replaceWith(makeTabSpan(page.ownerDocument));
      rest = after;
    }
  }
}

export function makeTabSpan(document: Document) {
  const span = document.createElement("span");
  span.className = "word-tab";
  span.contentEditable = "false";
  span.textContent = "\t";
  return span;
}

const LEADER_IMAGE: Record<TabLeader, string> = {
  1: "",
  2: "repeating-linear-gradient(to right, currentColor 0 1px, transparent 1px 4px)",
  3: "repeating-linear-gradient(to right, currentColor 0 4px, transparent 4px 7px)",
  4: "linear-gradient(currentColor, currentColor)",
};

/**
 * Size every tab to its stop, as Word does: the next custom stop of the paragraph after the tab's position (Left,
 * Center, Right or Decimal), else the next default stop after the last custom stop. Bar stops draw a line and are
 * not stops for a tab. Positions are from the page's left margin. `scale` is the editor's zoom (screen px per px).
 */
export function layoutTabStops(page: HTMLElement, scale = 1) {
  wrapTabCharacters(page);
  const defaultPx = (Number.parseFloat(page.dataset.defaultTabStop ?? "") || DEFAULT_TAB_STOP_CM) * CM_PX;
  const pageBox = page.getBoundingClientRect();
  const marginLeft = Number.parseFloat(getComputedStyle(page).paddingLeft) || 0;
  const blocks = new Set<HTMLElement>();
  for (const tab of page.querySelectorAll<HTMLElement>("span.word-tab")) {
    const block = tab.closest<HTMLElement>("p,li,h1,h2,h3,h4,h5,h6,div[data-block-type]");
    if (block && !block.closest(SKIP)) blocks.add(block);
  }
  for (const block of page.querySelectorAll<HTMLElement>("[data-tab-stops]")) if (!block.closest(SKIP)) blocks.add(block);
  for (const block of blocks) {
    const stops = parseTabStops(block.dataset.tabStops);
    const stopsPx = stops.filter(stop => stop.align !== "bar").map(stop => ({ ...stop, px: stop.position * CM_PX }));
    const lastCustom = stopsPx.length ? stopsPx[stopsPx.length - 1].px : 0;
    const tabs = [...block.querySelectorAll<HTMLElement>("span.word-tab")];
    for (const tab of tabs) { tab.style.width = "0px"; tab.style.backgroundImage = ""; }
    tabs.forEach((tab, index) => {
      const x = (tab.getBoundingClientRect().left - pageBox.left) / scale - marginLeft;
      const custom = stopsPx.find(stop => stop.px > x + 0.5);
      let target = custom?.px, align: TabAlign = custom?.align ?? "left", leader: TabLeader = custom?.leader ?? 1;
      if (target === undefined) { const from = Math.max(x, lastCustom); target = (Math.floor(from / defaultPx + 1e-6) + 1) * defaultPx; align = "left"; leader = 1; }
      let width = target - x;
      if (align !== "left") {
        const range = page.ownerDocument.createRange();
        range.setStartAfter(tab);
        const next = tabs[index + 1];
        if (next) range.setEndBefore(next); else range.setEnd(block, block.childNodes.length);
        let segment = range.getBoundingClientRect().width / scale;
        if (align === "decimal") {
          const text = range.toString(), dot = text.indexOf(".");
          if (dot >= 0) {
            const head = page.ownerDocument.createRange();
            head.setStartAfter(tab);
            let remaining = dot, set = false;
            const walker = page.ownerDocument.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode() as Text | null; node && !set; node = walker.nextNode() as Text | null) {
              if (!range.intersectsNode(node)) continue;
              const start = node === range.startContainer ? range.startOffset : 0;
              const length = node.data.length - start;
              if (remaining <= length) { head.setEnd(node, start + remaining); set = true; } else remaining -= length;
            }
            segment = set ? head.getBoundingClientRect().width / scale : segment;
          }
        }
        width = align === "center" ? target - x - segment / 2 : target - x - segment;
      }
      tab.style.width = `${Math.max(0, Math.round(width * 100) / 100)}px`;
      if (leader > 1) {
        tab.style.backgroundImage = LEADER_IMAGE[leader];
        tab.style.backgroundSize = "100% 1px";
        tab.style.backgroundRepeat = "no-repeat";
        tab.style.backgroundPosition = "0 calc(100% - 0.25em)";
      }
    });
    // Bar tabs: a vertical line through the paragraph at the stop.
    const bars = stops.filter(stop => stop.align === "bar");
    if (bars.length) {
      const blockLeft = (block.getBoundingClientRect().left - pageBox.left) / scale - marginLeft;
      const borderLeft = Number.parseFloat(getComputedStyle(block).borderLeftWidth) || 0;
      block.style.backgroundImage = bars.map(() => "linear-gradient(#000, #000)").join(", ");
      block.style.backgroundSize = bars.map(() => "1px 100%").join(", ");
      block.style.backgroundRepeat = "no-repeat";
      block.style.backgroundPosition = bars.map(bar => `${Math.round(bar.position * CM_PX - blockLeft - borderLeft)}px 0`).join(", ");
      block.dataset.tabBars = "true";
    } else if (block.dataset.tabBars) {
      block.style.backgroundImage = block.style.backgroundSize = block.style.backgroundRepeat = block.style.backgroundPosition = "";
      delete block.dataset.tabBars;
    }
  }
}

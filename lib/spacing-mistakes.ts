// Space mistakes (owner, 7 Dec 2026: "students miss the single space between two words, or give a double space"):
// read from a result's word-by-word entries. Every one already costs a spacing half mistake under RSMSSB / CPCT
// rules (lib/typing-test.ts); this only sorts them so the student can see what kind of space slip they make.
//  - extra: two or more spaces (or an Enter mid-line) typed between two words -> entry.typedSeparatorAfter
//  - joined: two passage words typed with no space ("theorder") -> an entry id ending "-join"
//  - split: one word broken by a space ("or der") -> an entry id ending "-split"

export type SpacingEntry = {
  id?: string;
  status?: string;
  original?: string;
  typed?: string;
  halfErrorCategories?: string[];
  separatorAfter?: string;
  typedSeparatorAfter?: string;
};
export type SpacingExample = { kind: "extra" | "joined" | "split"; original: string; typed: string };
export type SpacingSummary = { extra: number; joined: number; split: number; examples: SpacingExample[] };

export const EMPTY_SPACING: SpacingSummary = { extra: 0, joined: 0, split: 0, examples: [] };
export const spacingTotal = (summary: SpacingSummary) => summary.extra + summary.joined + summary.split;

export function spacingFromEntries(entries: SpacingEntry[], maxExamples = 12): SpacingSummary {
  const summary: SpacingSummary = { extra: 0, joined: 0, split: 0, examples: [] };
  const add = (example: SpacingExample) => { if (summary.examples.length < maxExamples) summary.examples.push(example); };
  entries.forEach((entry, index) => {
    const id = entry.id ?? "";
    if (!entry.halfErrorCategories?.includes("spacing")) return; // SSC steno forgives spacing: nothing to show
    if (id.endsWith("-join")) {
      summary.joined += 1;
      add({ kind: "joined", original: entry.original ?? "", typed: entry.typed ?? "" });
      return;
    }
    if (id.endsWith("-split")) {
      summary.split += 1;
      add({ kind: "split", original: entry.original ?? "", typed: entry.typed ?? "" });
      return;
    }
    // A wrong gap after this word: extra spaces (or Enter) between it and the next passage word.
    const next = entries.slice(index + 1).find((item) => item.original)?.original ?? "";
    const gap = entry.typedSeparatorAfter ?? "  ";
    if (/\n/.test(entry.separatorAfter ?? "") && !/\n/.test(gap)) return; // a missed new paragraph, not a space slip
    summary.extra += 1;
    add({ kind: "extra", original: `${entry.original ?? ""} ${next}`.trim(), typed: `${entry.typed ?? entry.original ?? ""}${gap.replace(/\n/g, "↵")}${next}` });
  });
  return summary;
}

export function mergeSpacing(list: SpacingSummary[], maxExamples = 12): SpacingSummary {
  return list.reduce<SpacingSummary>((all, item) => ({
    extra: all.extra + item.extra, joined: all.joined + item.joined, split: all.split + item.split,
    examples: [...all.examples, ...item.examples].slice(0, maxExamples),
  }), EMPTY_SPACING);
}

/** Spaces shown as visible marks: "राज्य␣␣सरकार". */
export const showSpaces = (text: string) => text.replace(/ /g, "␣");

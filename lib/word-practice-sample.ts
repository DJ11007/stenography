import type { WorkingMatterSnapshot } from "./word-docx";

// Word Practice (Efficiency section): the Sample Document of the Samradhi Classes "MS Word 2013 Efficiency Booklet"
// (page 3). Every practice task starts from this document, as printed in the booklet.
const paragraph = (n: number, text: string) => ({
  id: `matter-p-${n}`, type: "paragraph", alignment: "left", listGroup: null, leftIndent: 0, rightIndent: 0, spaceBefore: 0, spaceAfter: 8, lineSpacing: 1.15, paragraphNumber: n,
  runs: [{ text, bold: false, italic: false, underline: false, strike: false, color: null, highlight: null, fontSize: 11, fontFamily: "Calibri" }],
});

export const SAMPLE_PARAGRAPHS = [
  "NOTICE",
  "Annual Sports Day 2026",
  "All students are informed that the annual sports day will be held on 15 January 2026 in the school ground. Students who want to take part must give their names to the class teacher before 5 January 2026.",
  "The programme will start at 9 am. Parents are also invited.",
  "Events: race, long jump, kho-kho, kabaddi, chess",
  "Principal",
] as const;

export const SAMPLE_TABLE = [
  ["Roll No", "Name", "Hindi", "English", "Total"],
  ["101", "Rahul Sharma", "72", "65", ""],
  ["102", "Priya Meena", "85", "91", ""],
  ["103", "Amit Kumar", "38", "55", ""],
  ["104", "Neha Gupta", "64", "47", ""],
  ["Total", "", "", "", ""],
];

export const WORD_PRACTICE_SAMPLE = {
  schemaVersion: "1",
  language: "English",
  warnings: [],
  paragraphs: [
    ...SAMPLE_PARAGRAPHS.map((text, index) => paragraph(index + 1, text)),
    // Calibri 11 like Word's Normal style (without a font the page shows the editor's own Segoe UI).
    { id: "matter-p-7", type: "table", rows: SAMPLE_TABLE, cellFormats: SAMPLE_TABLE.map((row) => row.map(() => ({}))), cellFonts: SAMPLE_TABLE.map((row) => row.map(() => "Calibri")), cellSizes: SAMPLE_TABLE.map((row) => row.map(() => 11)) },
  ],
  formattingSummary: { runs: 6, fonts: ["Calibri"], tables: 1, listItems: 0, paragraphs: 6, italicParagraphs: 0, justifiedParagraphs: 0 },
} as unknown as WorkingMatterSnapshot;

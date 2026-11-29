// Builds the NEW papers of Hindi Word EFFICIENCY TESTS 13-16 (29 Nov 2026). The old papers of Tests 13-16 shared one
// 15-question pattern (font, highlight, effect, alignment, bullets, sub/superscript, Replace All, sort, table, symbol,
// header/footer, indent, page colour, page border, page setup) with only the words changed. Owner: every paper must be
// different and, across the papers, cover the options of every exam tab -- HOME, INSERT, DESIGN, PAGE LAYOUT, TABLE
// TOOLS DESIGN, TABLE TOOLS LAYOUT and VIEW -- working as in MS Word 2013; no picture/shape (local file) questions.
// Each paper's practice document is set up for its own questions. Rules are written by hand and checked against a
// Model Answer solved in the real editor.
// Writes tests/fixtures/hindi-word-tests-13-16-new.json (dev harness ?test=13n ... 16n, migration builder).
//   node scripts/build-hindi-word-tests-13-16-new.mts
import { writeFileSync } from "node:fs";

type Run = { text: string; bold: boolean; italic: boolean; underline: boolean; strike: boolean; color: string | null; highlight: string | null; fontSize: number; fontFamily: string };
const run = (text: string, extra: Partial<Run> = {}): Run => ({ text, bold: false, italic: false, underline: false, strike: false, color: null, highlight: null, fontSize: 14, fontFamily: "Mangal", ...extra });

function paperBuilder() {
  let id = 0;
  const base = (type: string, runs: Run[], extra: Record<string, unknown> = {}) => ({ id: `matter-p-${++id}`, type, paragraphNumber: id, listGroup: null, runs, alignment: "justify", leftIndent: 0, rightIndent: 0, lineSpacing: 1.15, spaceBefore: 0, spaceAfter: 8, ...extra });
  return {
    paragraph: (runs: Run[], extra: Record<string, unknown> = {}) => base("paragraph", runs, extra),
    item: (text: string, group = "list-1") => base("list-item", [run(text)], { listGroup: group, alignment: "left" }),
    table: (rows: string[][]) => ({ id: `matter-p-${++id}`, type: "table", rows, cellFonts: rows.map((row) => row.map(() => "Mangal")), cellSizes: rows.map((row) => row.map(() => 12)) }),
    end: () => base("paragraph", [run("", { fontFamily: "Segoe UI", fontSize: 12 })], { alignment: "left" }),
  };
}
const matterOf = (paragraphs: { type: string; runs?: Run[] }[]) => ({
  schemaVersion: "1", language: "Hindi", paragraphs, warnings: [],
  formattingSummary: { paragraphs: paragraphs.length, runs: paragraphs.length, italicParagraphs: 0, justifiedParagraphs: 0, listItems: paragraphs.filter((p) => p.type === "list-item").length, tables: paragraphs.filter((p) => p.type === "table").length, fonts: ["Mangal", "Segoe UI"] },
});

// Rule helpers. Body places count paragraphs and list items in order (tables are counted apart: table place 0, 1 ...).
const value = (place: number, target: string, spec: unknown) => ({ rule: "value", kind: "body", place, target: `blocks.0.${target}`, spec });
const words = (place: number, props: Record<string, unknown>) => ({ rule: "words", kind: "body", place, props });
const page = (key: string, spec: unknown) => ({ rule: "value", target: `pageLayout.${key}`, spec });
const table = (extra: Record<string, unknown>) => ({ rule: "table", place: 0, ...extra });

// ---------------------------------------------------------------- Test 13: डिजिटल इंडिया
function test13() {
  const b = paperBuilder();
  const paragraphs = [
    // 0 Q1: Change Case -> Capitalize Each Word (written all in small letters).
    b.paragraph([run("digital india is a campaign of the government of india to make public services available to every citizen through the internet.")], { alignment: "left" }),
    // 1 Q2: Character Spacing Condensed 1 pt.
    b.paragraph([run("डिजिटल इंडिया कार्यक्रम की शुरुआत 1 जुलाई 2015 को हुई थी। इसका उद्देश्य भारत को डिजिटल रूप से सशक्त समाज और ज्ञान आधारित अर्थव्यवस्था में बदलना है।")]),
    // 2 Q3: Spacing Before 12 pt, After 6 pt.
    b.paragraph([run("आज गाँव-गाँव तक इंटरनेट पहुँच रहा है। लोग मोबाइल फोन से बैंकिंग, बिल भुगतान और सरकारी योजनाओं की जानकारी आसानी से प्राप्त कर रहे हैं।")]),
    // 3 Q6: hyperlink on "DigiLocker".
    b.paragraph([run("DigiLocker में नागरिक अपने महत्वपूर्ण दस्तावेज, जैसे अंकतालिका और ड्राइविंग लाइसेंस, सुरक्षित रूप से ऑनलाइन रख सकते हैं।")]),
    // 4-7 Q4: the list -> Multilevel 1. a. i., "UPI" at level 2.
    b.item("ई-गवर्नेंस"), b.item("डिजिटल भुगतान"), b.item("UPI"), b.item("डिजिटल साक्षरता"),
    // Q11-Q14: the table.
    b.table([["सेवा", "शुरुआत", "उपयोग"], ["DigiLocker", "2015", "दस्तावेज"], ["BHIM", "2016", "भुगतान"], ["UMANG", "2017", "सरकारी सेवाएँ"]]),
    b.end(),
  ];
  const questions = [
    { instruction: "प्रथम पैराग्राफ (digital india is…) को Change Case से Capitalize Each Word कीजिए।",
      criteria: [{ rule: "text", kind: "body", place: 0, find: "Digital India Is A Campaign Of The Government Of India To Make Public Services Available To Every Citizen Through The Internet.", caseSensitive: true }],
      solution: "1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. HOME → **Change Case (Aa ▾)** → **Capitalize Each Word**।\n\nजाँच: हर शब्द का पहला अक्षर बड़ा (Digital India Is A …)।" },
    { instruction: "द्वितीय पैराग्राफ को Character Spacing Condensed 1 pt दीजिए।",
      criteria: [words(1, { charSpacing: [-1] })],
      solution: "1. द्वितीय पैराग्राफ सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → **Advanced** टैब → Spacing: **Condensed**, By: **1 pt** → **OK**।\n\nजाँच: अक्षर पास-पास आ जाएँ।" },
    { instruction: "तृतीय पैराग्राफ में Spacing Before 12 pt एवं Spacing After 6 pt दीजिए।",
      criteria: [value(2, "attrs.marginTop", { regex: "^12(\\.0*)?pt$" }), value(2, "attrs.marginBottom", { regex: "^6(\\.0*)?pt$" })],
      solution: "1. तृतीय पैराग्राफ में क्लिक करें।\n2. HOME → Paragraph ग्रुप **↘** → Spacing में **Before: 12 pt**, **After: 6 pt** → **OK**।\n\nजाँच: पैराग्राफ के ऊपर ज़्यादा और नीचे कम जगह।" },
    { instruction: "दी गई सूची (ई-गवर्नेंस…) को Multilevel List 1) a) i) में बदलिए एवं \"UPI\" को दूसरे स्तर (Level 2) पर कीजिए।",
      // Multilevel List > 1) a) i) saves "multilevel-paren"; Increase Indent makes the item level "2".
      criteria: [4, 5, 6, 7].map((place) => value(place, "attrs.listStyle", ["multilevel-paren"])).concat([value(6, "attrs.listLevel", ["2", 2])]),
      solution: "1. पूरी सूची सेलेक्ट करें → HOME → **Multilevel List ▾** → **1) a) i)** वाला चुनें।\n2. \"UPI\" वाली लाइन में क्लिक करें → **Increase Indent** (या Tab)।\n\nजाँच: UPI के आगे \"a)\" आए।" },
    { instruction: "डॉक्यूमेंट में Insert टैब से Cover Page जोड़िए।",
      // A cover page with any text (migration 202611290080: the cover page is not counted as body text).
      criteria: [{ rule: "run", kind: "cover-page", props: {} }],
      solution: "1. INSERT → **Cover Page ▾** → कोई भी कवर पेज चुनें।\n\nजाँच: डॉक्यूमेंट के शुरू में नया कवर पेज।" },
    { instruction: "चतुर्थ पैराग्राफ के शब्द \"DigiLocker\" पर https://www.digilocker.gov.in का Hyperlink लगाइए।",
      criteria: [{ rule: "text", kind: "body", place: 3, find: "DigiLocker", props: { href: { regex: "^(https?://)?(www\\.)?digilocker\\.gov\\.in/?$" } } }],
      solution: "1. चतुर्थ पैराग्राफ में \"DigiLocker\" शब्द सेलेक्ट करें।\n2. INSERT → **Hyperlink** (Ctrl+K) → Address: **https://www.digilocker.gov.in** → **OK**।\n\nजाँच: शब्द नीला व अंडरलाइन।" },
    { instruction: "हेडर में Date & Time को yyyy-MM-dd (उदा. 2026-11-29) फॉर्मेट में इन्सर्ट कीजिए।",
      // Any date in that format (the date is the day the student does it).
      criteria: [{ rule: "run", kind: "header", props: { field: ["date-time"], text: { regex: "^\\s*\\d{4}-\\d{2}-\\d{2}\\s*$" } } }],
      solution: "1. INSERT → **Header ▾** → **Blank** (या हेडर पर डबल क्लिक)।\n2. INSERT → **Date & Time** → **yyyy-MM-dd** वाला फॉर्मेट (जैसे 2026-11-29) → **OK**।\n3. **Close Header and Footer**।\n\nजाँच: हेडर में आज की तारीख।" },
    { instruction: "Custom Watermark से \"SAMPLE\" टेक्स्ट वाटरमार्क लगाइए जिसका रंग Red एवं लेआउट Horizontal हो।",
      criteria: [page("watermark", { regex: "^\\s*sample\\s*$" }), page("watermarkColor", ["FF0000"]), page("watermarkLayout", ["horizontal"])],
      solution: "1. DESIGN → **Watermark ▾** → **Custom Watermark…**।\n2. **Text watermark** → Text: **SAMPLE**, Color: **Red**, Layout: **Horizontal** → **OK**।\n\nजाँच: पेज पर सीधा लाल \"SAMPLE\"।" },
    { instruction: "पेज को दो कॉलम (Two Columns) में कीजिए।",
      criteria: [page("columnCount", ["2", 2])],
      solution: "1. PAGE LAYOUT → **Columns ▾** → **Two**।\n\nजाँच: टेक्स्ट दो कॉलम में।" },
    { instruction: "डॉक्यूमेंट में Line Numbers (Continuous) लगाइए।",
      criteria: [0, 1, 2, 3].map((place) => value(place, "attrs.lineNumbers", [true])),
      solution: "1. PAGE LAYOUT → **Line Numbers ▾** → **Continuous**।\n\nजाँच: हर लाइन के बाईं ओर क्रमांक।" },
    { instruction: "टेबल के Table Style Options में Last Column एवं Banded Columns को चालू (Tick) कीजिए।",
      criteria: [table({ attrs: { lastColumn: [true], bandedColumns: [true] } })],
      solution: "1. टेबल में क्लिक करें।\n2. TABLE TOOLS → **DESIGN** → Table Style Options में **Last Column** ✔ और **Banded Columns** ✔।\n\nजाँच: अंतिम कॉलम और बारी-बारी कॉलम अलग दिखें।" },
    { instruction: "टेबल पर Table Style \"Grid Table 4 - Accent 1\" लगाइए।",
      criteria: [table({ attrs: { tableStyle: ["grid-4-accent-1"] } })],
      solution: "1. टेबल में क्लिक करें।\n2. TABLE TOOLS → **DESIGN** → Table Styles में **Grid Table 4 - Accent 1** चुनें।\n\nजाँच: टेबल नीली ग्रिड स्टाइल में।" },
    { instruction: "टेबल के अंतिम कॉलम के दाईं ओर एक नया कॉलम (Insert Right) जोड़िए।",
      criteria: [table({ columns: 4 })],
      solution: "1. टेबल के अंतिम कॉलम (उपयोग) की किसी सेल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Insert Right**।\n\nजाँच: टेबल में 4 कॉलम।" },
    { instruction: "टेबल की प्रथम पंक्ति (Row) की सभी सेल को Merge कीजिए।",
      // The first cell spans the whole row: 4 columns after Q13 (3 when merged before the new column was added).
      criteria: [table({ onlyRow: 0, onlyColumn: 0, cellProps: { colspan: [3, 4] } })],
      solution: "1. टेबल की पूरी पहली पंक्ति सेलेक्ट करें।\n2. TABLE TOOLS → **LAYOUT** → **Merge Cells**।\n\nजाँच: पहली पंक्ति एक ही सेल।" },
    { instruction: "VIEW टैब से डॉक्यूमेंट को Web Layout व्यू में कीजिए।",
      criteria: [page("view.mode", ["web"])],
      solution: "1. VIEW → Views ग्रुप → **Web Layout**।\n\nजाँच: पेज वेब पेज की तरह पूरी चौड़ाई में।" },
  ];
  return { title: "EFFICIENCY TEST 13", topic: "डिजिटल इंडिया", matter: matterOf(paragraphs), questions };
}

const tests = [test13()];
writeFileSync("tests/fixtures/hindi-word-tests-13-16-new.json", JSON.stringify({ tests }, null, 2));
console.log(tests.map((t) => `${t.title}: ${t.questions.length} questions`).join("\n"));

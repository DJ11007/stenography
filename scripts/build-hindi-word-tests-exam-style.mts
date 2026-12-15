// Builds the REAL-EXAM-STYLE papers of Hindi Word EFFICIENCY TESTS 13-16 (owner, 30 Nov 2026). The real RSMSSB LDC
// papers (3 and 4 Sept 2019, as remembered by students) mix "remove the formatting the paper already has" questions
// (watermark, page colour, page number, double strikethrough, emboss) with formatting two paragraphs / two table
// columns at once. So each paper starts already formatted: its practice document carries "startDocument" (migration
// 202611300070), built in the real editor and saved in tests/fixtures/hindi-word-test-<n>-exam-start.json.
// Test 13 follows the 4 Sept 2019 paper. Checks are written by hand and verified on a Model Answer solved in the
// real editor (tests/fixtures/hindi-word-test-<n>-exam-model.json).
// Writes tests/fixtures/hindi-word-tests-exam-style.json (dev harness ?test=13e, migration builder).
//   node scripts/build-hindi-word-tests-exam-style.mts
import { existsSync, readFileSync, writeFileSync } from "node:fs";

type Run = { text: string; bold: boolean; italic: boolean; underline: boolean; strike: boolean; color: string | null; highlight: string | null; fontSize: number; fontFamily: string };
const run = (text: string, extra: Partial<Run> = {}): Run => ({ text, bold: false, italic: false, underline: false, strike: false, color: null, highlight: null, fontSize: 14, fontFamily: "Mangal", ...extra });

function paperBuilder() {
  let id = 0;
  const base = (type: string, runs: Run[], extra: Record<string, unknown> = {}) => ({ id: `matter-p-${++id}`, type, paragraphNumber: id, listGroup: null, runs, alignment: "justify", leftIndent: 0, rightIndent: 0, lineSpacing: 1.15, spaceBefore: 0, spaceAfter: 8, ...extra });
  return {
    paragraph: (runs: Run[], extra: Record<string, unknown> = {}) => base("paragraph", runs, extra),
    table: (rows: string[][]) => ({ id: `matter-p-${++id}`, type: "table", rows, cellFonts: rows.map((row) => row.map(() => "Mangal")), cellSizes: rows.map((row) => row.map(() => 12)) }),
    end: () => base("paragraph", [run("", { fontFamily: "Segoe UI", fontSize: 12 })], { alignment: "left" }),
  };
}
const matterOf = (paragraphs: { type: string; runs?: Run[] }[], startFile: string) => {
  const start = existsSync(startFile) ? JSON.parse(readFileSync(startFile, "utf8")) : undefined;
  return {
    schemaVersion: "1", language: "Hindi", paragraphs, warnings: [],
    formattingSummary: { paragraphs: paragraphs.length, runs: paragraphs.length, italicParagraphs: 0, justifiedParagraphs: 0, listItems: 0, tables: paragraphs.filter((p) => p.type === "table").length, fonts: ["Mangal", "Segoe UI"] },
    ...(start ? { startDocument: { ...start, operations: [], savedAt: "1970-01-01T00:00:00.000Z" } } : {}),
  };
};

// Rule helpers. Body places count the paragraphs that have text, in order; tables are counted apart (place 0 ...).
const value = (place: number, target: string, spec: unknown) => ({ rule: "value", kind: "body", place, target: `blocks.0.${target}`, spec });
const words = (place: number, props: Record<string, unknown>) => ({ rule: "words", kind: "body", place, props });
const page = (key: string, spec: unknown) => ({ rule: "value", target: `pageLayout.${key}`, spec });
const text = (place: number, find: string, extra: Record<string, unknown> = {}) => ({ rule: "text", kind: "body", place, find, ...extra });
const column = (onlyColumn: number, cellProps: Record<string, unknown>) => ({ rule: "table", place: 0, onlyColumn, cellProps });
const row = (onlyRow: number, cellProps: Record<string, unknown>) => ({ rule: "table", place: 0, onlyRow, cellProps });
// "Any colour except black and white" (the editor's default text colour is 020618).
const anyColour = { regex: "^(?!(000000|FFFFFF|020618)$)[0-9A-Fa-f]{6}$" };

// ---------------------------------------------------------------- Test 13: डिजिटल इंडिया (RSMSSB LDC, 4 Sept 2019 pattern)
// Starts with: watermark CONFIDENTIAL, a light page colour, a header (size 12), a page number in the footer and the
// 3rd paragraph in double strikethrough. (The exam's Emboss/Engrave-a-table-column questions are left out: a table
// cell's Emboss is not kept when the document is saved and reopened -- cell formats have no emboss yet.)
function test13() {
  const b = paperBuilder();
  const paragraphs = [
    b.paragraph([run("डिजिटल इंडिया भारत सरकार का एक प्रमुख कार्यक्रम है, जिसकी शुरुआत 1 जुलाई 2015 को हुई थी। इसका उद्देश्य देश को डिजिटल रूप से सशक्त समाज और ज्ञान आधारित अर्थव्यवस्था में बदलना है।")]),
    b.paragraph([run("इस कार्यक्रम के अंतर्गत गाँव-गाँव तक ब्रॉडबैंड इंटरनेट पहुँचाने का कार्य किया जा रहा है। भारतनेट परियोजना के द्वारा हजारों ग्राम पंचायतों को ऑप्टिकल फाइबर से जोड़ा गया है।")]),
    b.paragraph([run("आज नागरिक मोबाइल फोन से बैंकिंग, बिल भुगतान, टिकट बुकिंग और सरकारी योजनाओं की जानकारी आसानी से प्राप्त कर रहे हैं। UPI ने डिजिटल भुगतान को सरल और सुरक्षित बना दिया है।")]),
    b.paragraph([run("डिजिटल साक्षरता अभियान के माध्यम से लोगों को कंप्यूटर और इंटरनेट का उपयोग सिखाया जा रहा है, ताकि हर नागरिक इस डिजिटल क्रांति का लाभ उठा सके।")]),
    b.table([["सेवा", "शुरुआत", "विभाग", "उपयोग"], ["DigiLocker", "2015", "इलेक्ट्रॉनिकी मंत्रालय", "दस्तावेज सुरक्षित रखना"], ["BHIM", "2016", "NPCI", "डिजिटल भुगतान"], ["UMANG", "2017", "इलेक्ट्रॉनिकी मंत्रालय", "सरकारी सेवाएँ"], ["CoWIN", "2021", "स्वास्थ्य मंत्रालय", "टीकाकरण पंजीकरण"]]),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const questions = [
    q("पृष्ठ पर दिया गया वॉटरमार्क (CONFIDENTIAL) हटाइए।",
      "1. DESIGN → **Watermark ▾** → **Remove Watermark**।\n\nजाँच: पेज पर CONFIDENTIAL न दिखे।",
      [page("watermark", [null, ""])]),
    q("पृष्ठ का पेज कलर (Page Color) हटाइए।",
      "1. DESIGN → **Page Color ▾** → **No Color**।\n\nजाँच: पेज सफ़ेद।",
      [page("backgroundColor", [null, "", "FFFFFF"])]),
    q("फुटर (Footer) में दिया गया पेज नम्बर हटाइए।",
      "1. INSERT → **Page Number ▾** → **Remove Page Numbers**।\n   (या फुटर पर डबल क्लिक करके पेज नम्बर सेलेक्ट कर Delete)\n\nजाँच: पेज के नीचे नम्बर न दिखे।",
      // No page number "1" left in the footer -- nor moved into the header (whose text has no digits). A paper
      // without any footer block (Remove Page Numbers) passes too.
      [{ rule: "text", kind: "footer", find: "1", minCount: 0, maxCount: 0 }, { rule: "text", kind: "header", find: "1", minCount: 0, maxCount: 0 }]),
    q("तृतीय पैराग्राफ से डबल स्ट्राइकथ्रू (Double Strikethrough) इफेक्ट हटाइए।",
      "1. तृतीय पैराग्राफ सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → Effects में **Double strikethrough** ☐ (टिक हटाएँ) → **OK**।\n\nजाँच: शब्दों के बीच की दोहरी लाइन हट जाए।",
      [words(2, { doubleStrike: [false, null], strike: [false, null] })]),
    q("पृष्ठ पर केवल बाईं ओर (Left) पेज बॉर्डर लगाइए।",
      "1. DESIGN → **Page Borders**।\n2. Setting: **Box** चुनें, फिर Preview में ऊपर, नीचे व दाईं ओर की लाइन पर क्लिक करके उन्हें हटा दें (केवल बाईं लाइन रहे) → **OK**।\n\nजाँच: पेज के केवल बाईं ओर लाइन।",
      [page("border", { regex: "sides:left$" })]),
    q("प्रथम व चतुर्थ पैराग्राफ का फॉन्ट कलर बदलिए – Black व White के अलावा कोई भी रंग।",
      "1. प्रथम पैराग्राफ सेलेक्ट करें, **Ctrl** दबाकर चतुर्थ पैराग्राफ भी सेलेक्ट करें।\n2. HOME → **Font Color ▾** → कोई भी रंग (Black / White नहीं)।\n\nजाँच: दोनों पैराग्राफ रंगीन।",
      [words(0, { color: anyColour }), words(3, { color: anyColour })]),
    q("द्वितीय व तृतीय पैराग्राफ में Spacing After 10 pt दीजिए।",
      "1. द्वितीय व तृतीय पैराग्राफ सेलेक्ट करें।\n2. HOME → Paragraph ग्रुप **↘** → Spacing **After: 10 pt** → **OK**।\n\nजाँच: दोनों पैराग्राफ के नीचे थोड़ी ज़्यादा जगह।",
      [value(1, "attrs.marginBottom", { regex: "^10(\\.0*)?pt$" }), value(2, "attrs.marginBottom", { regex: "^10(\\.0*)?pt$" })]),
    q("प्रथम व चतुर्थ पैराग्राफ को इटैलिक (Italic) कीजिए।",
      "1. प्रथम पैराग्राफ सेलेक्ट करें, **Ctrl** दबाकर चतुर्थ पैराग्राफ भी।\n2. HOME → **Italic** (Ctrl+I)।\n\nजाँच: दोनों पैराग्राफ तिरछे।",
      [words(0, { italic: [true] }), words(3, { italic: [true] })]),
    q("प्रथम व तृतीय पैराग्राफ में टॉप बॉर्डर (Top Border) लगाइए।",
      "1. प्रथम पैराग्राफ में क्लिक करें → HOME → **Borders ▾** → **Top Border**।\n2. तृतीय पैराग्राफ में क्लिक करें → **Top Border**।\n\nजाँच: दोनों पैराग्राफ के ऊपर एक लाइन।",
      [value(0, "attrs.border", { regex: "(^|sides:|,)top(,|$)|^top$" }), value(2, "attrs.border", { regex: "(^|sides:|,)top(,|$)|^top$" })]),
    q("टेबल के प्रथम व द्वितीय स्तंभ (Column) को बोल्ड (Bold) कीजिए।",
      "1. टेबल का प्रथम व द्वितीय स्तंभ सेलेक्ट करें।\n2. HOME → **Bold** (Ctrl+B)।\n\nजाँच: दोनों स्तंभ मोटे अक्षरों में।",
      [column(0, { bold: [true] }), column(1, { bold: [true] })]),
    q("प्रथम व तृतीय पैराग्राफ की लाइन स्पेसिंग डबल (Double / 2.0) कीजिए।",
      "1. प्रथम पैराग्राफ सेलेक्ट करें, **Ctrl** दबाकर तृतीय पैराग्राफ भी।\n2. HOME → **Line and Paragraph Spacing ▾** → **2.0** (या Paragraph ↘ → Line spacing: **Double**)।\n\nजाँच: दोनों पैराग्राफ की लाइनों में ज़्यादा दूरी।",
      [value(0, "attrs.lineHeight", { regex: "^2(\\.0*)?$" }), value(2, "attrs.lineHeight", { regex: "^2(\\.0*)?$" })]),
    q("टेबल की प्रथम पंक्ति (Row) में बैकग्राउंड कलर (Shading) दीजिए – Black व White के अलावा कोई भी रंग।",
      "1. टेबल की प्रथम पंक्ति सेलेक्ट करें।\n2. TABLE TOOLS → **DESIGN** → **Shading ▾** → कोई भी रंग (Black / White नहीं)।\n\nजाँच: पहली पंक्ति रंगीन।",
      [row(0, { shading: anyColour })]),
    q("हेडर (Header) के टेक्स्ट का फॉन्ट साइज 20 कीजिए।",
      "1. हेडर पर डबल क्लिक करें, हेडर का टेक्स्ट सेलेक्ट करें।\n2. HOME → Font Size: **20**।\n3. **Close Header and Footer**।\n\nजाँच: हेडर का टेक्स्ट बड़ा।",
      [{ rule: "run", kind: "header", props: { fontSize: [20], text: { regex: "\\S" } } }]),
    q("पृष्ठ का गटर मार्जिन (Gutter) 1\" कीजिए।",
      "1. PAGE LAYOUT → **Margins ▾** → **Custom Margins…**।\n2. Gutter: **1\"** → **OK**।\n\nजाँच: पेज के बाईं ओर अतिरिक्त जगह।",
      [page("gutter", { regex: "^(25\\.4|2\\.54|1)(0*)(mm|cm|in)?$" })]),
    q("पृष्ठ का साइज लीगल (Legal) कीजिए।",
      "1. PAGE LAYOUT → **Size ▾** → **Legal** (21.59 cm × 35.56 cm)।\n\nजाँच: पेज लंबा।",
      [page("aspectRatio", { regex: "^21\\.59 ?/ ?35\\.56$" })]),
  ];
  return { title: "EFFICIENCY TEST 13", topic: "डिजिटल इंडिया", pattern: "RSMSSB LDC 4 Sept 2019", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-13-exam-start.json"), questions };
}

// ---------------------------------------------------------------- Test 22: शिक्षा (RSMSSB LDC 3 Sept 2019, all 17 questions)
// A NEW previous-year test (owner, 30 Nov 2026), question for question from the paper students remembered (Eagle Eye
// Academy notes: "15 questions came", 17 listed -- all 17 kept). Starts with: watermark, page colour, page border, a
// header, an embossed footer ("remove the Engrave effect": the editor -- like Word 2013's Font dialog -- has Emboss
// under Text Effects, not Engrave) and the 1st paragraph struck through. The table's 1st column is English (Small Caps
// only shows on English letters); "शिक्षा" is the word to Find and highlight.
function test22() {
  const b = paperBuilder();
  const paragraphs = [
    // 0: starts struck through (Q8); Q16 left/right indent 0.5"; "शिक्षा" x2.
    b.paragraph([run("शिक्षा किसी भी देश के विकास की नींव होती है। अच्छी शिक्षा से ही नागरिक अपने अधिकारों और कर्तव्यों को समझ पाते हैं।", { strike: true })]),
    // 1: Q9 bullet, Q12 background colour; "शिक्षा" x1.
    b.paragraph([run("भारत सरकार ने 6 से 14 वर्ष तक के सभी बच्चों के लिए निःशुल्क और अनिवार्य शिक्षा का अधिकार दिया है।")]),
    // 2: Q13 font colour; "शिक्षा" x1.
    b.paragraph([run("नई राष्ट्रीय शिक्षा नीति 2020 में मातृभाषा में पढ़ाई, कौशल विकास और डिजिटल साधनों के उपयोग पर विशेष बल दिया गया है।")]),
    // 3: Q9 bullet, Q12 background colour; "शिक्षा" x1.
    b.paragraph([run("राजस्थान में बालिका शिक्षा को बढ़ावा देने के लिए छात्राओं को साइकिल, छात्रवृत्ति और निःशुल्क पाठ्य-पुस्तकें दी जाती हैं।")]),
    b.table([["Scheme", "वर्ष", "मंत्रालय", "उद्देश्य"], ["Samagra Shiksha", "2018", "शिक्षा मंत्रालय", "विद्यालयी शिक्षा में सुधार"], ["Mid Day Meal", "1995", "शिक्षा मंत्रालय", "बच्चों को पोषण"], ["Beti Bachao Beti Padhao", "2015", "महिला एवं बाल विकास", "बालिका शिक्षा"], ["PM Shri Schools", "2022", "शिक्षा मंत्रालय", "आदर्श विद्यालय"]]),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const words4 = { regex: "^(?!(000000|FFFFFF|020618)$)[0-9A-Fa-f]{6}$" };
  // Paragraph shading is saved as "rgb(r, g, b)" (or hex): any colour but black and white.
  const shade = { regex: "^(rgb\\((?!(0, ?0, ?0|255, ?255, ?255)\\))[0-9]{1,3}, ?[0-9]{1,3}, ?[0-9]{1,3}\\)|(?!(000000|FFFFFF)$)[0-9A-Fa-f]{6})$" };
  const questions = [
    q("टेबल के द्वितीय (वर्ष) एवं चतुर्थ (उद्देश्य) स्तंभ को बोल्ड (Bold) कीजिए।",
      "1. टेबल का द्वितीय स्तंभ सेलेक्ट करें, **Ctrl** दबाकर चतुर्थ स्तंभ भी (या एक-एक करके)।\n2. HOME → **Bold** (Ctrl+B)।\n\nजाँच: केवल ये दो स्तंभ बोल्ड।",
      [column(1, { bold: [true] }), column(3, { bold: [true] })]),
    q("पृष्ठ का साइज A5 कीजिए।",
      "1. PAGE LAYOUT → **Size ▾** → **A5** (14.8 cm × 21 cm)।\n\nजाँच: पेज छोटा।",
      [page("aspectRatio", { regex: "^(14\\.8 ?/ ?21|21 ?/ ?14\\.8)$" })]),
    q("पृष्ठ का ओरिएंटेशन लैंडस्केप (Landscape) कीजिए।",
      "1. PAGE LAYOUT → **Orientation ▾** → **Landscape**।\n\nजाँच: पेज आड़ा।",
      // Landscape whatever the paper size (width / height of each paper turned sideways).
      [page("aspectRatio", { regex: "^(21 ?/ ?14\\.8|29\\.7 ?/ ?21|1\\.414 ?/ ?1|27\\.94 ?/ ?21\\.59|35\\.56 ?/ ?21\\.59|26\\.67 ?/ ?18\\.41|25\\.7 ?/ ?18\\.2|42 ?/ ?29\\.7|21\\.59 ?/ ?13\\.97)$" })]),
    q("पृष्ठ का Bottom मार्जिन 0.96\" एवं Right मार्जिन 0.98\" कीजिए।",
      "1. PAGE LAYOUT → **Margins ▾** → **Custom Margins…**।\n2. Bottom: **0.96\"**, Right: **0.98\"** → **OK**।\n\nजाँच: नीचे व दाईं ओर का मार्जिन बदल जाए।",
      // Saved as "top right bottom left" in mm: 0.98" = 24.89 mm, 0.96" = 24.38 mm.
      [page("padding", { regex: "^\\S+ 24\\.(89|9)mm 24\\.(38|4)mm \\S+$" })]),
    q("पृष्ठ पर दिया गया वॉटरमार्क हटाइए।",
      "1. DESIGN → **Watermark ▾** → **Remove Watermark**।\n\nजाँच: पेज पर वॉटरमार्क न दिखे।",
      [page("watermark", [null, ""])]),
    q("पृष्ठ का हेडर (Header) हटाइए।",
      "1. INSERT → **Header ▾** → **Remove Header**।\n\nजाँच: पेज के ऊपर का टेक्स्ट हट जाए।",
      [{ rule: "text", kind: "header", find: "शिक्षा", minCount: 0, maxCount: 0 }]),
    q("फुटर (Footer) के टेक्स्ट से एम्बॉस (Emboss) इफेक्ट हटाइए (टेक्स्ट वही रहे)।",
      "1. फुटर पर डबल क्लिक करें, फुटर का टेक्स्ट सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** → **Text Effects…** → **Emboss** ☐ (टिक हटाएँ) → **OK** → **OK**।\n3. **Close Header and Footer**।\n\nजाँच: फुटर का टेक्स्ट सामान्य दिखे।",
      // Every word of the footer without Emboss, and the footer text still there.
      [{ rule: "words", kind: "footer", props: { emboss: [false, null] } }, { rule: "text", kind: "footer", find: "पढ़ें" }]),
    q("प्रथम पैराग्राफ से स्ट्राइकथ्रू (Strikethrough) इफेक्ट हटाइए।",
      "1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. HOME → **Strikethrough (abc)** बटन पर क्लिक करें।\n\nजाँच: शब्दों के बीच की लाइन हट जाए।",
      [words(0, { strike: [false, null], doubleStrike: [false, null] })]),
    q("द्वितीय व चतुर्थ पैराग्राफ पर बुलेट (Bullets) लगाइए।",
      "1. द्वितीय पैराग्राफ में क्लिक करें → HOME → **Bullets** (●)।\n2. चतुर्थ पैराग्राफ में क्लिक करें → **Bullets**।\n\nजाँच: केवल इन दो पैराग्राफ के आगे बुलेट।",
      [value(1, "attrs.listStyle", { regex: "^bullet" }), value(3, "attrs.listStyle", { regex: "^bullet" })]),
    q("टेबल के प्रथम स्तंभ (Scheme) को स्मॉल कैप्स (Small Caps) कीजिए।",
      "1. टेबल का प्रथम स्तंभ सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → Effects में **Small caps** ✔ → **OK**।\n\nजाँच: अंग्रेज़ी के छोटे अक्षर छोटे कैपिटल में दिखें।",
      [column(0, { smallCaps: [true] })]),
    q("पूरे डॉक्यूमेंट में शब्द \"शिक्षा\" को Find करके सभी को हाईलाइट (Highlight) कीजिए।",
      "1. HOME → **Find** (Ctrl+F) से \"शिक्षा\" खोजें।\n2. हर \"शिक्षा\" को सेलेक्ट करके HOME → **Text Highlight Color** (कोई भी रंग)।\n   (या Replace → Find what: शिक्षा, Replace with: शिक्षा, More → Format → Highlight → Replace All)\n\nजाँच: पैराग्राफ में हर \"शिक्षा\" हाईलाइट।",
      // All 5 "शिक्षा" of the paragraphs highlighted (any colour); the table's are welcome but not needed.
      [{ rule: "text", kind: "body", find: "शिक्षा", minCount: 5, props: { highlight: { regex: "^[0-9A-Fa-f]{6}$" } } }]),
    q("द्वितीय व चतुर्थ पैराग्राफ में बैकग्राउंड कलर (Shading) दीजिए – Black व White के अलावा कोई भी रंग।",
      "1. द्वितीय पैराग्राफ में क्लिक करें → HOME → **Shading ▾** → कोई भी रंग।\n2. चतुर्थ पैराग्राफ में भी यही करें।\n\nजाँच: दोनों पैराग्राफ के पीछे रंग।",
      [value(1, "attrs.backgroundColor", shade), value(3, "attrs.backgroundColor", shade)]),
    q("तृतीय पैराग्राफ का फॉन्ट कलर बदलिए – Black व White के अलावा कोई भी रंग।",
      "1. तृतीय पैराग्राफ सेलेक्ट करें।\n2. HOME → **Font Color ▾** → कोई भी रंग (Black / White नहीं)।\n\nजाँच: अक्षर रंगीन।",
      [words(2, { color: words4 })]),
    q("पृष्ठ का पेज कलर (Page Color) हटाइए।",
      "1. DESIGN → **Page Color ▾** → **No Color**।\n\nजाँच: पेज सफ़ेद।",
      [page("backgroundColor", [null, "", "FFFFFF"])]),
    q("टेबल की हेडर रो (प्रथम पंक्ति) को Center अलाइन कीजिए।",
      "1. टेबल की प्रथम पंक्ति सेलेक्ट करें।\n2. HOME → **Center** (Ctrl+E) या TABLE TOOLS → LAYOUT → **Align Center**।\n\nजाँच: पहली पंक्ति का टेक्स्ट बीच में।",
      [row(0, { align: ["center"] })]),
    q("प्रथम पैराग्राफ में Left एवं Right इंडेंट 0.5\" दीजिए।",
      "1. प्रथम पैराग्राफ में क्लिक करें।\n2. HOME → Paragraph ग्रुप **↘** → Indentation: **Left 0.5\"**, **Right 0.5\"** → **OK**।\n\nजाँच: पैराग्राफ दोनों ओर से अंदर।",
      [value(0, "attrs.marginLeft", { regex: "^(0\\.5\\d*in|0\\.49\\d*in|36pt|0\\.5\")$" }), value(0, "attrs.marginRight", { regex: "^(0\\.5\\d*in|0\\.49\\d*in|36pt|0\\.5\")$" })]),
    q("पृष्ठ का पेज बॉर्डर (Page Border) हटाइए।",
      "1. DESIGN → **Page Borders** → Setting: **None** → **OK**।\n\nजाँच: पेज के चारों ओर की लाइन हट जाए।",
      [page("border", [null, "", "none"])]),
  ];
  return { title: "EFFICIENCY TEST 22", topic: "शिक्षा", pattern: "RSMSSB LDC 3 Sept 2019", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-22-exam-start.json"), questions };
}

// ---------------------------------------------------------------- Test 23: भारतीय डाक (owner, 9 Dec 2026)
// A NEW paper: only Word 2013 options Hindi Tests 1-22 never asked, and only ones this editor already does (the
// owner's list: docs/word-tests/hindi-word-test-23.md). Plain starting document. Paragraph places: 0-2 Hindi,
// 3 English ("in" x3 as a whole word, "India"/"Indian"/"information" must stay), 4-7 the list, 8 the last
// paragraph; table 0 the given table, table 1 the Quick Table the student inserts.
function test23() {
  const b = paperBuilder();
  const paragraphs = [
    b.paragraph([run("भारतीय डाक विभाग की स्थापना 1 अक्टूबर 1854 को हुई थी। आज भारत में डेढ़ लाख से अधिक डाकघर हैं, जो विश्व का सबसे बड़ा डाक नेटवर्क है।")]),
    b.paragraph([run("गाँव-गाँव तक पत्र, मनीऑर्डर और पार्सल पहुँचाने का कार्य डाकिया करता है। डाकघर बचत बैंक में ग्रामीण लोग अपना धन सुरक्षित रूप से जमा करते हैं।")]),
    b.paragraph([run("इंडिया पोस्ट पेमेंट्स बैंक ने 2019-2026 के बीच घर-घर बैंकिंग सेवा का तेज़ी से विस्तार किया है।")]),
    b.paragraph([run("India Post works in every village in India. Indian citizens get information in Hindi and English.", { fontFamily: "Times New Roman" })]),
    b.paragraph([run("स्पीड पोस्ट")], { alignment: "left", spaceAfter: 0 }),
    b.paragraph([run("रजिस्टर्ड पोस्ट")], { alignment: "left", spaceAfter: 0 }),
    b.paragraph([run("डाक जीवन बीमा")], { alignment: "left", spaceAfter: 0 }),
    b.paragraph([run("सुकन्या समृद्धि योजना")], { alignment: "left" }),
    b.paragraph([run("डाक टिकटों के संग्रह के शौक को फिलैटली कहते हैं। भारत का पहला डाक टिकट 1852 में सिंध डाक के नाम से जारी हुआ था।")]),
    b.table([["सेवा", "शुरुआत", "शुल्क (₹)", "समय"], ["स्पीड पोस्ट", "1986", "41", "1-3 दिन"], ["रजिस्टर्ड पोस्ट", "1854", "22", "3-5 दिन"], ["पार्सल", "1854", "50", "4-7 दिन"], ["मनीऑर्डर", "1880", "5%", "2-4 दिन"]]),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const questions = [
    q("प्रथम पैराग्राफ पर Text Effects से \"Fill - Gold, Accent 4, Soft Bevel\" इफेक्ट लगाइए।",
      "1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. HOME → **Text Effects and Typography (A ▾)** → **Fill - Gold, Accent 4, Soft Bevel**।\n\nजाँच: अक्षर सुनहरे (Gold) रंग में।",
      [words(0, { color: ["FFC000"] })]),
    q("पूरे डॉक्यूमेंट में शब्द \"in\" को Find whole words only से \"on\" से Replace All कीजिए (\"India\", \"Indian\", \"information\" न बदलें)।",
      "1. HOME → **Replace** (Ctrl+H)।\n2. Find what: **in**, Replace with: **on**।\n3. **More >>** → **Find whole words only** ✔ → **Replace All** → OK → Close।\n\nजाँच: केवल अलग शब्द \"in\" बदले; India, Indian, information वही रहें।",
      // The 3 whole-word "in" became "on"; India (x2), Indian and information are untouched.
      [text(3, "works on every village on India. Indian citizens get information on Hindi", { caseSensitive: true })]),
    q("चतुर्थ पैराग्राफ (India Post works…) को Font डायलॉग से Underline style \"Words only\" दीजिए।",
      "1. चतुर्थ पैराग्राफ सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → Underline style: **Words only** → **OK**।\n\nजाँच: केवल शब्दों के नीचे लाइन, शब्दों के बीच की खाली जगह पर नहीं।",
      [words(3, { underline: [true], underlineWordsOnly: [true] })]),
    q("दी गई सूची (स्पीड पोस्ट … सुकन्या समृद्धि योजना) पर Arrow (➤) बुलेट लगाइए।",
      "1. सूची की चारों लाइनें सेलेक्ट करें।\n2. HOME → **Bullets ▾** → Bullet Library से **Arrow (➤)** बुलेट।\n\nजाँच: चारों लाइनों के आगे तीर वाली बुलेट।",
      [4, 5, 6, 7].map((place) => value(place, "attrs.listStyle", ["bullet-arrow"]))),
    q("तृतीय पैराग्राफ में \"2019-2026\" के हाइफ़न (-) की जगह INSERT → Symbol → Special Characters से En Dash (–) लगाइए।",
      "1. \"2019-2026\" में हाइफ़न (-) सेलेक्ट करें।\n2. INSERT → **Symbol ▾** → **More Symbols…** → **Special Characters** टैब → **En Dash** → **Insert** → **Close**।\n\nजाँच: 2019–2026 (थोड़ी लंबी डैश)।",
      [text(2, "2019\u20132026")]),
    q("डॉक्यूमेंट के अंत में INSERT → Table → Quick Tables से \"Tabular List\" टेबल इन्सर्ट कीजिए।",
      "1. डॉक्यूमेंट के अंत (अंतिम खाली लाइन) में क्लिक करें।\n2. INSERT → **Table ▾** → **Quick Tables** → **Tabular List**।\n\nजाँच: अंत में ITEM / NEEDED वाली टेबल।",
      [{ rule: "text", kind: "body", find: "Paper pads" }, { rule: "text", kind: "body", find: "NEEDED" }]),
    q("DESIGN → Watermark → Custom Watermark से Text \"INDIA POST\", Font \"Arial Black\" एवं Size 72 का वॉटरमार्क लगाइए।",
      "1. DESIGN → **Watermark ▾** → **Custom Watermark…**।\n2. **Text watermark** चुनें → Text: **INDIA POST**, Font: **Arial Black**, Size: **72** → **OK**।\n\nजाँच: पेज पर तिरछा INDIA POST।",
      [page("watermark", { regex: "^\\s*india post\\s*$" }), page("watermarkFont", ["Arial Black"]), page("watermarkSize", ["72", 72])]),
    q("PAGE LAYOUT → Size → More Paper Sizes से पेज का Custom size Width 20 cm एवं Height 25 cm कीजिए।",
      "1. PAGE LAYOUT → **Size ▾** → **More Paper Sizes…**।\n2. Width: **20 cm**, Height: **25 cm** → **OK**।\n\nजाँच: Paper size में Custom size दिखे।",
      [page("aspectRatio", { regex: "^20(\\.0+)? ?/ ?25(\\.0+)?$" })]),
    q("टेबल की पहली सेल (सेवा) पर Diagonal Down Border लगाइए।",
      "1. टेबल की पहली सेल (सेवा) में क्लिक करें।\n2. TABLE TOOLS → DESIGN → **Borders ▾** → **Diagonal Down Border**।\n\nजाँच: सेल में ऊपर-बाएँ से नीचे-दाएँ तिरछी लाइन।",
      [value(9, "attrs.cellFormats.0.0.borderDiagonal", { regex: "^down " })]),
    q("टेबल के पहले कॉलम (सेवा) की Width 3 cm कीजिए।",
      "1. पहले कॉलम में क्लिक करें।\n2. TABLE TOOLS → LAYOUT → Cell Size → **Width: 3 cm**।\n\nजाँच: पहला कॉलम 3 cm चौड़ा।",
      [value(9, "attrs.colWidths.0", { regex: "^(3|2\\.9\\d*|3\\.0\\d*)$" })]),
    q("टेबल के तीसरे कॉलम (शुल्क) को Align Center Right कीजिए।",
      "1. तीसरा कॉलम (शुल्क) सेलेक्ट करें (Select → Select Column)।\n2. TABLE TOOLS → LAYOUT → Alignment: **Align Center Right**।\n\nजाँच: शुल्क कॉलम का टेक्स्ट दाईं ओर और बीच में।",
      [{ rule: "table", place: 0, onlyColumn: 2, cellProps: { align: ["right"], valign: ["middle"] } }]),
    q("टेबल की सभी रो को Distribute Rows से बराबर ऊँचाई की कीजिए।",
      "1. टेबल सेलेक्ट करें (Select → Select Table)।\n2. TABLE TOOLS → LAYOUT → **Distribute Rows**।\n\nजाँच: सभी रो बराबर ऊँचाई की।",
      [0, 1, 2].map((row) => value(9, `attrs.rowHeights.${row}`, { regex: "^[0-9.]+$" }))),
    q("Table Properties से टेबल की Preferred width 80% एवं Text wrapping: Around कीजिए।",
      "1. टेबल में क्लिक करें → TABLE TOOLS → LAYOUT → **Properties**।\n2. Table टैब: **Preferred width** ✔ **80**, Measure in: **Percent**।\n3. Text wrapping: **Around** → **OK**।\n\nजाँच: टेबल पेज की 80% चौड़ाई की।",
      [value(9, "attrs.tableWidth", { regex: "^80(\\.0+)?$" }), value(9, "attrs.tableWidthUnit", ["pct"]), value(9, "attrs.tableWrap", ["around"])]),
    q("टेबल पर Pen Style Double, Pen Weight 1½ pt से केवल Outside Borders लगाइए।",
      "1. टेबल सेलेक्ट करें (Select → Select Table)।\n2. TABLE TOOLS → DESIGN → Pen Style: **Double (═)**, Pen Weight: **1½ pt**।\n3. **Borders ▾** → **Outside Borders**।\n\nजाँच: टेबल के बाहर दोहरी लाइन।",
      // The outer edges of the (first part of the) table: double 1½ pt; its bottom is left out (it moves to the second part when the table is split).
      [["0.0", "borderTop"], ["0.0", "borderLeft"], ["0.3", "borderTop"], ["0.3", "borderRight"], ["2.0", "borderLeft"], ["2.3", "borderRight"]].map(([cell, side]) => value(9, `attrs.cellFormats.${cell}.${side}`, { regex: "^double 1\\.5 " }))),
    q("टेबल को चौथी रो (पार्सल) से Split Table कीजिए।",
      "1. चौथी रो (पार्सल) में क्लिक करें।\n2. TABLE TOOLS → LAYOUT → **Split Table**।\n\nजाँच: टेबल दो भागों में; दूसरा भाग \"पार्सल\" से शुरू।",
      // The second part is its own table starting at "पार्सल" (place 10: the paragraphs 0-8, the first part 9).
      [value(10, "attrs.rows.0.0", ["पार्सल"])]),
  ];
  return { title: "EFFICIENCY TEST 23", topic: "भारतीय डाक", pattern: "new paper", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-23-start.json"), questions };
}

// ---------------------------------------------------------------- Test 24: डिजिटल सेवाएँ (owner, 13 Dec 2026)
// A NEW paper: Word 2013 options that Tests 1-23 never asked (docs/word-tests/hindi-word-test-24.md), colours from
// Theme Colors. Body places (paragraphs with text, in order; the Cover Page is not body): 0 P1, 1 P2 (English, "india"
// x2 / "India" / "INDIA"), 2 P3, 3 P4 ("सम्पर्क"), 4-7 the list, 8 P5 ("SCTyping"), 9 the fee table, 10-12 the three
// tab-separated lines (10 = the table they become).
function test24() {
  const b = paperBuilder();
  const paragraphs = [
    b.paragraph([run("डिजिटल इंडिया कार्यक्रम ने देश के नागरिकों को ऑनलाइन सेवाओं से जोड़ा है। अब प्रमाण-पत्र, छात्रवृत्ति और पेंशन के आवेदन घर बैठे किए जा सकते हैं।")]),
    b.paragraph([run("DIGITAL INDIA is a flagship programme of the Government of India. Under digital india, every village of india is being connected to the internet.", { fontFamily: "Times New Roman" })]),
    b.paragraph([run("ई-मित्र केंद्रों पर बिजली-पानी के बिल, परीक्षा शुल्क और अन्य सरकारी शुल्क आसानी से जमा किए जाते हैं।")]),
    b.paragraph([run("किसी भी समस्या के लिए हेल्पलाइन नंबर 181 पर सम्पर्क करें। यह सेवा सभी नागरिकों के लिए निःशुल्क है।")]),
    b.paragraph([run("आधार")], { alignment: "left", spaceAfter: 0 }),
    b.paragraph([run("UPI")], { alignment: "left", spaceAfter: 0 }),
    b.paragraph([run("DigiLocker")], { alignment: "left", spaceAfter: 0 }),
    b.paragraph([run("उमंग ऐप")], { alignment: "left" }),
    b.paragraph([run("कंप्यूटर टाइपिंग और दक्षता परीक्षा का अभ्यास SCTyping पर करें।")]),
    b.table([["कोर्स", "अवधि", "फीस (₹)", "टिप्पणी"], ["RS-CIT", "3 माह", "4500", "सरकारी मान्यता"], ["CCC", "3 माह", "3000", "NIELIT"], ["O Level", "1 वर्ष", "15000", "NIELIT"], ["औसत", "", "", ""]]),
    b.paragraph([run("नाम\tकोर्स\tफीस")], { alignment: "left", spaceAfter: 0 }),
    b.paragraph([run("राम\tRS-CIT\t4500")], { alignment: "left", spaceAfter: 0 }),
    b.paragraph([run("सीता\tCCC\t3000")], { alignment: "left" }),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const questions = [
    q("प्रथम पैराग्राफ को Font डायलॉग से Thick अंडरलाइन दीजिए एवं Underline color Theme Colors से \"Orange, Accent 2\" कीजिए।",
      "1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → Underline style: **Thick (मोटी लाइन)** → Underline color: Theme Colors से **Orange, Accent 2** → **OK**।\n\nजाँच: पैराग्राफ के नीचे मोटी नारंगी लाइन।",
      [words(0, { underline: [true], underlineStyle: ["thick"], underlineColor: ["ED7D31"] })]),
    q("चतुर्थ पैराग्राफ पर Borders and Shading → Shading → Patterns से Style 20% एवं Color Theme Colors से \"Gold, Accent 4\" दीजिए।",
      "1. चतुर्थ पैराग्राफ में क्लिक करें।\n2. HOME → **Borders ▾** → **Borders and Shading…** → **Shading** टैब।\n3. Patterns: Style **20%**, Color: Theme Colors से **Gold, Accent 4** → Apply to: **Paragraph** → **OK**।\n\nजाँच: पैराग्राफ के पीछे हल्की सुनहरी (बिंदुओं वाली) छाया।",
      // 20% Gold over white is FFF2CC (the editor mixes the pattern over the fill, as Word shows it).
      [value(3, "attrs.backgroundColor", { regex: "^(rgb\\(255, ?242, ?204\\)|#?FFF2CC)$" })]),
    q("तृतीय पैराग्राफ पर Borders and Shading से Shadow बॉर्डर लगाइए, जिसका कलर Theme Colors से \"Blue, Accent 1, Darker 25%\" एवं Width 3 pt हो।",
      "1. तृतीय पैराग्राफ में क्लिक करें।\n2. HOME → **Borders ▾** → **Borders and Shading…** → **Borders** टैब।\n3. Setting: **Shadow**, Color: Theme Colors से **Blue, Accent 1, Darker 25%**, Width: **3 pt** → Apply to: **Paragraph** → **OK**।\n\nजाँच: पैराग्राफ के चारों ओर नीली बॉर्डर, दाईं और नीचे छाया।",
      // 3 pt = 4px; "Blue, Accent 1, Darker 25%" in the editor's palette is 4474A0; Setting: Shadow is saved as "effect:shadow".
      [value(2, "attrs.border", { regex: "^4px solid (#4474A0|rgb\\(68, ?116, ?160\\)) effect:shadow$" })]),
    q("दी गई सूची (आधार … उमंग ऐप) पर Bullet Library से Hollow round (○) बुलेट लगाइए।",
      "1. सूची की चारों लाइनें सेलेक्ट करें।\n2. HOME → **Bullets ▾** → Bullet Library से **Hollow round (○)** बुलेट।\n\nजाँच: चारों लाइनों के आगे खाली गोल (○) बुलेट।",
      [4, 5, 6, 7].map((place) => value(place, "attrs.listStyle", ["bullet-circle"]))),
    q("द्वितीय पैराग्राफ में Replace से Match case लगाकर केवल छोटे अक्षरों वाले \"india\" को \"India\" से Replace All कीजिए (\"INDIA\" वैसा ही रहे)।",
      "1. HOME → **Replace** (Ctrl+H)।\n2. Find what: **india**, Replace with: **India**।\n3. **More >>** → **Match case** ✔ → **Replace All** → OK → Close।\n\nजाँच: \"digital India\", \"village of India\"; ऊपर का \"DIGITAL INDIA\" वैसा ही बड़े अक्षरों में।",
      [text(1, "DIGITAL INDIA is a flagship programme of the Government of India. Under digital India, every village of India is", { caseSensitive: true })]),
    q("अंतिम पैराग्राफ के शब्द \"SCTyping\" पर INSERT → Hyperlink से https://www.sctyping.com लिंक लगाइए।",
      "1. शब्द **SCTyping** सेलेक्ट करें।\n2. INSERT → **Hyperlink** (Ctrl+K) → Address: **https://www.sctyping.com** → **OK**।\n\nजाँच: SCTyping नीले रंग में, नीचे लाइन (लिंक)।",
      [text(8, "SCTyping", { props: { href: { regex: "^https?://(www\\.)?sctyping\\.com/?$" } } })]),
    q("चतुर्थ पैराग्राफ के शब्द \"सम्पर्क\" पर INSERT → Bookmark से \"Contact\" नाम का बुकमार्क बनाइए।",
      "1. शब्द **सम्पर्क** सेलेक्ट करें।\n2. INSERT → **Bookmark** → Bookmark name: **Contact** → **Add**।\n\nजाँच: Bookmark सूची में Contact।",
      [text(3, "सम्पर्क", { props: { bookmark: { regex: "^contact$" } } })]),
    q("INSERT → Cover Page से कवर पेज लगाइए एवं उसके Title में \"डिजिटल इंडिया\" लिखिए।",
      "1. INSERT → **Cover Page ▾** → कोई भी डिज़ाइन।\n2. कवर पेज के Title (Document title) पर क्लिक करके **डिजिटल इंडिया** लिखें।\n\nजाँच: पहले पेज पर कवर पेज, जिसका शीर्षक \"डिजिटल इंडिया\"।",
      [{ rule: "text", kind: "cover-page", find: "डिजिटल इंडिया" }]),
    q("डॉक्यूमेंट के अंत में Tab से अलग की गई 3 लाइनों (नाम / कोर्स / फीस) को INSERT → Table → Convert Text to Table से 3 कॉलम की टेबल बनाइए।",
      "1. अंत की तीनों लाइनें (नाम … 3000) सेलेक्ट करें।\n2. INSERT → **Table ▾** → **Convert Text to Table…** → Number of columns: **3**, Separate text at: **Tabs** → **OK**।\n\nजाँच: 3 कॉलम और 3 रो की नई टेबल।",
      // The second table of the document (place 1): 3 columns x 3 rows, starting with "नाम".
      [{ rule: "table", place: 1, columns: 3, rowCount: 3, headerAt: { "0": "नाम", "2": "फीस" } }]),
    q("DESIGN → Page Borders से पेज पर 3-D बॉर्डर लगाइए, जिसका कलर Theme Colors से \"Green, Accent 6\" एवं Width 3 pt हो।",
      "1. DESIGN → **Page Borders** → Setting: **3-D**।\n2. Color: Theme Colors से **Green, Accent 6**, Width: **3 pt** → **OK**।\n\nजाँच: पेज के चारों ओर हरी 3-D बॉर्डर।",
      [page("border", { regex: "^4px solid #70AD47 effect:3d( |$)" })]),
    q("PAGE LAYOUT से पेज का Size \"B4 (JIS)\" कीजिए एवं Margins → Custom Margins से Top 1.2\" और Left 1.1\" कीजिए।",
      "1. PAGE LAYOUT → **Size ▾** → **B4 (JIS)**।\n2. PAGE LAYOUT → **Margins ▾** → **Custom Margins…** → Top: **1.2\"**, Left: **1.1\"** → **OK**।\n\nजाँच: पेज B4 (JIS) आकार का, ऊपर 1.2\" और बाएँ 1.1\" मार्जिन।",
      // B4 (JIS) is 25.7 x 36.4 cm; margins are saved top right bottom left in mm (1.2" = 30.48 mm, 1.1" = 27.94 mm).
      [page("aspectRatio", { regex: "^25\\.7 ?/ ?36\\.4$" }), page("padding", { regex: "^30\\.(4|5)\\d*mm \\S+ \\S+ 27\\.9\\d*mm$" })]),
    q("फीस टेबल पर TABLE TOOLS → DESIGN → Table Style Options में Header Row हटाइए (✘) एवं Last Column चालू (✔) कीजिए।",
      "1. फीस टेबल में क्लिक करें।\n2. TABLE TOOLS → **DESIGN** → Table Style Options: **Header Row** का ✔ हटाएँ, **Last Column** ✔ करें।\n\nजाँच: Header Row बंद, Last Column चालू।",
      // First Column is already ticked in a new table (as in Word), so the question asks for Last Column.
      [value(9, "attrs.headerRow", [false]), value(9, "attrs.lastColumn", [true])]),
    q("फीस टेबल में Table Properties → Options से Allow spacing between cells 0.2 cm कीजिए।",
      "1. फीस टेबल में क्लिक करें → TABLE TOOLS → LAYOUT → **Properties**।\n2. Table टैब → **Options…** → **Allow spacing between cells** ✔ **0.2 cm** → **OK** → **OK**।\n\nजाँच: टेबल की सेलों के बीच थोड़ी खाली जगह।",
      [value(9, "attrs.cellSpacing", { regex: "^0?\\.20*$" })]),
    q("फीस टेबल की \"औसत\" रो के फीस (₹) सेल में TABLE TOOLS → LAYOUT → Formula से =AVERAGE(ABOVE) लगाइए।",
      "1. \"औसत\" रो में फीस (₹) वाली सेल में क्लिक करें।\n2. TABLE TOOLS → LAYOUT → **Formula** → Formula: **=AVERAGE(ABOVE)** → **OK**।\n\nजाँच: सेल में 7500।",
      // (4500 + 3000 + 15000) / 3 = 7500, in the औसत row's fee cell.
      [value(9, "attrs.rows.4.2", { regex: "^7,?500(\\.0+)?$" })]),
    q("VIEW टैब से डॉक्यूमेंट को Web Layout व्यू में कीजिए एवं Navigation Pane चालू (✔) कीजिए।",
      "1. VIEW → Views ग्रुप → **Web Layout**।\n2. VIEW → Show ग्रुप → **Navigation Pane** ✔।\n\nजाँच: डॉक्यूमेंट Web Layout में, बाईं ओर Navigation पैन खुला।",
      [page("view.mode", ["web"]), page("view.navigationPane", [true])]),
  ];
  return { title: "EFFICIENCY TEST 24", topic: "डिजिटल सेवाएँ", pattern: "new paper", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-24-start.json"), questions };
}

// ---------------------------------------------------------------- Tests 25 and 26 (owner, 14 Dec 2026)
// Only the options added on 13 Dec 2026 from the owner's Word 2013 screenshots: Format Text Effects, Tabs, Horizontal
// Line + Format Horizontal Line, Borders > Options (From text), Page Border Options and Apply to, Shading patterns.
// A horizontal line is a paragraph without text (body places skip it), so it is looked for by block number: where the
// Model Answer has it, one block before or up to three after (a student who adds an empty line or two still gets it).
// The database allows at most 5 alternatives in an anyOf and 4000 characters in one rule (15 Dec 2026: 25 alternatives
// made the migration fail on word_efficiency_grading_rules_additional_criteria_check).
const anyBlock = (at: number, attrs: Record<string, unknown>) => ({
  rule: "anyOf",
  criteria: [at - 1, at, at + 1, at + 2, at + 3].map((index) => ({ rule: "allOf", criteria: Object.entries(attrs).map(([key, spec]) => ({ rule: "value", target: `blocks.${index}.attrs.${key}`, spec })) })),
});
const hexOrRgb = (hex: string) => {
  const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  return { regex: `^(#?${hex}|rgb\\(${r}, ?${g}, ?${b}\\))$` };
};

function test25() {
  const b = paperBuilder();
  const left = { alignment: "left", spaceAfter: 0 };
  const paragraphs = [
    b.paragraph([run("जल संरक्षण", { fontSize: 24, bold: true })], { alignment: "center" }),
    b.paragraph([run("जल ही जीवन है", { fontSize: 18, bold: true })], { alignment: "left" }),
    b.paragraph([run("जल प्रकृति का अमूल्य उपहार है। बढ़ती जनसंख्या और खेती में पानी की बढ़ती माँग के कारण भूजल का स्तर हर वर्ष नीचे जा रहा है।")]),
    b.paragraph([run("राजस्थान में बावड़ी, टांका, जोहड़ और कुंड जैसे परंपरागत जल स्रोत सदियों से वर्षा जल को सहेजते आए हैं।")]),
    b.paragraph([run("मुख्यमंत्री जल स्वावलंबन अभियान के अंतर्गत गाँव-गाँव में एनीकट, तालाब और खेत तलाई बनाए गए हैं।")]),
    b.paragraph([run("घर की छत पर गिरने वाले वर्षा जल को पाइप द्वारा टांके या पुनर्भरण गड्ढे में पहुँचाकर भूजल बढ़ाया जा सकता है।")]),
    b.paragraph([run("पानी बचाने के लिए नल खुला न छोड़ें, टपकते नल की मरम्मत कराएँ और खेतों में फव्वारा व बूंद-बूंद सिंचाई अपनाएँ।")]),
    b.paragraph([run("विषय-सूची")], left),
    b.paragraph([run("वर्षा जल संचयन\t3")], left),
    b.paragraph([run("भूजल पुनर्भरण\t7")], left),
    b.paragraph([run("परंपरागत जल स्रोत\t12")], { alignment: "left" }),
    b.paragraph([run("व्यय विवरण (₹)")], left),
    b.paragraph([run("बावड़ी मरम्मत\t1250.50")], left),
    b.paragraph([run("टांका निर्माण\t15000.75")], left),
    b.paragraph([run("नहर सफाई\t480.25")], { alignment: "left" }),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const effects = "HOME → Font ग्रुप **↘** (Ctrl+D) → **Text Effects…** →";
  const questions = [
    q("प्रथम पैराग्राफ (\"जल प्रकृति का…\") पर Font → Text Effects से Text Fill: Gradient fill दीजिए, जिसका Color Theme Colors से \"Blue, Accent 1\" हो।",
      `1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. ${effects} **Text Fill & Outline** (A) → TEXT FILL: **Gradient fill** → Color: Theme Colors से **Blue, Accent 1** → **OK** → **OK**।\n\nजाँच: पैराग्राफ के अक्षर ऊपर हल्के, नीचे गहरे नीले।`,
      [words(2, { textFill: ["gradient:5B9BD5"] })]),
    q("शीर्षक \"जल ही जीवन है\" पर Text Effects से Text Outline: Solid line दीजिए, जिसका Color Theme Colors से \"Orange, Accent 2\" एवं Width 1.5 pt हो।",
      `1. शीर्षक "जल ही जीवन है" सेलेक्ट करें।\n2. ${effects} **Text Fill & Outline** → TEXT OUTLINE: **Solid line** → Color: **Orange, Accent 2** → Width: **1.5 pt** → **OK** → **OK**।\n\nजाँच: अक्षरों के किनारे नारंगी रेखा।`,
      [words(1, { textLine: { regex: "^solid:ED7D31:0(\\.0+)?:1\\.5$" } })]),
    q("शीर्षक \"जल ही जीवन है\" पर Text Effects → Shadow → Presets से \"Offset Diagonal Bottom Right\" छाया दीजिए।",
      `1. शीर्षक "जल ही जीवन है" सेलेक्ट करें।\n2. ${effects} **Text Effects** (A का दूसरा आइकन) → **SHADOW** → Presets ▾ → Outer: **Offset Diagonal Bottom Right** → **OK** → **OK**।\n\nजाँच: अक्षरों के दाएँ-नीचे हल्की काली छाया।`,
      [words(1, { textShadow: ["000000:60:100:4:45:3"] })]),
    q("मुख्य शीर्षक \"जल संरक्षण\" पर Text Effects → Reflection → Presets से \"Half Reflection, touching\" दीजिए।",
      `1. मुख्य शीर्षक "जल संरक्षण" सेलेक्ट करें।\n2. ${effects} **Text Effects** → **REFLECTION** → Presets ▾ → **Half Reflection, touching** → **OK** → **OK**।\n\nजाँच: शीर्षक के ठीक नीचे उसका आधा प्रतिबिंब।`,
      [words(0, { textReflection: ["55:55:0.5:0"] })]),
    q("द्वितीय पैराग्राफ (\"राजस्थान में बावड़ी…\") पर Text Effects → Glow → Presets से \"8 pt glow, Orange, Accent color 2\" दीजिए।",
      `1. द्वितीय पैराग्राफ सेलेक्ट करें।\n2. ${effects} **Text Effects** → **GLOW** → Presets ▾ → **8 pt glow, Orange, Accent color 2** → **OK** → **OK**।\n\nजाँच: अक्षरों के चारों ओर नारंगी चमक।`,
      [words(3, { textGlow: ["ED7D31:8:60"] })]),
    q("मुख्य शीर्षक \"जल संरक्षण\" पर Text Effects → 3-D Format से Top bevel \"Circle\" दीजिए, जिसकी Width 6 pt एवं Height 6 pt हो।",
      `1. मुख्य शीर्षक "जल संरक्षण" सेलेक्ट करें।\n2. ${effects} **Text Effects** → **3-D FORMAT** → Top bevel ▾ → **Circle** → Width: **6 pt**, Height: **6 pt** → **OK** → **OK**।\n\nजाँच: अक्षर उभरे हुए (गोल किनारे)।`,
      // Circle 6 pt x 6 pt on Warm Matte is also how Emboss is shown; a run that already had Emboss keeps it as emboss.
      [{ rule: "anyOf", criteria: [words(0, { text3d: { regex: "^circle:6(\\.0+)?:6(\\.0+)?\\|" } }), words(0, { emboss: [true] })] }]),
    q("विषय-सूची की तीनों लाइनों (\"वर्षा जल संचयन … 12\") पर Paragraph → Tabs से 15 cm पर Right टैब स्टॉप लगाइए, जिसका Leader 2 (……) हो।",
      "1. विषय-सूची की तीनों लाइनें (वर्षा जल संचयन से 12 तक) सेलेक्ट करें।\n2. HOME → Paragraph ग्रुप **↘** → **Tabs…**।\n3. Tab stop position: **15 cm**, Alignment: **Right**, Leader: **2 ……** → **Set** → **OK**।\n\nजाँच: पृष्ठ संख्याएँ दाईं ओर 15 cm पर, बीच में बिंदुओं की लाइन।",
      [8, 9, 10].map((place) => value(place, "attrs.tabStops", { regex: "^15(\\.0+)?:r2$" }))),
    q("व्यय विवरण की तीनों लाइनों (\"बावड़ी मरम्मत … 480.25\") पर Paragraph → Tabs से 12 cm पर Decimal टैब स्टॉप लगाइए।",
      "1. व्यय की तीनों लाइनें सेलेक्ट करें।\n2. HOME → Paragraph **↘** → **Tabs…** → Tab stop position: **12 cm**, Alignment: **Decimal**, Leader: **1 None** → **Set** → **OK**।\n\nजाँच: तीनों राशियों के दशमलव बिंदु एक सीध में।",
      [12, 13, 14].map((place) => value(place, "attrs.tabStops", { regex: "^12(\\.0+)?:d1$" }))),
    q("Paragraph → Tabs डायलॉग से पूरे डॉक्यूमेंट के Default tab stops 2 cm कीजिए।",
      "1. HOME → Paragraph **↘** → **Tabs…**।\n2. Default tab stops: **2 cm** → **OK**।\n\nजाँच: Tabs डायलॉग दोबारा खोलने पर Default tab stops 2 cm।",
      [page("defaultTabStop", { regex: "^2(\\.0+)? ?cm$" })]),
    q("तृतीय पैराग्राफ (\"मुख्यमंत्री जल स्वावलंबन…\") के बाद HOME → Borders → Horizontal Line लगाइए एवं उस लाइन पर डबल-क्लिक करके Format Horizontal Line से Width 75%, Height 3 pt, Use solid color के साथ Color Theme Colors से \"Orange, Accent 2\" एवं Alignment Center कीजिए।",
      "1. तृतीय पैराग्राफ के अंत में क्लिक करें।\n2. HOME → **Borders ▾** → **Horizontal Line**।\n3. लाइन पर **डबल-क्लिक** → Format Horizontal Line: Width: **75%**, Height: **3 pt**, **Use solid color (no shade)** ✔, Color: **Orange, Accent 2**, Alignment: **Center** → **OK**।\n\nजाँच: पेज के बीच में तीन-चौथाई चौड़ी मोटी नारंगी लाइन।",
      [anyBlock(5, { ruleWidth: ["75%"], ruleHeight: { regex: "^3(\\.0+)?pt$" }, ruleColor: ["ED7D31"], ruleAlign: ["center"] })]),
    q("चतुर्थ पैराग्राफ (\"घर की छत पर…\") पर Borders and Shading से Box बॉर्डर लगाइए एवं Options से From text: Top 8 pt तथा Bottom 8 pt कीजिए (Left, Right 4 pt ही रहें)।",
      "1. चतुर्थ पैराग्राफ में क्लिक करें।\n2. HOME → **Borders ▾** → **Borders and Shading…** → Borders टैब: Setting **Box**।\n3. **Options…** → From text: Top **8 pt**, Bottom **8 pt** (Left, Right 4 pt) → **OK** → Apply to: **Paragraph** → **OK**।\n\nजाँच: बॉर्डर और अक्षरों के बीच ऊपर-नीचे अधिक जगह।",
      [value(5, "attrs.border", { regex: "solid" }), value(5, "attrs.padding", { regex: "^8pt 4pt( 8pt 4pt)?$" })]),
    q("DESIGN → Page Borders से Box पेज बॉर्डर लगाइए एवं Options से Measure from: Text तथा Top 12 pt व Bottom 12 pt कीजिए (Left, Right 4 pt ही रहें)।",
      "1. DESIGN → **Page Borders** → Setting: **Box**।\n2. **Options…** → Measure from: **Text** → Top: **12 pt**, Bottom: **12 pt** (Left, Right 4 pt) → **OK** → **OK**।\n\nजाँच: पेज बॉर्डर टेक्स्ट के पास, ऊपर-नीचे थोड़ी अधिक दूरी पर।",
      [page("border", { regex: "^\\S+ (solid|double|dotted|dashed) \\S+( \\S+)* measure:text gap:12,4,12,4( |$)" })]),
    q("इसी पेज बॉर्डर का Apply to: \"This section - First page only\" कीजिए।",
      "1. DESIGN → **Page Borders**।\n2. Apply to: **This section - First page only** → **OK**।\n\nजाँच: बॉर्डर केवल पहले पेज पर।",
      [page("border", { regex: " apply:s1-first( |$)" })]),
    q("तृतीय पैराग्राफ (\"मुख्यमंत्री जल स्वावलंबन…\") पर Borders and Shading → Shading से Fill Theme Colors से \"Green, Accent 6, Lighter 80%\" एवं Patterns में Style 10% व Color \"Green, Accent 6\" दीजिए।",
      "1. तृतीय पैराग्राफ में क्लिक करें।\n2. HOME → **Borders ▾** → **Borders and Shading…** → **Shading** टैब।\n3. Fill: **Green, Accent 6, Lighter 80%** → Patterns: Style **10%**, Color **Green, Accent 6** → Apply to: **Paragraph** → **OK**।\n\nजाँच: पैराग्राफ के पीछे हल्की हरी छाया।",
      [value(4, "attrs.backgroundColor", hexOrRgb(mix("E2EFDA", "70AD47", 0.1)))]),
    q("पंचम पैराग्राफ (\"पानी बचाने के लिए…\") पर Borders and Shading → Shading → Patterns से Style 30% एवं Color Theme Colors से \"Blue, Accent 5\" दीजिए (Fill: No Color)।",
      "1. पंचम पैराग्राफ में क्लिक करें।\n2. HOME → **Borders ▾** → **Borders and Shading…** → **Shading** टैब।\n3. Fill: **No Color** → Patterns: Style **30%**, Color **Blue, Accent 5** → Apply to: **Paragraph** → **OK**।\n\nजाँच: पैराग्राफ के पीछे नीली छाया।",
      [value(6, "attrs.backgroundColor", hexOrRgb(mix("FFFFFF", "4472C4", 0.3)))]),
  ];
  return { title: "EFFICIENCY TEST 25", topic: "जल संरक्षण", pattern: "new paper", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-25-start.json"), questions };
}

function test26() {
  const b = paperBuilder();
  const left = { alignment: "left", spaceAfter: 0 };
  const paragraphs = [
    b.paragraph([run("ई-ऑफिस प्रणाली", { fontSize: 24, bold: true })], { alignment: "center" }),
    b.paragraph([run("कागज़ रहित कार्यालय", { fontSize: 18, bold: true })], { alignment: "left" }),
    b.paragraph([run("ई-ऑफिस प्रणाली में फाइलें कागज़ पर नहीं, कंप्यूटर पर बनाई और भेजी जाती हैं। इससे काम की गति बढ़ती है और फाइल खोने का डर नहीं रहता।")]),
    b.paragraph([run("प्रत्येक कर्मचारी डिजिटल हस्ताक्षर से फाइल पर टिप्पणी लिखकर उसे अगले अधिकारी को भेजता है।")]),
    b.paragraph([run("फाइल कहाँ और कितने दिनों से रुकी है, यह कोई भी अधिकारी अपनी स्क्रीन पर देख सकता है।")]),
    b.paragraph([run("राजस्थान के सभी जिला कार्यालयों में ई-ऑफिस लागू किया जा चुका है और कर्मचारियों को इसका प्रशिक्षण दिया गया है।")]),
    b.paragraph([run("\tकार्यालय जिला कलेक्टर, जयपुर")], { alignment: "left" }),
    b.paragraph([run("नाम:\t")], left),
    b.paragraph([run("पद:\t")], { alignment: "left" }),
    b.paragraph([run("क्रम\tविभाग")], left),
    b.paragraph([run("1\tराजस्व")], left),
    b.paragraph([run("2\tशिक्षा")], { alignment: "left" }),
    b.paragraph([run("फाइल संख्या\tदिनांक\tस्थिति")], { alignment: "left" }),
    b.paragraph([run("ई-ऑफिस से सम्बन्धित किसी भी समस्या के लिए जिले के सूचना प्रौद्योगिकी विभाग से सम्पर्क करें।")]),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const effects = "HOME → Font ग्रुप **↘** (Ctrl+D) → **Text Effects…** →";
  const questions = [
    q("प्रथम पैराग्राफ (\"ई-ऑफिस प्रणाली में…\") पर Font → Text Effects से Text Fill: Solid fill दीजिए, जिसका Color Theme Colors से \"Green, Accent 6\" एवं Transparency 40% हो।",
      `1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. ${effects} **Text Fill & Outline** → TEXT FILL: **Solid fill** → Color: **Green, Accent 6** → Transparency: **40%** → **OK** → **OK**।\n\nजाँच: अक्षर हल्के हरे (कुछ पारदर्शी)।`,
      [words(2, { textFill: { regex: "^solid:70AD47:40(\\.0+)?$" } })]),
    q("शीर्षक \"कागज़ रहित कार्यालय\" पर Text Effects से Text Outline: Gradient line दीजिए, जिसका Color Theme Colors से \"Blue, Accent 1\" एवं Width 2 pt हो।",
      `1. शीर्षक "कागज़ रहित कार्यालय" सेलेक्ट करें।\n2. ${effects} **Text Fill & Outline** → TEXT OUTLINE: **Gradient line** → Color: **Blue, Accent 1** → Width: **2 pt** → **OK** → **OK**।\n\nजाँच: अक्षरों के किनारे नीली रेखा।`,
      [words(1, { textLine: { regex: "^gradient:5B9BD5:2(\\.0+)?$" } })]),
    q("मुख्य शीर्षक \"ई-ऑफिस प्रणाली\" पर Text Effects → Shadow → Presets से \"Offset Bottom\" छाया दीजिए एवं उसकी Distance 6 pt कीजिए।",
      `1. मुख्य शीर्षक सेलेक्ट करें।\n2. ${effects} **Text Effects** → **SHADOW** → Presets ▾ → Outer: **Offset Bottom** → Distance: **6 pt** → **OK** → **OK**।\n\nजाँच: अक्षरों के नीचे कुछ दूरी पर छाया।`,
      [words(0, { textShadow: { regex: "^000000:60(\\.0+)?:100(\\.0+)?:4(\\.0+)?:90(\\.0+)?:6(\\.0+)?$" } })]),
    q("शीर्षक \"कागज़ रहित कार्यालय\" पर Text Effects → Reflection → Presets से \"Full Reflection, 4 pt offset\" दीजिए।",
      `1. शीर्षक "कागज़ रहित कार्यालय" सेलेक्ट करें।\n2. ${effects} **Text Effects** → **REFLECTION** → Presets ▾ → **Full Reflection, 4 pt offset** → **OK** → **OK**।\n\nजाँच: शीर्षक के नीचे थोड़ी दूरी पर पूरा प्रतिबिंब।`,
      [words(1, { textReflection: ["55:90:0.5:4"] })]),
    q("मुख्य शीर्षक \"ई-ऑफिस प्रणाली\" पर Text Effects → Glow → Presets से \"11 pt glow, Green, Accent color 6\" दीजिए।",
      `1. मुख्य शीर्षक सेलेक्ट करें।\n2. ${effects} **Text Effects** → **GLOW** → Presets ▾ → **11 pt glow, Green, Accent color 6** → **OK** → **OK**।\n\nजाँच: शीर्षक के चारों ओर हरी चमक।`,
      [words(0, { textGlow: ["70AD47:11:60"] })]),
    q("शीर्षक \"कागज़ रहित कार्यालय\" पर Text Effects → 3-D Format से Material \"Metal\" एवं Depth Size 4 pt कीजिए।",
      `1. शीर्षक "कागज़ रहित कार्यालय" सेलेक्ट करें।\n2. ${effects} **Text Effects** → **3-D FORMAT** → Depth Size: **4 pt** → Material ▾ → **Metal** → **OK** → **OK**।\n\nजाँच: अक्षरों में गहराई (3-D)।`,
      [words(1, { text3d: { regex: "\\|[0-9A-F]{6}:4(\\.0+)?\\|[0-9A-F]{6}:[0-9.]+\\|metal$" } })]),
    q("पंक्ति \"कार्यालय जिला कलेक्टर, जयपुर\" पर Paragraph → Tabs से 8 cm पर Center टैब स्टॉप लगाइए।",
      "1. पंक्ति \"कार्यालय जिला कलेक्टर, जयपुर\" में क्लिक करें (इसके आगे पहले से Tab है)।\n2. HOME → Paragraph **↘** → **Tabs…** → Tab stop position: **8 cm**, Alignment: **Center** → **Set** → **OK**।\n\nजाँच: पंक्ति का बीच 8 cm पर।",
      [value(6, "attrs.tabStops", { regex: "^8(\\.0+)?:c1$" })]),
    q("\"नाम:\" एवं \"पद:\" वाली दोनों लाइनों पर Paragraph → Tabs से 14 cm पर Right टैब स्टॉप लगाइए, जिसका Leader 4 (____) हो।",
      "1. \"नाम:\" और \"पद:\" वाली दोनों लाइनें सेलेक्ट करें।\n2. HOME → Paragraph **↘** → **Tabs…** → Tab stop position: **14 cm**, Alignment: **Right**, Leader: **4 ____** → **Set** → **OK**।\n\nजाँच: दोनों लाइनों में 14 cm तक भरने की लाइन।",
      [7, 8].map((place) => value(place, "attrs.tabStops", { regex: "^14(\\.0+)?:r4$" }))),
    q("क्रम / विभाग वाली तीनों लाइनों पर Paragraph → Tabs से 7 cm पर Bar टैब स्टॉप लगाइए।",
      "1. \"क्रम विभाग\" से \"2 शिक्षा\" तक तीनों लाइनें सेलेक्ट करें।\n2. HOME → Paragraph **↘** → **Tabs…** → Tab stop position: **7 cm**, Alignment: **Bar** → **Set** → **OK**।\n\nजाँच: तीनों लाइनों में 7 cm पर खड़ी रेखा।",
      [9, 10, 11].map((place) => value(place, "attrs.tabStops", { regex: "^7(\\.0+)?:b1$" }))),
    q("पंक्ति \"फाइल संख्या दिनांक स्थिति\" पर पहले से लगे सभी टैब स्टॉप Paragraph → Tabs → Clear All से हटाइए।",
      "1. पंक्ति \"फाइल संख्या…\" में क्लिक करें।\n2. HOME → Paragraph **↘** → **Tabs…** → **Clear All** → **OK**।\n\nजाँच: रूलर पर इस पंक्ति के कोई टैब स्टॉप नहीं।",
      [value(12, "attrs.tabStops", [null]), value(12, "runs.0.text", { regex: "^फाइल संख्या\\tदिनांक\\tस्थिति$" })]),
    q("अंतिम पैराग्राफ (\"ई-ऑफिस से सम्बन्धित…\") के बाद HOME → Borders → Horizontal Line लगाइए एवं उस पर डबल-क्लिक करके Format Horizontal Line से Width 50%, Height 2 pt, Use solid color के साथ Color Theme Colors से \"Blue, Accent 1\" एवं Alignment Right कीजिए।",
      "1. अंतिम पैराग्राफ के अंत में क्लिक करें।\n2. HOME → **Borders ▾** → **Horizontal Line**।\n3. लाइन पर **डबल-क्लिक** → Width: **50%**, Height: **2 pt**, **Use solid color (no shade)** ✔, Color: **Blue, Accent 1**, Alignment: **Right** → **OK**।\n\nजाँच: अंतिम पैराग्राफ के नीचे दाईं ओर आधी चौड़ाई की नीली लाइन।",
      [anyBlock(15, { ruleWidth: ["50%"], ruleHeight: { regex: "^2(\\.0+)?pt$" }, ruleColor: ["5B9BD5"], ruleAlign: ["right"] })]),
    q("तृतीय पैराग्राफ (\"फाइल कहाँ और…\") पर Borders and Shading से Box बॉर्डर लगाइए एवं Options से From text: Left 12 pt तथा Right 12 pt कीजिए (Top, Bottom 1 pt ही रहें)।",
      "1. तृतीय पैराग्राफ में क्लिक करें।\n2. HOME → **Borders ▾** → **Borders and Shading…** → Setting **Box**।\n3. **Options…** → From text: Left **12 pt**, Right **12 pt** (Top, Bottom 1 pt) → **OK** → Apply to: **Paragraph** → **OK**।\n\nजाँच: बॉर्डर और अक्षरों के बीच दाएँ-बाएँ अधिक जगह।",
      [value(4, "attrs.border", { regex: "solid" }), value(4, "attrs.padding", { regex: "^1pt 12pt$|^1pt 12pt 1pt 12pt$" })]),
    q("DESIGN → Page Borders से Box पेज बॉर्डर लगाइए एवं Options से Measure from: Edge of page रखते हुए चारों ओर (Top, Bottom, Left, Right) 20 pt कीजिए।",
      "1. DESIGN → **Page Borders** → Setting: **Box**।\n2. **Options…** → Measure from: **Edge of page** → Top, Bottom, Left, Right: **20 pt** → **OK** → **OK**।\n\nजाँच: पेज बॉर्डर पेज के किनारे से 20 pt पर।",
      [page("border", { regex: "^\\S+ (solid|double|dotted|dashed) \\S+( \\S+)* gap:20,20,20,20( |$)" })]),
    q("इसी पेज बॉर्डर का Apply to: \"This section - All except first page\" कीजिए (बॉर्डर पहले पेज पर न रहे)।",
      "1. DESIGN → **Page Borders**।\n2. Apply to: **This section - All except first page** → **OK**।\n\nजाँच: पहले पेज पर बॉर्डर नहीं, दूसरे पेज पर है।",
      [page("border", { regex: " apply:s1-rest( |$)" })]),
    q("चतुर्थ पैराग्राफ (\"राजस्थान के सभी…\") पर Borders and Shading → Shading → Patterns से Style 12.5% एवं Color Theme Colors से \"Orange, Accent 2\" दीजिए (Fill: No Color)।",
      "1. चतुर्थ पैराग्राफ में क्लिक करें।\n2. HOME → **Borders ▾** → **Borders and Shading…** → **Shading** टैब।\n3. Fill: **No Color** → Patterns: Style **12.5%**, Color **Orange, Accent 2** → Apply to: **Paragraph** → **OK**।\n\nजाँच: पैराग्राफ के पीछे हल्की नारंगी छाया।",
      [value(5, "attrs.backgroundColor", hexOrRgb(mix("FFFFFF", "ED7D31", 0.125)))]),
  ];
  return { title: "EFFICIENCY TEST 26", topic: "ई-ऑफिस", pattern: "new paper", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-26-start.json"), questions };
}
// Shading > Patterns mixed over the fill, as the editor does (lib/word-colors.ts mixColors).
function mix(fill: string, pattern: string, strength: number) {
  const ch = (hex: string) => [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const a = ch(fill), c = ch(pattern);
  return a.map((v, i) => Math.round(Math.max(0, Math.min(255, v * (1 - strength) + c[i] * strength))).toString(16).padStart(2, "0").toUpperCase()).join("");
}

// ---------------------------------------------------------------- Tests 27 and 28 (owner, 15 Dec 2026)
// Exam-style papers on options no earlier paper asked: Change Case (Capitalize Each Word / Sentence case), character
// Scale and Expanded spacing, Format Painter, paragraph Sort descending, Hanging indent, Spacing Before/After, Exactly
// line spacing, Hidden text, Wave underline colour, Multilevel list, ° and ₹ symbols, Date & Time, page-number formats,
// e-mail hyperlink, custom watermark colour/layout, Shadow page border, Line Numbers, Section Break, Three columns,
// Hyphenation, table Merge / Delete column / Insert Row Below / Sort descending, Draft view, Gridlines and Ruler.
function test27() {
  const b = paperBuilder();
  const left = { alignment: "left", spaceAfter: 0 };
  const paragraphs = [
    b.paragraph([run("राजस्थान पर्यटन", { fontSize: 24, bold: true })], { alignment: "center" }),
    b.paragraph([run("padharo mhare des – rajasthan tourism", { fontFamily: "Calibri", fontSize: 14 })], { alignment: "center" }),
    b.paragraph([run("राजस्थान अपने किलों, महलों, झीलों और रेगिस्तान के कारण देश-विदेश के पर्यटकों का प्रिय राज्य है।")]),
    b.paragraph([run("प्रमुख किले", { fontSize: 16, bold: true, italic: true, underline: true, color: "C55A11" })], { alignment: "left" }),
    b.paragraph([run("चित्तौड़गढ़, कुंभलगढ़, रणथंभौर, गागरोन, आमेर और जैसलमेर के किले यूनेस्को की विश्व धरोहर सूची में शामिल हैं।")]),
    b.paragraph([run("प्रमुख झीलें")], { alignment: "left" }),
    b.paragraph([run("उदयपुर को झीलों की नगरी कहा जाता है। यहाँ पिछोला, फतेहसागर और उदयसागर जैसी सुंदर झीलें हैं, जिन्हें देखने हर वर्ष लाखों पर्यटक आते हैं।")]),
    b.paragraph([run("गर्मियों में पश्चिमी राजस्थान का तापमान 48 C तक पहुँच जाता है, इसलिए यहाँ घूमने का उपयुक्त समय अक्टूबर से मार्च है।")]),
    b.paragraph([run("जयपुर")], left),
    b.paragraph([run("उदयपुर")], left),
    b.paragraph([run("जोधपुर")], left),
    b.paragraph([run("बीकानेर")], left),
    b.paragraph([run("अजमेर")], { alignment: "left" }),
    b.paragraph([run("दिनांक: ")], { alignment: "left" }),
    b.table([["प्रमुख किले – विवरण", "", "", ""], ["किला", "जिला", "निर्माण वर्ष", "टिप्पणी"], ["आमेर किला", "जयपुर", "1592", "विश्व धरोहर"], ["मेहरानगढ़", "जोधपुर", "1459", "संग्रहालय"], ["सोनार किला", "जैसलमेर", "1156", "विश्व धरोहर"]]),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const questions = [
    q("द्वितीय पंक्ति \"padharo mhare des – rajasthan tourism\" को HOME → Change Case से \"Capitalize Each Word\" कीजिए।",
      "1. पंक्ति \"padharo mhare des – rajasthan tourism\" सेलेक्ट करें।\n2. HOME → **Change Case (Aa ▾)** → **Capitalize Each Word**।\n\nजाँच: पंक्ति \"Padharo Mhare Des – Rajasthan Tourism\" हो गई।",
      [text(1, "Padharo Mhare Des – Rajasthan Tourism", { caseSensitive: true })]),
    q("मुख्य शीर्षक \"राजस्थान पर्यटन\" को Font डायलॉग → Advanced से Character Spacing में Scale 150% कीजिए।",
      "1. मुख्य शीर्षक सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → **Advanced** टैब → Scale: **150%** → **OK**।\n\nजाँच: शीर्षक के अक्षर चौड़े हो गए।",
      [words(0, { charScale: [150] })]),
    q("प्रथम पैराग्राफ (\"राजस्थान अपने किलों…\") को Font डायलॉग → Advanced से Spacing \"Expanded\" By 2 pt दीजिए।",
      "1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → **Advanced** टैब → Spacing: **Expanded**, By: **2 pt** → **OK**।\n\nजाँच: अक्षरों के बीच दूरी बढ़ गई।",
      [words(2, { charSpacing: [2] })]),
    q("उप-शीर्षक \"प्रमुख किले\" की फॉर्मेटिंग HOME → Format Painter से उप-शीर्षक \"प्रमुख झीलें\" पर लगाइए।",
      "1. उप-शीर्षक \"प्रमुख किले\" में क्लिक करें।\n2. HOME → **Format Painter** (ब्रश) पर क्लिक करें।\n3. उप-शीर्षक \"प्रमुख झीलें\" को माउस से सेलेक्ट करें।\n\nजाँच: \"प्रमुख झीलें\" भी 16 साइज, बोल्ड, इटैलिक, अंडरलाइन और नारंगी-भूरे रंग में।",
      [words(5, { bold: [true], italic: [true], underline: [true], color: ["C55A11"], fontSize: [16] })]),
    q("शहरों की सूची (जयपुर … अजमेर) को HOME → Sort से Text के अनुसार Descending (घटते) क्रम में कीजिए।",
      "1. जयपुर से अजमेर तक पाँचों पंक्तियाँ सेलेक्ट करें।\n2. HOME → Paragraph ग्रुप → **Sort (A↓Z)** → Sort by: **Paragraphs**, Type: **Text**, **Descending** → **OK**।\n\nजाँच: क्रम बीकानेर, जोधपुर, जयपुर, उदयपुर, अजमेर।",
      ["बीकानेर", "जोधपुर", "जयपुर", "उदयपुर", "अजमेर"].map((city, i) => words(8 + i, { text: [city] }))),
    q("तृतीय पैराग्राफ (\"उदयपुर को झीलों की नगरी…\") को Paragraph डायलॉग से Special: Hanging, By 1.27 cm (0.5\") दीजिए।",
      "1. तृतीय पैराग्राफ में क्लिक करें।\n2. HOME → Paragraph ग्रुप **↘** → Indentation → Special: **Hanging**, By: **1.27 cm** → **OK**।\n\nजाँच: पहली लाइन बाईं ओर, बाकी लाइनें अंदर से शुरू।",
      [value(6, "attrs.specialIndentMode", ["hanging"]), value(6, "attrs.specialIndentAmount", { regex: "^(0\\.5in|1\\.27cm|36pt)$" })]),
    q("चतुर्थ पैराग्राफ में \"48 C\" के 48 एवं C के बीच की खाली जगह हटाकर INSERT → Symbol से डिग्री चिह्न ° लगाइए (48°C)।",
      "1. \"48 C\" में 48 और C के बीच की खाली जगह हटाएँ और कर्सर वहीं रखें।\n2. INSERT → **Symbol** → **More Symbols…** → **°** (Degree Sign) → **Insert** → **Close**।\n\nजाँच: \"48°C\"।",
      [text(7, "48°C")]),
    q("पंक्ति \"दिनांक:\" के बाद INSERT → Date & Time से आज की दिनांक dd-MM-yyyy (जैसे 15-12-2026) फॉर्मेट में लगाइए।",
      "1. \"दिनांक: \" के अंत में क्लिक करें।\n2. INSERT → **Date & Time** → Available formats में **dd-MM-yyyy** (जैसे 15-12-2026) चुनें → **OK**।\n\nजाँच: \"दिनांक: 15-12-2026\" जैसी आज की दिनांक।",
      [words(13, { text: { regex: "^दिनांक: ?[0-3][0-9]-[01][0-9]-20[0-9]{2}$" } })]),
    q("INSERT → Page Number → Bottom of Page से \"Plain Number 3\" (दाईं ओर) पेज नंबर लगाइए एवं Format Page Numbers से Number format \"i, ii, iii, …\" कीजिए।",
      "1. INSERT → **Page Number** → **Bottom of Page** → **Plain Number 3**।\n2. INSERT → **Page Number** → **Format Page Numbers…** → Number format: **i, ii, iii, …** → **OK**।\n\nजाँच: फुटर में दाईं ओर \"i\"।",
      [{ rule: "run", kind: "footer", props: { field: ["page-number|bottom|right"], text: { regex: "^(i|ii|iii|iv)$" } } }, { rule: "text", kind: "footer", find: "i", caseSensitive: true }]),
    q("DESIGN → Watermark → Custom Watermark से Text watermark \"PADHARO MHARE DES\" लगाइए, जिसका Color Theme Colors से \"Orange, Accent 2\" एवं Layout Horizontal हो।",
      "1. DESIGN → **Watermark** → **Custom Watermark…** → **Text watermark**।\n2. Text: **PADHARO MHARE DES** → Color: **Orange, Accent 2** → Layout: **Horizontal** → **OK**।\n\nजाँच: पेज के बीच सीधा (आड़ा) नारंगी वॉटरमार्क।",
      [page("watermark", ["PADHARO MHARE DES"]), page("watermarkColor", ["ED7D31"]), page("watermarkLayout", ["horizontal"])]),
    q("PAGE LAYOUT → Line Numbers से पूरे डॉक्यूमेंट में \"Continuous\" लाइन नंबर लगाइए।",
      "1. PAGE LAYOUT → **Line Numbers** → **Continuous**।\n\nजाँच: हर लाइन के बाईं ओर क्रमांक।",
      [0, 6, 12].map((place) => value(place, "attrs.lineNumbers", [true]))),
    q("पंक्ति \"दिनांक:\" के बाद (टेबल से ठीक पहले) PAGE LAYOUT → Breaks से \"Next Page\" सेक्शन ब्रेक लगाइए।",
      "1. \"दिनांक:\" पंक्ति के अंत में क्लिक करें।\n2. PAGE LAYOUT → **Breaks** → Section Breaks: **Next Page**।\n\nजाँच: टेबल नए पेज (नए सेक्शन) पर।",
      [value(14, "type", ["section-break"]), value(15, "type", ["table"])]),
    q("टेबल की प्रथम पंक्ति (\"प्रमुख किले – विवरण\") के चारों सेल TABLE TOOLS → LAYOUT → Merge Cells से मर्ज कीजिए।",
      "1. टेबल की पहली पंक्ति के चारों सेल सेलेक्ट करें।\n2. TABLE TOOLS → **LAYOUT** → **Merge Cells**।\n\nजाँच: पहली पंक्ति एक ही सेल बन गई।",
      [{ rule: "table", place: 0, onlyRow: 0, onlyColumn: 0, cellProps: { colspan: [3, 4] } }]),
    q("टेबल का \"टिप्पणी\" कॉलम TABLE TOOLS → LAYOUT → Delete → Delete Columns से हटाइए।",
      "1. \"टिप्पणी\" कॉलम के किसी सेल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Delete** → **Delete Columns**।\n\nजाँच: टेबल में तीन कॉलम (किला, जिला, निर्माण वर्ष) बचे।",
      [{ rule: "table", place: 0, columns: 3, rowCount: 5 }, { rule: "text", kind: "table", place: 0, find: "टिप्पणी", minCount: 0, maxCount: 0 }, { rule: "text", kind: "table", place: 0, find: "निर्माण वर्ष" }]),
    q("VIEW टैब से डॉक्यूमेंट को \"Draft\" व्यू में कीजिए।",
      "1. VIEW → Views ग्रुप → **Draft**।\n\nजाँच: पेज के किनारे/हेडर-फुटर नहीं दिखते, केवल टेक्स्ट।",
      [page("view.mode", ["draft"])]),
  ];
  return { title: "EFFICIENCY TEST 27", topic: "राजस्थान पर्यटन", pattern: "new paper", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-27-start.json"), questions };
}

function test28() {
  const b = paperBuilder();
  const left = { alignment: "left", spaceAfter: 0 };
  const paragraphs = [
    b.paragraph([run("सूचना का अधिकार अधिनियम 2005", { fontSize: 22, bold: true })], { alignment: "center" }),
    b.paragraph([run("RIGHT TO INFORMATION ACT, 2005 IS A LANDMARK LAW.", { fontFamily: "Calibri", fontSize: 14 })], { alignment: "center" }),
    b.paragraph([run("सूचना का अधिकार अधिनियम 12 अक्टूबर 2005 से पूरे देश में लागू है। इससे शासन में पारदर्शिता और जवाबदेही बढ़ी है।")]),
    b.paragraph([run("(केवल कार्यालय उपयोग हेतु)")], { alignment: "right" }),
    b.paragraph([run("कोई भी भारतीय नागरिक लिखित आवेदन देकर किसी भी लोक प्राधिकारी से उसके कार्यों से सम्बन्धित सूचना माँग सकता है।")]),
    b.paragraph([run("लोक सूचना अधिकारी को 30 दिन के भीतर सूचना देनी होती है। जीवन और स्वतंत्रता से जुड़े मामलों में यह समय सीमा केवल 48 घंटे है।")]),
    b.paragraph([run("राजस्थान में आवेदन शुल्क 10 है, जबकि गरीबी रेखा से नीचे के आवेदकों से कोई शुल्क नहीं लिया जाता।")]),
    b.paragraph([run("आवेदन की प्रक्रिया")], left),
    b.paragraph([run("आवेदन लिखना")], left),
    b.paragraph([run("शुल्क जमा करना")], left),
    b.paragraph([run("अपील की प्रक्रिया")], left),
    b.paragraph([run("प्रथम अपील")], left),
    b.paragraph([run("द्वितीय अपील")], { alignment: "left" }),
    b.paragraph([run("अधिक जानकारी के लिए ईमेल करें।")], { alignment: "left" }),
    b.table([["क्रम", "विभाग", "प्राप्त आवेदन", "निस्तारित"], ["1", "राजस्व", "120", "110"], ["2", "शिक्षा", "340", "320"], ["3", "पुलिस", "95", "90"], ["4", "चिकित्सा", "210", "200"]]),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const questions = [
    q("द्वितीय पंक्ति \"RIGHT TO INFORMATION ACT, 2005 IS A LANDMARK LAW.\" को HOME → Change Case से \"Sentence case.\" कीजिए।",
      "1. अंग्रेज़ी पंक्ति सेलेक्ट करें।\n2. HOME → **Change Case (Aa ▾)** → **Sentence case.**।\n\nजाँच: \"Right to information act, 2005 is a landmark law.\"",
      [text(1, "Right to information act, 2005 is a landmark law.", { caseSensitive: true })]),
    q("पंक्ति \"(केवल कार्यालय उपयोग हेतु)\" को Font डायलॉग से Effects में \"Hidden\" कीजिए।",
      "1. पंक्ति \"(केवल कार्यालय उपयोग हेतु)\" सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → Effects: **Hidden** ✔ → **OK**।\n\nजाँच: पंक्ति छिप गई (¶ चालू होने पर बिंदुदार अंडरलाइन के साथ दिखती है)।",
      [words(3, { hidden: [true] })]),
    q("प्रथम पैराग्राफ (\"सूचना का अधिकार अधिनियम 12 अक्टूबर…\") को Font डायलॉग से Underline style \"Wave\" दीजिए, जिसका Underline color Theme Colors से \"Blue, Accent 1\" हो।",
      "1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → Underline style: **Wave (लहरदार)** → Underline color: **Blue, Accent 1** → **OK**।\n\nजाँच: पैराग्राफ के नीचे नीली लहरदार रेखा।",
      [words(2, { underline: [true], underlineStyle: ["wavy"], underlineColor: ["5B9BD5"] })]),
    q("सूची (\"आवेदन की प्रक्रिया\" से \"द्वितीय अपील\" तक) पर HOME → Multilevel List से \"1. / 1.1. / 1.1.1.\" सूची लगाइए एवं उप-बिंदुओं (आवेदन लिखना, शुल्क जमा करना, प्रथम अपील, द्वितीय अपील) को Increase Indent से दूसरे स्तर (1.1.) पर कीजिए।",
      "1. सूची की छहों पंक्तियाँ सेलेक्ट करें।\n2. HOME → **Multilevel List** → List Library से **1. / 1.1. / 1.1.1.** चुनें।\n3. \"आवेदन लिखना\" व \"शुल्क जमा करना\" सेलेक्ट करके **Increase Indent** करें; इसी तरह \"प्रथम अपील\" व \"द्वितीय अपील\"।\n\nजाँच: 1. आवेदन की प्रक्रिया, 1.1. आवेदन लिखना, 1.2. शुल्क जमा करना, 2. अपील की प्रक्रिया, 2.1. प्रथम अपील, 2.2. द्वितीय अपील।",
      [{ rule: "list", minItems: 6, minLevels: 2 }, value(7, "attrs.listStyle", { regex: "^multilevel-decimal" }), value(8, "attrs.listLevel", [2, "2"]), value(10, "attrs.listLevel", [1, "1"]), value(12, "attrs.listLevel", [2, "2"])]),
    q("द्वितीय पैराग्राफ (\"कोई भी भारतीय नागरिक…\") को Paragraph डायलॉग से Spacing Before 18 pt एवं After 6 pt दीजिए।",
      "1. द्वितीय पैराग्राफ में क्लिक करें।\n2. HOME → Paragraph ग्रुप **↘** → Spacing: Before **18 pt**, After **6 pt** → **OK**।\n\nजाँच: पैराग्राफ के ऊपर अधिक और नीचे कम जगह।",
      [value(4, "attrs.marginTop", ["18pt"]), value(4, "attrs.marginBottom", ["6pt"])]),
    q("तृतीय पैराग्राफ (\"लोक सूचना अधिकारी…\") को Line Spacing Options से Line spacing \"Multiple\" At 1.8 कीजिए।",
      "1. तृतीय पैराग्राफ में क्लिक करें।\n2. HOME → **Line and Paragraph Spacing** → **Line Spacing Options…** → Line spacing: **Multiple**, At: **1.8** → **OK**।\n\nजाँच: लाइनों के बीच की दूरी बढ़ गई।",
      [value(5, "attrs.lineHeight", ["1.8", 1.8])]),
    q("चतुर्थ पैराग्राफ में \"शुल्क 10\" के 10 से ठीक पहले INSERT → Symbol से रुपया चिह्न ₹ लगाइए (₹10)।",
      "1. \"10\" से ठीक पहले क्लिक करें।\n2. INSERT → **Symbol** → **More Symbols…** → **₹** (Indian Rupee Sign) → **Insert** → **Close**।\n\nजाँच: \"शुल्क ₹10\"।",
      [text(6, "₹10")]),
    q("अंतिम पंक्ति के शब्द \"ईमेल करें\" पर INSERT → Hyperlink → E-mail Address से rti@rajasthan.gov.in का लिंक लगाइए।",
      "1. \"ईमेल करें\" सेलेक्ट करें।\n2. INSERT → **Hyperlink** (Ctrl+K) → Link to: **E-mail Address** → E-mail address: **rti@rajasthan.gov.in** → **OK**। (Address बॉक्स में सीधे **mailto:rti@rajasthan.gov.in** भी लिख सकते हैं।)\n\nजाँच: \"ईमेल करें\" नीला अंडरलाइन लिंक (mailto:rti@rajasthan.gov.in)।",
      [{ rule: "run", kind: "body", place: 13, props: { text: ["ईमेल करें"], href: { regex: "^(mailto:)?rti@rajasthan\\.gov\\.in$" } } }]),
    q("INSERT → Page Number → Top of Page से \"Plain Number 2\" (बीच में) पेज नंबर लगाइए एवं Format Page Numbers से Number format \"I, II, III, …\" कीजिए।",
      "1. INSERT → **Page Number** → **Top of Page** → **Plain Number 2**।\n2. INSERT → **Page Number** → **Format Page Numbers…** → Number format: **I, II, III, …** → **OK**।\n\nजाँच: हेडर में बीच में \"I\"।",
      [{ rule: "run", kind: "header", props: { field: ["page-number|top|center"], text: { regex: "^(I|II|III|IV)$" } } }, { rule: "text", kind: "header", find: "I", caseSensitive: true }]),
    q("DESIGN → Page Borders से Shadow पेज बॉर्डर लगाइए, जिसका Color Theme Colors से \"Green, Accent 6\" एवं Width 2¼ pt हो।",
      "1. DESIGN → **Page Borders** → Setting: **Shadow**।\n2. Color: **Green, Accent 6** → Width: **2 ¼ pt** → **OK**।\n\nजाँच: पेज पर हरा बॉर्डर, दाएँ-नीचे छाया।",
      [page("border", { regex: "^3px solid #?70AD47( \\S+)* effect:shadow( |$)" })]),
    q("PAGE LAYOUT → Columns से पूरे डॉक्यूमेंट को \"Three\" कॉलम में कीजिए।",
      "1. PAGE LAYOUT → **Columns** → **Three**।\n\nजाँच: टेक्स्ट तीन कॉलम में।",
      [page("columnCount", ["3", 3])]),
    q("PAGE LAYOUT → Hyphenation से \"Automatic\" हाइफ़नेशन चालू कीजिए।",
      "1. PAGE LAYOUT → **Hyphenation** → **Automatic**।\n\nजाँच: Hyphenation मेनू में Automatic ✔।",
      [0, 6, 13].map((place) => value(place, "attrs.hyphens", ["auto"]))),
    q("टेबल की अंतिम पंक्ति के नीचे TABLE TOOLS → LAYOUT → Insert Below से नई पंक्ति जोड़िए एवं उसमें \"5 | पंचायती राज | 60 | 55\" लिखिए।",
      "1. टेबल की अंतिम पंक्ति में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Insert Below**।\n3. नई पंक्ति में क्रमशः **5**, **पंचायती राज**, **60**, **55** लिखें।\n\nजाँच: टेबल में 6 पंक्तियाँ।",
      [{ rule: "table", place: 0, rowCount: 6 }, { rule: "text", kind: "table", place: 0, find: "पंचायती राज" }]),
    q("टेबल को \"प्राप्त आवेदन\" कॉलम के अनुसार TABLE TOOLS → LAYOUT → Sort से Number प्रकार में Descending (बड़े से छोटे) क्रम में सॉर्ट कीजिए (Header row रहे)।",
      "1. टेबल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Sort** → My list has: **Header row** → Sort by: **प्राप्त आवेदन** (Column 3), Type: **Number**, **Descending** → **OK**।\n\nजाँच: शिक्षा (340) सबसे ऊपर, पंचायती राज (60) सबसे नीचे।",
      ([["340", 1], ["210", 2], ["120", 3], ["95", 4]] as const).map(([count, at]) => value(14, `attrs.rows.${at}.2`, [count]))),
    q("VIEW टैब से Gridlines चालू (✔) एवं Ruler बंद (✘) कीजिए।",
      "1. VIEW → Show ग्रुप → **Gridlines** ✔।\n2. **Ruler** ✘।\n\nजाँच: पेज पर ग्रिड की लाइनें, ऊपर रूलर नहीं।",
      [page("view.gridlines", [true]), page("view.ruler", [false])]),
  ];
  return { title: "EFFICIENCY TEST 28", topic: "सूचना का अधिकार", pattern: "new paper", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-28-start.json"), questions };
}

// ---------------------------------------------------------------- Tests 29 and 30 (owner, 15 Dec 2026)
// Only Word options no earlier paper or live exam had asked (all 571 questions in the database checked, English and
// Hindi wording). Test 30 Q8-Q15 were asked once before; the owner approved both lists on 15 Dec 2026.
function test29() {
  const b = paperBuilder();
  const left = { alignment: "left", spaceAfter: 0 };
  const paragraphs = [
    b.paragraph([run("प्रधानमंत्री जन धन योजना", { fontSize: 22, bold: true })], { alignment: "center" }),
    b.paragraph([run("जन धन योजना - वित्तीय समावेशन का राष्ट्रीय मिशन", { fontSize: 16 })], { alignment: "center" }),
    b.paragraph([run("इस योजना की शुरुआत 28 अगस्त 2014 को हुई थी। इसका उद्देश्य देश के हर परिवार को बैंकिंग सुविधा से जोड़ना है।", { bold: true, italic: true, underline: true, color: "C00000", fontSize: 16 })]),
    b.paragraph([run("इस योजना में शून्य बैलेंस पर बचत खाता खोला जा सकता है और खाताधारक को रुपे डेबिट कार्ड दिया जाता है।")]),
    b.paragraph([run("Every bank account holder gets a RuPay card. Many banks run bank mitra centres in villages, but a piggybank is not a bank.", { fontFamily: "Calibri" })]),
    b.paragraph([run("खाताधारक को मिलने वाले लाभ")], { alignment: "left" }),
    b.paragraph([run("₹2 लाख का दुर्घटना बीमा")], left),
    b.paragraph([run("₹10,000 तक की ओवरड्राफ्ट सुविधा")], left),
    b.paragraph([run("सरकारी योजनाओं का प्रत्यक्ष लाभ अंतरण (DBT)")], left),
    b.paragraph([run("मोबाइल बैंकिंग की सुविधा")], { alignment: "left" }),
    b.paragraph([run("खाता खोलने के लिए ई-केवाईसी (e-KYC) आवश्यक है।")], { alignment: "left" }),
    b.table([["वित्तीय वर्ष", "खाते (करोड़)", "जमा राशि (₹ हजार करोड़)", "टिप्पणी"], ["2019", "37", "100", "लक्ष्य पूरा"], ["2022", "46", "170", "बढ़ोतरी"], ["2025", "55", "250", "रिकॉर्ड"], ["अधिकतम", "", "", ""]]),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const questions = [
    q("तृतीय पैराग्राफ (\"इस योजना की शुरुआत 28 अगस्त 2014…\") की सारी फॉर्मेटिंग HOME → Clear All Formatting से हटाइए।",
      "1. तृतीय पैराग्राफ (\"इस योजना की शुरुआत…\") सेलेक्ट करें।\n2. HOME → Font ग्रुप में **Clear All Formatting** (A रबर वाला बटन) पर क्लिक करें।\n\nजाँच: पैराग्राफ से Bold, Italic, Underline, लाल रंग व 16 साइज़ हट गए।",
      [words(2, { bold: [false, null], italic: [false, null], underline: [false, null], color: { regex: "^(?!C00000$)" } })]),
    q("चतुर्थ पैराग्राफ के शब्द \"शून्य बैलेंस\" पर Borders and Shading से Box बॉर्डर लगाइए, जिसका Apply to: Text हो (पूरे पैराग्राफ पर नहीं)।",
      "1. \"शून्य बैलेंस\" सेलेक्ट करें।\n2. HOME → **Borders ▾** → **Borders and Shading…** → Setting: **Box** → Apply to: **Text** → **OK**।\n\nजाँच: केवल \"शून्य बैलेंस\" के चारों ओर बॉक्स (पूरे पैराग्राफ पर नहीं)।",
      [{ rule: "run", kind: "body", place: 3, props: { text: ["शून्य बैलेंस"], textBorder: { regex: "^\\S+:" } } }]),
    q("द्वितीय पंक्ति \"जन धन योजना - वित्तीय समावेशन…\" में हाइफ़न (-) की जगह INSERT → Symbol → Special Characters से Em Dash (—) लगाइए।",
      "1. द्वितीय पंक्ति में \"योजना - वित्तीय\" का हाइफ़न (-) सेलेक्ट करें।\n2. INSERT → **Symbol** → **More Symbols…** → **Special Characters** टैब → **Em Dash** → **Insert** → **Close**।\n\nजाँच: \"जन धन योजना — वित्तीय समावेशन…\"।",
      [text(1, "योजना — वित्तीय")]),
    q("पंक्ति \"खाता खोलने के लिए ई-केवाईसी…\" में \"ई-केवाईसी\" के हाइफ़न (-) की जगह INSERT → Symbol → Special Characters से Nonbreaking Hyphen लगाइए।",
      "1. \"ई-केवाईसी\" का हाइफ़न (-) सेलेक्ट करें।\n2. INSERT → **Symbol** → **More Symbols…** → **Special Characters** → **Nonbreaking Hyphen** (Ctrl+Shift+_) → **Insert** → **Close**।\n\nजाँच: \"ई‑केवाईसी\" लाइन के अंत में कभी नहीं टूटेगा।",
      [text(10, "ई\u2011केवाईसी")]),
    q("अंग्रेज़ी पैराग्राफ में HOME → Replace से Match prefix (✔) लगाकर \"bank\" को \"Bank\" से Replace All कीजिए (\"piggybank\" वैसा ही रहे)।",
      "1. HOME → **Replace** (Ctrl+H)।\n2. Find what: **bank**, Replace with: **Bank** → **More >>** → **Match prefix** ✔ → **Replace All** → OK।\n\nजाँच: \"Every Bank account… Many Banks run Bank mitra… not a Bank.\" परंतु \"piggybank\" वैसा ही (4 बदलाव)।",
      [text(4, "Every Bank account holder gets a RuPay card. Many Banks run Bank mitra centres in villages, but a piggybank is not a Bank.", { caseSensitive: true })]),
    q("टेबल के \"टिप्पणी\" सेल को TABLE TOOLS → LAYOUT → Split Cells से 2 कॉलम (1 रो) में बाँटिए।",
      "1. टेबल में \"टिप्पणी\" सेल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Split Cells** → Number of columns: **2**, Number of rows: **1** → **OK**।\n\nजाँच: हेडर पंक्ति में \"टिप्पणी\" के बाद एक नया खाली सेल।",
      [value(11, "attrs.rows.0.3", ["टिप्पणी"]), value(11, "attrs.cellFormats.1.3.colspan", [2, "2"])]),
    q("टेबल की पहली रो (हेडर) की ऊँचाई Table Properties → Row से Specify height 1 cm, Row height is: Exactly कीजिए।",
      "1. टेबल की पहली रो में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Properties** → **Row** टैब → Specify height ✔ **1 cm** → Row height is: **Exactly** → **OK**।\n\nजाँच: हेडर पंक्ति की ऊँचाई ठीक 1 cm।",
      [value(11, "attrs.rowHeights.0", [1, "1"]), value(11, "attrs.rowHeightRules.0", ["exactly"])]),
    q("टेबल की पहली रो (हेडर) के लिए Table Properties → Row से \"Allow row to break across pages\" बंद (✘) कीजिए।",
      "1. टेबल की पहली रो में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Properties** → **Row** टैब → **Allow row to break across pages** ✘ → **OK**।\n\nजाँच: हेडर पंक्ति दो पेजों में नहीं टूटेगी।",
      [value(11, "attrs.rowCantSplit.0", [true])]),
    q("Table Properties → Table से टेबल का Indent from left 1 cm कीजिए।",
      "1. टेबल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Properties** → **Table** टैब → Indent from left: **1 cm** → **OK**।\n\nजाँच: टेबल बाईं ओर से 1 cm अंदर खिसक गई।",
      [value(11, "attrs.tableIndent", [1, "1"])]),
    q("Table Properties → Alt Text से टेबल का Title \"खाता विवरण\" लिखिए।",
      "1. टेबल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Properties** → **Alt Text** टैब → Title: **खाता विवरण** → **OK**।\n\nजाँच: Table Properties → Alt Text में Title \"खाता विवरण\"।",
      [value(11, "attrs.tableTitle", ["खाता विवरण"])]),
    q("हेडर सेल \"जमा राशि (₹ हजार करोड़)\" पर Table Properties → Cell → Options से \"Fit text\" चालू (✔) कीजिए।",
      "1. \"जमा राशि (₹ हजार करोड़)\" सेल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Properties** → **Cell** टैब → **Options…** → **Fit text** ✔ → **OK** → **OK**।\n\nजाँच: सेल का टेक्स्ट सिकुड़कर एक ही लाइन में आ गया (नीली रेखा के साथ)।",
      [value(11, "attrs.cellFormats.0.2.fitText", [true])]),
    q("\"अधिकतम\" रो के \"खाते (करोड़)\" सेल में TABLE TOOLS → LAYOUT → Formula से =MAX(ABOVE) लगाइए।",
      "1. \"अधिकतम\" पंक्ति में \"खाते (करोड़)\" कॉलम के सेल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Formula** → Formula: **=MAX(ABOVE)** (पहले से लिखा =SUM(ABOVE) हटाएँ) → **OK**।\n\nजाँच: सेल में 55।",
      [value(11, "attrs.rows.4.1", ["55"])]),
    q("टेबल की पहली रो (हेडर) को TABLE TOOLS → LAYOUT → Alignment से \"Align Bottom Center\" कीजिए।",
      "1. टेबल की पहली रो सेलेक्ट करें (LAYOUT → Select → Select Row)।\n2. TABLE TOOLS → **LAYOUT** → Alignment ग्रुप → **Align Bottom Center**।\n\nजाँच: हेडर के शब्द सेल में नीचे बीच में।",
      [row(0, { align: ["center"], valign: ["bottom"] })]),
    q("टेबल पर TABLE TOOLS → DESIGN → Borders से \"Inside Borders\" लगाइए (टेबल में अभी केवल बाहरी बॉर्डर है)।",
      "1. पूरी टेबल सेलेक्ट करें (LAYOUT → Select → Select Table)।\n2. TABLE TOOLS → **DESIGN** → **Borders ▾** → **Inside Borders**।\n\nजाँच: टेबल के अंदर की सभी लाइनें दिखने लगीं।",
      [value(11, "attrs.cellFormats.2.2.borderTop", { regex: "^solid" }), value(11, "attrs.cellFormats.2.2.borderLeft", { regex: "^solid" }), value(11, "attrs.cellFormats.1.1.borderRight", { regex: "^solid" })]),
    q("VIEW टैब से डॉक्यूमेंट को Outline व्यू में कीजिए।",
      "1. VIEW → Views ग्रुप → **Outline**।\n\nजाँच: डॉक्यूमेंट Outline व्यू में (OUTLINING टैब)।",
      [page("view.mode", ["outline"])]),
  ];
  return { title: "EFFICIENCY TEST 29", topic: "प्रधानमंत्री जन धन योजना", pattern: "new paper", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-29-start.json"), questions };
}

function test30() {
  const b = paperBuilder();
  const paragraphs = [
    b.paragraph([run("पर्यावरण संरक्षण", { fontSize: 22, bold: true })], { alignment: "center" }),
    b.paragraph([run("Save Environment, Save Life", { fontFamily: "Calibri", fontSize: 16 })], { alignment: "center" }),
    b.paragraph([run("वायु प्रदूषण का मुख्य कारण वाहनों और कारखानों से निकलने वाली CO2 जैसी गैसें हैं। इनसे पृथ्वी का तापमान लगातार बढ़ रहा है।")]),
    b.paragraph([run("पेड़-पौधे, नदियाँ, पहाड़, वन्य जीव आदि... सभी हमारे पर्यावरण के अंग हैं और इनकी रक्षा करना हमारा कर्तव्य है।")]),
    b.paragraph([run("राजस्थान सरकार ने हरित राजस्थान अभियान के अंतर्गत हर वर्ष करोड़ों पौधे लगाने का लक्ष्य रखा है।")]),
    b.paragraph([run("वृक्षारोपण आंकड़े")], { alignment: "left" }),
    b.table([["जिला", "लक्ष्य", "लगाए गए पौधे", "प्रतिशत"], ["जयपुर", "50000", "46000", "92"], ["जोधपुर", "40000", "38000", "95"], ["उदयपुर", "45000", "42750", "95"], ["कुल", "135000", "126750", ""]]),
    b.paragraph([run("प्रमुख पर्यावरण दिवस")], { alignment: "left" }),
    b.table([["विश्व पर्यावरण दिवस", "5 जून"], ["पृथ्वी दिवस", "22 अप्रैल"], ["ओज़ोन दिवस", "16 सितंबर"]]),
    b.end(),
  ];
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const questions = [
    q("पैराग्राफ \"पेड़-पौधे, …\" में \"आदि...\" के तीन बिंदुओं (...) की जगह INSERT → Symbol → Special Characters से Ellipsis (…) लगाइए।",
      "1. \"आदि...\" के तीनों बिंदु (...) सेलेक्ट करें।\n2. INSERT → **Symbol** → **More Symbols…** → **Special Characters** → **Ellipsis** (Alt+Ctrl+.) → **Insert** → **Close**।\n\nजाँच: \"आदि…\" (एक ही चिह्न)।",
      [text(3, "आदि…")]),
    q("अंतिम छोटी टेबल (पर्यावरण दिवस) को TABLE TOOLS → LAYOUT → Convert to Text से Commas द्वारा अलग किए गए टेक्स्ट में बदलिए।",
      "1. छोटी टेबल (पर्यावरण दिवस) में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Convert to Text** → Separate text with: **Commas** → **OK**।\n\nजाँच: \"विश्व पर्यावरण दिवस,5 जून\" जैसी तीन पंक्तियाँ, टेबल नहीं।",
      [text(8, "विश्व पर्यावरण दिवस,5 जून"), text(10, "ओज़ोन दिवस,16 सितंबर")]),
    q("वृक्षारोपण टेबल के \"लक्ष्य\" सेल में Table Properties → Cell → Options से \"Same as the whole table\" हटाकर Top एवं Bottom cell margin 0.2 cm कीजिए।",
      "1. \"लक्ष्य\" सेल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Properties** → **Cell** → **Options…** → **Same as the whole table** ✘ → Top: **0.2 cm**, Bottom: **0.2 cm** → **OK** → **OK**।\n\nजाँच: \"लक्ष्य\" सेल में ऊपर-नीचे अधिक जगह।",
      [value(6, "attrs.cellFormats.0.1.padTop", [0.2, "0.2"]), value(6, "attrs.cellFormats.0.1.padBottom", [0.2, "0.2"])]),
    q("वृक्षारोपण टेबल की \"कुल\" रो को TABLE TOOLS → LAYOUT → Delete → Delete Rows से हटाइए।",
      "1. \"कुल\" रो में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Delete** → **Delete Rows**।\n\nजाँच: टेबल में 4 पंक्तियाँ (हेडर + 3 जिले)।",
      [{ rule: "table", place: 0, rowCount: 4 }]),
    q("वृक्षारोपण टेबल के पहले सेल (\"जिला\") पर TABLE TOOLS → DESIGN → Borders से \"Diagonal Up Border\" लगाइए।",
      "1. \"जिला\" सेल में क्लिक करें।\n2. TABLE TOOLS → **DESIGN** → **Borders ▾** → **Diagonal Up Border**।\n\nजाँच: \"जिला\" सेल में नीचे-बाएँ से ऊपर-दाएँ तिरछी रेखा।",
      [value(6, "attrs.cellFormats.0.0.borderDiagonal", { regex: "^up " })]),
    q("वृक्षारोपण टेबल के Table Style Options में \"Banded Rows\" बंद (✘) कीजिए।",
      "1. वृक्षारोपण टेबल में क्लिक करें।\n2. TABLE TOOLS → **DESIGN** → Table Style Options → **Banded Rows** ✘।\n\nजाँच: Banded Rows का निशान हट गया।",
      [value(6, "attrs.bandedRows", [false]), value(6, "attrs.tableStyle", { regex: "\\S" })]),
    q("VIEW → Zoom से डॉक्यूमेंट का Zoom 150% कीजिए।",
      "1. VIEW → **Zoom** → **150%** → **OK**।\n\nजाँच: नीचे स्टेटस बार में 150%।",
      [page("view.zoom", [150, "150"])]),
    q("पैराग्राफ \"राजस्थान सरकार ने…\" को Font डायलॉग → Advanced से \"Kerning for fonts: 14 Points and above\" दीजिए।",
      "1. पैराग्राफ \"राजस्थान सरकार ने…\" सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** (Ctrl+D) → **Advanced** टैब → **Kerning for fonts** ✔ → Points and above: **14** → **OK**।\n\nजाँच: Font → Advanced में Kerning 14 pt।",
      [words(4, { kerningEnabled: [true], kerningMin: [14, "14"] })]),
    q("पैराग्राफ \"वायु प्रदूषण…\" में \"CO2\" के अंक 2 को Font डायलॉग → Advanced से Position \"Lowered\" By 3 pt कीजिए।",
      "1. \"CO2\" का अंक **2** सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** → **Advanced** → Position: **Lowered**, By: **3 pt** → **OK**।\n\nजाँच: CO₂ का 2 नीचे खिसक गया (साइज़ वही)।",
      [{ rule: "run", kind: "body", place: 2, props: { text: ["2"], charPosition: [-3, "-3"] } }]),
    q("अंग्रेज़ी पंक्ति \"Save Environment, Save Life\" को HOME → Change Case से \"tOGGLE cASE\" कीजिए।",
      "1. पंक्ति \"Save Environment, Save Life\" सेलेक्ट करें।\n2. HOME → **Change Case (Aa ▾)** → **tOGGLE cASE**।\n\nजाँच: \"sAVE eNVIRONMENT, sAVE lIFE\"।",
      [text(1, "sAVE eNVIRONMENT, sAVE lIFE", { caseSensitive: true })]),
    q("PAGE LAYOUT → Margins से \"Mirrored\" मार्जिन लगाइए।",
      "1. PAGE LAYOUT → **Margins** → **Mirrored** (Top 2.54, Bottom 2.54, Inside 3.18, Outside 2.54 cm)।\n\nजाँच: Inside मार्जिन 3.18 cm।",
      [page("padding", ["25.4mm 25.4mm 25.4mm 31.8mm"])]),
    q("वृक्षारोपण टेबल को TABLE TOOLS → LAYOUT → AutoFit से \"AutoFit Contents\" कीजिए।",
      "1. वृक्षारोपण टेबल में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **AutoFit** → **AutoFit Contents**।\n\nजाँच: कॉलम की चौड़ाई उनके टेक्स्ट के अनुसार।",
      [value(6, "attrs.tableLayout", ["auto"])]),
    q("वृक्षारोपण टेबल की पहली रो (हेडर) को TABLE TOOLS → LAYOUT → Text Direction से घुमाकर (ऊपर से नीचे) लिखिए।",
      "1. वृक्षारोपण टेबल की पहली रो सेलेक्ट करें।\n2. TABLE TOOLS → **LAYOUT** → **Text Direction** (एक बार क्लिक: ऊपर से नीचे)।\n\nजाँच: हेडर के शब्द खड़े (ऊपर से नीचे) लिखे दिखते हैं।",
      [row(0, { textDirection: ["down", "up"] })]),
    q("वृक्षारोपण टेबल की पहली रो को TABLE TOOLS → LAYOUT → Repeat Header Rows कीजिए।",
      "1. वृक्षारोपण टेबल की पहली रो में क्लिक करें।\n2. TABLE TOOLS → **LAYOUT** → **Repeat Header Rows**।\n\nजाँच: टेबल अगले पेज पर जाए तो हेडर फिर से दिखेगा।",
      [value(6, "attrs.repeatHeader", [true])]),
    q("DESIGN → Page Borders से Box पेज बॉर्डर लगाइए, जिसका Style \"Double wave\" एवं Color Theme Colors से \"Green, Accent 6\" हो।",
      "1. DESIGN → **Page Borders** → Setting: **Box** → Style: **Double wave** → Color: **Green, Accent 6** → **OK**।\n\nजाँच: पेज के चारों ओर हरी दोहरी लहरदार रेखा।",
      [page("border", { regex: "doubleWave #?70AD47" })]),
  ];
  return { title: "EFFICIENCY TEST 30", topic: "पर्यावरण संरक्षण", pattern: "new paper", matter: matterOf(paragraphs, "tests/fixtures/hindi-word-test-30-start.json"), questions };
}

const tests = [test13(), test22(), test23(), test24(), test25(), test26(), test27(), test28(), test29(), test30()];
writeFileSync("tests/fixtures/hindi-word-tests-exam-style.json", JSON.stringify({ tests }, null, 2));
console.log(tests.map((t) => `${t.title}: ${t.questions.length} questions, ${t.questions.filter((x) => !x.criteria.length).length} without checks yet, startDocument: ${"startDocument" in t.matter}`).join("\n"));

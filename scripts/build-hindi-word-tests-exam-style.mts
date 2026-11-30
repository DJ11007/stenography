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

const tests = [test13(), test22()];
writeFileSync("tests/fixtures/hindi-word-tests-exam-style.json", JSON.stringify({ tests }, null, 2));
console.log(tests.map((t) => `${t.title}: ${t.questions.length} questions, ${t.questions.filter((x) => !x.criteria.length).length} without checks yet, startDocument: ${"startDocument" in t.matter}`).join("\n"));

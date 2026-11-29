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

// ---------------------------------------------------------------- Test 14: जल संरक्षण (RSMSSB LDC 03-09-2019 pattern)
// The real exam paper: many questions REMOVE formatting that the paper already has (watermark, header, footer
// engrave, strikethrough, page colour, page border), and others format two paragraphs / two table columns at once.
// So this paper's practice document is a full editor document (schema 2) that starts with that formatting.
// Rules: DRAFT -- written after solving the paper in the editor (what each option saves).
function test14() {
  const r = (text: string, extra: Record<string, unknown> = {}) => ({ text, bold: false, italic: false, underline: false, strike: false, doubleStrike: false, superscript: false, subscript: false, fontFamily: "Mangal", fontSize: 14, color: null, highlight: null, href: null, bookmark: null, field: null, ...extra });
  let id = 0;
  const para = (runs: unknown[], alignment = "justify", attrs: Record<string, unknown> = {}) => ({ id: `block-${id++}`, type: "paragraph", alignment, runs, attrs: { marginLeft: "0in", marginRight: "0in", lineHeight: "1.15", marginTop: "0pt", marginBottom: "8pt", lineNumbers: false, dropCap: false, ...attrs } });
  const rows = [["योजना", "शुरुआत", "विभाग", "उद्देश्य"], ["जल जीवन मिशन", "2019", "जल शक्ति मंत्रालय", "हर घर नल से जल"], ["अटल भूजल योजना", "2019", "जल शक्ति मंत्रालय", "भूजल प्रबंधन"], ["अमृत सरोवर", "2022", "ग्रामीण विकास मंत्रालय", "तालाबों का निर्माण"], ["मुख्यमंत्री जल स्वावलंबन", "2016", "राजस्थान सरकार", "गाँवों को जल आत्मनिर्भर बनाना"]];
  const matter = {
    schemaVersion: "2",
    blocks: [
      { id: `block-${id++}`, type: "header", alignment: "center", runs: [r("जल संरक्षण अभियान – राजस्थान", { fontSize: 12 })], attrs: {} },
      // 0 Q4 remove strikethrough; Q12 left/right indent 0.5".
      para([r("जल संरक्षण का अर्थ है जल का सही उपयोग करना और उसे व्यर्थ बहने से रोकना। बढ़ती जनसंख्या और घटते भूजल स्तर के कारण आज जल संरक्षण हर नागरिक का कर्तव्य बन गया है।", { strike: true })]),
      // 1 Q5 bullets (with 3); Q8 shading (with 3).
      para([r("राजस्थान में वर्षा कम होती है, इसलिए यहाँ के लोगों ने सदियों पहले ही बावड़ी, जोहड़, टांका और कुंड जैसी जल संरचनाएँ बना ली थीं।")]),
      // 2 Q9 font colour.
      para([r("वर्षा जल संचयन द्वारा छतों पर गिरने वाले जल को टांकों में एकत्र करके पूरे वर्ष पीने के लिए सुरक्षित रखा जा सकता है।")]),
      // 3 Q5 bullets; Q8 shading.
      para([r("खेती में ड्रिप एवं फव्वारा सिंचाई अपनाकर जल की बचत की जा सकती है। इससे फसल को आवश्यकतानुसार ही जल मिलता है।")]),
      // 4 Q7 find "जल" -- also in the table and the paragraphs above.
      para([r("हमें नल खुला नहीं छोड़ना चाहिए और जल को व्यर्थ नहीं बहाना चाहिए, क्योंकि जल है तो कल है।")]),
      { id: `block-${id++}`, type: "table", alignment: "left", runs: [r(rows.flat().join(" "), { fontSize: 12 })], attrs: { rows, cellFormats: rows.map((row) => row.map(() => ({ fontSize: 12, fontFamily: "Mangal" }))) } },
      para([r("", { fontFamily: null, fontSize: null })], "left"),
      { id: `block-${id++}`, type: "footer", alignment: "center", runs: [r("जल बचाओ – जीवन बचाओ", { fontSize: 12, emboss: false, engrave: true })], attrs: {} },
    ],
    pageLayout: { padding: null, maxWidth: null, aspectRatio: null, columnCount: null, backgroundColor: "FFF2CC", border: "TODO", watermark: "CONFIDENTIAL", watermarkFont: "Calibri", watermarkSize: "auto", watermarkColor: "C0C0C0", watermarkSemitransparent: "true", watermarkLayout: "diagonal" },
    operations: [], savedAt: "1970-01-01T00:00:00.000Z",
  };
  const q = (instruction: string, solution: string, criteria: unknown[] = []) => ({ instruction, criteria, solution });
  const questions = [
    q("डॉक्यूमेंट में दिया गया Watermark (CONFIDENTIAL) हटाइए।", "1. DESIGN → **Watermark ▾** → **Remove Watermark**।\n\nजाँच: पेज पर CONFIDENTIAL न दिखे।"),
    q("डॉक्यूमेंट का Header हटाइए।", "1. INSERT → **Header ▾** → **Remove Header**।\n\nजाँच: पेज के ऊपर का टेक्स्ट हट जाए।"),
    q("Footer के टेक्स्ट से Engrave इफ़ेक्ट हटाइए (टेक्स्ट वही रहे)।", "1. फुटर पर डबल क्लिक करें, फुटर का टेक्स्ट सेलेक्ट करें।\n2. HOME → Font ग्रुप **↘** → Effects में **Engrave** ☐ (टिक हटाएँ) → **OK**।\n3. **Close Header and Footer**।\n\nजाँच: फुटर का टेक्स्ट सामान्य दिखे।"),
    q("प्रथम पैराग्राफ से Strikethrough हटाइए।", "1. प्रथम पैराग्राफ सेलेक्ट करें।\n2. HOME → **Strikethrough (abc)** बटन पर क्लिक करें।\n\nजाँच: शब्दों के बीच की लाइन हट जाए।"),
    q("द्वितीय एवं चतुर्थ पैराग्राफ पर एक साथ Bullets (●) लगाइए।", "1. द्वितीय पैराग्राफ सेलेक्ट करें, फिर **Ctrl** दबाकर चतुर्थ पैराग्राफ सेलेक्ट करें।\n2. HOME → **Bullets ▾** → **●**।\n\nजाँच: केवल इन दो पैराग्राफ पर बुलेट।"),
    q("टेबल के प्रथम कॉलम (योजना) पर Small Caps लगाइए।", "1. टेबल का प्रथम कॉलम सेलेक्ट करें (कॉलम के ऊपर क्लिक)।\n2. HOME → Font ग्रुप **↘** → Effects में **Small caps** ✔ → **OK**।\n\nजाँच: अंग्रेज़ी अक्षर हों तो छोटे कैपिटल में दिखें।"),
    q("पूरे डॉक्यूमेंट में शब्द \"जल\" को Find करके सभी को Yellow Highlight कीजिए।", "1. HOME → **Replace** (Ctrl+H) → Find what: **जल**, Replace with: **जल**।\n2. **More >>** → **Format ▾** → **Highlight** (पहले Text Highlight Color पीला चुना हो) → **Replace All**।\n\nजाँच: हर \"जल\" पीला।"),
    q("द्वितीय एवं चतुर्थ पैराग्राफ में Shading (Background Colour) दीजिए – Black व White के अलावा कोई भी रंग।", "1. द्वितीय पैराग्राफ सेलेक्ट करें, **Ctrl** दबाकर चतुर्थ पैराग्राफ भी।\n2. HOME → **Shading ▾** → कोई भी रंग (Black / White नहीं)।\n\nजाँच: दोनों पैराग्राफ के पीछे रंग।"),
    q("तृतीय पैराग्राफ का Font Colour बदलिए – Black व White के अलावा कोई भी रंग।", "1. तृतीय पैराग्राफ सेलेक्ट करें।\n2. HOME → **Font Color ▾** → कोई भी रंग (Black / White नहीं)।\n\nजाँच: अक्षर रंगीन।"),
    q("डॉक्यूमेंट का Page Colour हटाइए।", "1. DESIGN → **Page Color ▾** → **No Color**।\n\nजाँच: पेज सफ़ेद।"),
    q("टेबल की Header Row (प्रथम पंक्ति) के टेक्स्ट को Align Center (बीच में) कीजिए।", "1. टेबल की प्रथम पंक्ति सेलेक्ट करें।\n2. TABLE TOOLS → **LAYOUT** → Alignment → **Align Center** (बीच वाला बटन)।\n\nजाँच: शीर्षक सेल के बीचों-बीच।"),
    q("प्रथम पैराग्राफ में Left एवं Right इंडेंट 0.5\" दीजिए।", "1. प्रथम पैराग्राफ में क्लिक करें।\n2. HOME → Paragraph ग्रुप **↘** → Indentation: **Left 0.5\"**, **Right 0.5\"** → **OK**।\n\nजाँच: पैराग्राफ दोनों ओर से अंदर।"),
    q("डॉक्यूमेंट का Page Border हटाइए।", "1. DESIGN → **Page Borders** → Setting: **None** → **OK**।\n\nजाँच: पेज के चारों ओर की लाइन हट जाए।"),
    q("टेबल के द्वितीय (शुरुआत) एवं चतुर्थ (उद्देश्य) कॉलम को Bold कीजिए।", "1. टेबल का द्वितीय कॉलम सेलेक्ट करें, **Ctrl** दबाकर चतुर्थ कॉलम भी।\n2. HOME → **Bold** (Ctrl+B)।\n\nजाँच: केवल ये दो कॉलम बोल्ड।"),
    q("पेज का Size A5, Orientation Landscape तथा Bottom मार्जिन 0.96\" एवं Right मार्जिन 0.98\" कीजिए।", "1. PAGE LAYOUT → **Size ▾** → **A5**।\n2. **Orientation ▾** → **Landscape**।\n3. **Margins ▾** → **Custom Margins…** → Bottom: **0.96\"**, Right: **0.98\"** → **OK**।\n\nजाँच: पेज छोटा व आड़ा।"),
  ];
  return { title: "EFFICIENCY TEST 14", topic: "जल संरक्षण", matter, questions };
}

const tests = [test13(), test14()];
writeFileSync("tests/fixtures/hindi-word-tests-13-16-new.json", JSON.stringify({ tests }, null, 2));
console.log(tests.map((t) => `${t.title}: ${t.questions.length} questions`).join("\n"));

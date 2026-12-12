// Builds the Samradhi Classes "MS Excel 2013 Formatting Booklet" (A4 HTML, printed to PDF by print-pdf.mjs).
// The practice tasks (all 250) and their answers come from lib/excel-formatting-tasks.ts, so the booklet and the Excel
// Formatting section on sctyping.com always match. Run from the repo root:
//   node docs/excel-formatting/build-booklet.mjs && node docs/excel-formatting/print-pdf.mjs
import { writeFileSync } from "node:fs";
import { EXCEL_FORMATTING_TABS, EXCEL_FORMATTING_TASKS, HEADINGS, SAMPLE_STUDENTS } from "../../lib/excel-formatting-tasks.ts";
import { detailedAnswer, plain } from "../../lib/excel-formatting-answers.ts";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const k = (s) => `<span class="kbd">${s}</span>`;
const path = (...steps) => `<span class="path">${steps.map((s) => `<b>${s}</b>`).join(" › ")}</span>`;
const fav = `<span class="badge fav">★ Exam favourite</span>`;
const card = (title, where, body, note, badge = "") =>
  `<div class="card"><div class="head"><h3>${title}</h3>${badge}</div>${where ? `<div class="where">कहाँ: ${where}</div>` : ""}${body}${note ? `<div class="note"><b>ध्यान दें:</b> ${note}</div>` : ""}</div>`;
let pageNo = 0;
const page = (title, inner, cls = "") => {
  pageNo++;
  return `<div class="page ${cls}">
  <div class="top"><span>SAMRADHI CLASSES · MS Excel 2013 Formatting Booklet</span><span>sctyping.com · 70143 71324</span></div>
  ${title ? `<h2 class="band">${title}</h2>` : ""}
  ${inner}
  <div class="num">${pageNo}</div>
</div>`;
};

// ---------- the sample sheet (as on the website) ----------
const day = (n) => { const d = new Date(Date.UTC(1899, 11, 30) + n * 86_400_000); return `${String(d.getUTCDate()).padStart(2, "0")}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${d.getUTCFullYear()}`; };
const sampleTable = () => {
  const rows = SAMPLE_STUDENTS.map(([no, name, course, city, date, fee, paid, result], at) =>
    `<tr><td class="rc">${4 + at}</td><td class="n">${no}</td><td>${name}</td><td>${course}</td><td>${city}</td><td class="n">${day(date)}</td><td class="n">${fee}</td><td class="n">${paid}</td><td class="n">=F${4 + at}-G${4 + at}</td><td class="n">=G${4 + at}/F${4 + at}</td><td>${result}</td></tr>`).join("");
  return `<table class="doc"><tr><td class="rc"></td>${"ABCDEFGHIJ".split("").map((c) => `<td class="rc">${c}</td>`).join("")}</tr>
  <tr><td class="rc">1</td><td colspan="10"><b>SAMRADHI CLASSES — STUDENT FEE RECORD 2026</b></td></tr>
  <tr><td class="rc">3</td>${HEADINGS.map((h) => `<th>${h}</th>`).join("")}</tr>${rows}
  <tr><td class="rc">16</td><td>Total</td><td></td><td></td><td></td><td></td><td class="n">=SUM(F4:F15)</td><td class="n">=SUM(G4:G15)</td><td class="n">=SUM(H4:H15)</td><td></td><td></td></tr>
  <tr><td class="rc">18</td><td colspan="10"><i>Note: Fee once paid is not refundable.</i> (A18, पीली fill) &nbsp;·&nbsp; A19: sctyping.com &nbsp;·&nbsp; L3:M6: Course / Students (LDC 4, Steno 4, Typing 4)</td></tr></table>`;
};


// Two balanced columns: Chrome's print mode does not balance CSS columns, so the cards of each .grid2 block are
// shared out here, each to the column that is shorter so far (height guessed from its text and table rows).
function balanceColumns(html) {
  const open = '<div class="grid2">';
  let out = "", at = 0;
  for (;;) {
    const start = html.indexOf(open, at);
    if (start < 0) return out + html.slice(at);
    out += html.slice(at, start);
    let i = start + open.length, depth = 1, childStart = -1;
    const children = [];
    const tag = /<(\/?)div\b[^>]*>/g;
    tag.lastIndex = i;
    for (let m; (m = tag.exec(html));) {
      if (m[1]) { depth--; if (depth === 1 && childStart >= 0) { children.push(html.slice(childStart, tag.lastIndex)); childStart = -1; } if (depth === 0) { i = tag.lastIndex; break; } }
      else { if (depth === 1) childStart = m.index; depth++; }
    }
    const weight = (child) => child.replace(/<[^>]+>/g, "").length + (child.match(/<tr/g)?.length ?? 0) * 40 + 120;
    const cols = [[], []], height = [0, 0];
    for (const child of children) { const c = height[0] <= height[1] ? 0 : 1; cols[c].push(child); height[c] += weight(child); }
    out += `<div class="two">${cols.map((list) => `<div>${list.join("")}</div>`).join("")}</div>`;
    at = i;
  }
}

// ---------- pages ----------
const pages = [];

pages.push(`<div class="page cover"><div class="frame">
  <img src="../../public/samradhi-classes-logo.png" alt="">
  <div class="brand">SAMRADHI CLASSES</div>
  <div class="sub">Typing · Stenography · Efficiency (Word &amp; Excel) · SCTyping App</div>
  <div class="title">MS Excel 2013<br>Formatting Booklet</div>
  <div class="title2">हर tab का हर ज़रूरी option — आसान हिंदी में, exam वाले examples के साथ<br>RSSB LDC / Junior Assistant · Efficiency Test · Computer Exams</div>
  <div class="stats">
    <div class="stat"><b>7</b>ribbon tabs —<br>Excel 2013 जैसे</div>
    <div class="stat"><b>1</b>sample sheet —<br>हर task इसी पर</div>
    <div class="stat"><b>${EXCEL_FORMATTING_TASKS.length}</b>practice tasks<br>+ answers</div>
    <div class="stat"><b>15</b>MCQ + answer key</div>
  </div>
  <div style="margin-top:16px;font-size:10px;color:#334155"><span class="badge ok">✔ Excel 2013</span> Excel 2013 के नाम और रास्ते &nbsp; ${fav} हमारे Excel papers में सबसे ज़्यादा पूछे गए</div>
  <div class="addr"><b>Samradhi Classes</b>, 26, Bairwa Colony, near Shri Ram Marriage Garden, near Sanganer Airport, Sanganer, Jaipur – 302029<br>Call / WhatsApp: <b>70143 71324</b> · Online practice: <b>sctyping.com → Efficiency → Excel Formatting</b> · Offline: <b>SCTyping app</b></div>
</div></div>`);
pageNo = 1;

pages.push(page("विषय-सूची", `
  <ol class="toc">
    <li>बुनियादी बातें — Excel की screen, selection, Sample Sheet</li>
    <li>HOME — Font और Borders</li>
    <li>HOME — Alignment (Merge, Wrap, Orientation, Indent)</li>
    <li>HOME — Number (Accounting, Currency, Percentage, Date, Decimal)</li>
    <li>HOME — Conditional Formatting</li>
    <li>HOME — Cells और Editing (Insert, Delete, Format, Find &amp; Replace, Clear)</li>
    <li>INSERT — Charts, Sparklines, Hyperlink, Header &amp; Footer</li>
    <li>PAGE LAYOUT — Margins, Orientation, Size, Print Area, Print Titles, Scale, Sheet Options</li>
    <li>FORMULAS (Define Name) और DATA — Sort, Filter, Data Validation, Remove Duplicates</li>
    <li>REVIEW और VIEW — Comments, Protect, Freeze Panes, Gridlines, Zoom</li>
    <li>Shortcuts — एक page पर सब</li>
    <li>Exam में होने वाली आम गलतियाँ · MCQ Quiz (15)</li>
    <li>Practice Tasks (${EXCEL_FORMATTING_TASKS.length}) — हर tab के, Exam Combo और Fix the Mistake</li>
    <li>Answer Key — Tasks + MCQ</li>
  </ol>
  <div class="tip" style="margin-top:14px"><b>क्या सीखेंगे:</b> Efficiency test के Excel paper में formula के साथ-साथ <b>formatting</b> के सवाल हर बार आते हैं — Bold/Italic, Fill Color, Borders, Percentage, Decimal, Conditional Formatting, Chart, Freeze Panes, Sheet का नाम, Page Setup, Gridlines/Headings। इस booklet में हर ऐसे option का <b>रास्ता</b> (Tab › Group › Command), shortcut और exam वाली सावधानी है। Formulas के लिए अलग <b>Excel Formula booklet</b> है।</div>
  <div class="tip"><b>इस booklet को कैसे पढ़ें:</b> हर card में — command का नाम, <b>कहाँ है</b>, shortcut ${k("Ctrl+1")}, क्या करता है, और <b>ध्यान दें</b> वाली बात। ${fav} वाले cards पहले पढ़ें। Page 3 की Sample Sheet पर हर command करके देखें — sctyping.com पर यही sheet हर task के साथ खुलती है और ✓ Check तुरंत बताता है कि सही हुआ या नहीं।</div>
  <div class="tip"><b>Exam का सबसे बड़ा नियम:</b> पहले <b>सही range select</b> करें (जैसे F4:F16), फिर command दें। सवाल में <b>जितने cells कहे हैं, उतने ही</b> बदलें — पूरा column या पूरी sheet बिना कहे format करने पर भी marks कट सकते हैं।</div>
  <div class="tip"><b>Excel version:</b> RSSB LDC exam में MS Office <b>2013</b> होता है। Excel 2013 के ribbon tabs: <b>FILE, HOME, INSERT, PAGE LAYOUT, FORMULAS, DATA, REVIEW, VIEW</b>। Excel 2016/365 के कुछ नाम और buttons अलग हैं — इस booklet में सब 2013 वाले हैं।</div>`));

pages.push(page("0. बुनियादी बातें", `
  <div class="grid2">
    ${card("Excel 2013 की screen", "", `<p>Title bar → <b>Quick Access Toolbar</b> (Save, Undo, Redo) → <b>Ribbon</b> → <b>Name Box</b> (बाईं ओर, cell का पता जैसे A1) → <b>Formula Bar</b> (fx) → <b>Grid</b> (columns A, B, C… और rows 1, 2, 3…) → नीचे <b>Sheet tabs</b> (Sheet1) और <b>Status bar</b> (Sum, Average, Count, Zoom)।</p><p>हर group के कोने का छोटा तीर ↘ = <b>dialog box launcher</b>। Font, Alignment और Number group का तीर एक ही dialog खोलता है — <b>Format Cells</b> ${k("Ctrl+1")}।</p>`, "Format Cells में 6 tabs हैं: Number, Alignment, Font, Border, Fill, Protection। जो ribbon पर नहीं दिखता (Double Accounting underline, Strikethrough, Shrink to fit, Text angle 30°) वह यहीं मिलता है।")}
    ${card("Select करने के तरीके", "", `<table><tr><td>एक range</td><td>पहले cell पर click → Shift+click आख़िरी cell, या drag</td></tr><tr><td>दूर-दूर के cells</td><td>Ctrl दबाकर click (B7, B11)</td></tr><tr><td>पूरा column / row</td><td>column letter / row number पर click · ${k("Ctrl+Space")} / ${k("Shift+Space")}</td></tr><tr><td>पूरी sheet</td><td>${k("Ctrl+A")} या A के बाईं ओर का कोना</td></tr><tr><td>data के आख़िर तक</td><td>${k("Ctrl+Shift+↓")} / ${k("Ctrl+Shift+→")}</td></tr><tr><td>Name Box से</td><td>Name Box में F4:F16 लिखकर Enter — सबसे पक्का तरीका</td></tr></table>`, "Exam में range सवाल में लिखी होती है (जैसे \"F4:F16\")। Name Box से select करने पर गलती नहीं होती।", fav)}
  </div>
  <h3 style="margin:6px 0 4px">Sample Sheet — सारे tasks इसी पर (sctyping.com पर हर task इसकी fresh copy पर खुलता है)</h3>
  ${sampleTable()}
  <div style="height:7px"></div>
  <div class="grid2">
    <div class="tip"><b>Columns:</b> A S.No · B Student Name · C Course · D City · E Admission Date · F Total Fee · G Fee Paid · H Balance (=F−G) · I Paid % (=G/F) · J Result। Row 15 में Amit Gupta की row दोबारा है — Remove Duplicates के लिए।</div>
    <div class="tip"><b>Excel के default:</b> Font Calibri 11 · column width 8.43 · row height 15 · Number format <b>General</b> · text बाईं ओर, number दाईं ओर · gridlines दिखती हैं पर print नहीं होतीं।</div>
  </div>`));

pages.push(page("1. HOME — Font और Borders", `
  <div class="grid2">
    ${card("Bold · Italic · Underline", path("HOME", "Font"), `<p>${k("Ctrl+B")} Bold · ${k("Ctrl+I")} Italic · ${k("Ctrl+U")} Underline। दोबारा दबाने पर हट जाता है। Underline के ▾ में <b>Double Underline</b>।</p>`, "Bold + Italic दोनों कहे हों तो दोनों लगाएँ — heading पहले से Bold हो तो Ctrl+B दबाने से Bold <b>हट</b> जाएगा!", fav)}
    ${card("Font, Font Size, Grow / Shrink", path("HOME", "Font"), `<p>Font box (Calibri ▾), Size box (11 ▾) — सीधे 16 type करके Enter भी कर सकते हैं। <b>Increase Font Size</b> A↑ ${k("Alt+H F G")} और <b>Decrease</b> A↓ ${k("Alt+H F K")} एक-एक step बदलते हैं (11 → 12 → 14 → 16)।</p>`, "\"Font size 16\" में 16 ही होना चाहिए — A↑ से 2-3 बार दबाकर अंदाज़े से नहीं।")}
    ${card("Font Color · Fill Color", path("HOME", "Font", "Font Color ▾ / Fill Color ▾"), `<p>▾ खोलकर <b>Theme Colors</b> (ऊपर 10 × 6) या <b>Standard Colors</b> (नीचे 10: Dark Red, Red, Orange, Yellow, Light Green, Green, Light Blue, Blue, Dark Blue, Purple)। <b>No Fill</b> fill हटाता है, <b>More Colors…</b> से कोई भी रंग।</p><p>Button का बड़ा हिस्सा = आख़िरी इस्तेमाल किया रंग।</p>`, "Color पर mouse रखने से नाम दिखता है — \"Light Green\", \"Dark Blue\" exam में इन्हीं नामों से पूछे जाते हैं। Font Color = अक्षर का रंग, Fill = cell का background।", fav)}
    ${card("Format Cells › Font (और options)", path("Ctrl+1", "Font"), `<table><tr><td>Underline</td><td>None, Single, Double, <b>Single Accounting</b>, <b>Double Accounting</b></td></tr><tr><td>Effects</td><td><b>Strikethrough</b> ${k("Ctrl+5")}, Superscript, Subscript</td></tr><tr><td>Font style</td><td>Regular, Italic, Bold, Bold Italic</td></tr></table>`, "Accounting underline पूरे cell की चौड़ाई में लगती है, Single/Double सिर्फ़ text के नीचे। \"Double Accounting\" ribbon पर नहीं — सिर्फ़ Format Cells में।")}
    ${card("Borders", path("HOME", "Font", "Borders ▾"), `<table><tr><td>Bottom / Top / Left / Right Border</td><td>एक तरफ़</td></tr><tr><td>No Border</td><td>सब हटाएँ</td></tr><tr><td><b>All Borders</b></td><td>हर cell के चारों ओर (grid)</td></tr><tr><td>Outside Borders</td><td>सिर्फ़ पूरी range के बाहर ${k("Ctrl+Shift+&amp;")}</td></tr><tr><td><b>Thick Box Border</b></td><td>बाहर मोटी line</td></tr><tr><td><b>Bottom Double Border</b></td><td>नीचे दोहरी line (Total से ऊपर)</td></tr><tr><td>Thick Bottom · Top and Bottom · Top and Thick Bottom · Top and Double Bottom</td><td>मिले-जुले</td></tr></table><p>नीचे <b>Draw Borders</b>: Line Color, Line Style, More Borders… (= Format Cells › Border)।</p>`, "पहले All Borders, फिर Thick Box — उल्टा करने पर अंदर की lines बाहर की मोटी line को पतला कर देती हैं।", fav)}
    ${card("Format Cells › Border और Fill", path("Ctrl+1", "Border / Fill"), `<p><b>Border tab:</b> पहले Style (पतली, मोटी, dotted, double…) और Color चुनें, फिर Presets (None, Outline, Inside) या आठ buttons (ऊपर, बीच, नीचे, बाएँ, दाएँ, दोनों diagonal) पर click।</p><p><b>Fill tab:</b> Background Color, Pattern Color, Pattern Style, Fill Effects (gradient)।</p>`, "Border tab में Style बाद में बदलने से पहले से बनी line नहीं बदलती — पहले style, फिर line।")}
  </div>
  <div class="tip"><b>Exam वाले सवाल ऐसे आते हैं:</b> \"Heading row को Bold, Italic और Fill Color Light Green करें\" · \"A1 का font size 16 और color Dark Blue\" · \"पूरी table पर All Borders\" · \"Total row के ऊपर Bottom Double Border\"। Practice Tasks 1–6।</div>`));

pages.push(page("2. HOME — Alignment", `
  <div class="grid2">
    ${card("Horizontal और Vertical alignment", path("HOME", "Alignment"), `<p>ऊपर की line: <b>Top Align · Middle Align · Bottom Align</b> (cell की ऊँचाई में)। नीचे की line: <b>Align Left · Center · Align Right</b> (चौड़ाई में)।</p><p>Format Cells › Alignment में और: Horizontal — General, Left (Indent), Center, Right, Fill, Justify, <b>Center Across Selection</b>, Distributed; Vertical — Top, Center, Bottom, Justify, Distributed।</p>`, "Default (General) में text बाएँ, number दाएँ। \"Center\" कहा हो तो Center button — Merge & Center नहीं।", fav)}
    ${card("Wrap Text", path("HOME", "Alignment", "Wrap Text"), `<p>लंबा text cell के अंदर कई lines में — row की height अपने आप बढ़ती है। Cell में खुद line तोड़ने के लिए ${k("Alt+Enter")}।</p>`, "Wrap Text और <b>Shrink to fit</b> (Format Cells › Alignment) अलग हैं: Shrink font छोटा करता है, Wrap lines बढ़ाता है।")}
    ${card("Merge & Center", path("HOME", "Alignment", "Merge & Center ▾"), `<table><tr><td><b>Merge &amp; Center</b></td><td>cells मिलाकर एक, text बीच में (title के लिए)</td></tr><tr><td>Merge Across</td><td>हर row अलग-अलग merge</td></tr><tr><td>Merge Cells</td><td>मिलाएँ, alignment वही रहे</td></tr><tr><td>Unmerge Cells</td><td>वापस अलग करें</td></tr></table>`, "Merge में सिर्फ़ <b>बाएँ-ऊपर</b> वाले cell का data बचता है। Title A1:J1 पर merge करें — A1:K1 या A1:I1 नहीं।", fav)}
    ${card("Orientation (text का कोण)", path("HOME", "Alignment", "Orientation ab↗"), `<table><tr><td>Angle Counterclockwise</td><td>+45°</td></tr><tr><td>Angle Clockwise</td><td>−45°</td></tr><tr><td>Vertical Text</td><td>अक्षर ऊपर-नीचे</td></tr><tr><td>Rotate Text Up</td><td>+90°</td></tr><tr><td>Rotate Text Down</td><td>−90°</td></tr><tr><td>Format Cell Alignment</td><td>कोई भी कोण (−90 से 90), जैसे 30°</td></tr></table>`, "\"Text 45 degree\" = Angle Counterclockwise। कोई और कोण (30°, 60°) हो तो Format Cells › Alignment › Degrees।")}
    ${card("Indent", path("HOME", "Alignment", "Increase / Decrease Indent"), `<p>Text को cell की बाईं दीवार से थोड़ा अंदर — हर click पर 1 level। Format Cells › Alignment › Horizontal: Left (Indent), Indent: 1।</p>`, "Indent के लिए Space bar न दबाएँ — वह text बदल देता है।")}
    ${card("Format Painter", path("HOME", "Clipboard", "Format Painter 🖌"), `<p>जिस cell की formatting चाहिए उसे select → <b>Format Painter</b> → जिन cells पर लगानी है उन पर drag। <b>Double-click</b> करने पर कई जगह लगा सकते हैं, Esc से बंद।</p>`, "Format Painter सिर्फ़ formatting copy करता है (font, fill, border, number format, alignment) — value नहीं। Number वाले cell पर text की formatting लगाने से number format भी बदल जाता है।")}
  </div>
  <div class="grid2">
    <div class="tip"><b>Format Cells › Alignment › Text control:</b> Wrap text · Shrink to fit · Merge cells। <b>Text direction:</b> Context, Left-to-Right, Right-to-Left।</div>
    <div class="tip"><b>Exam में:</b> \"Title को A1:J1 में Merge &amp; Center\" · \"Headings पर Wrap Text, Middle Align, Center\" · \"Heading का text 45°\" · \"Name column पर Indent 1\"। Practice Tasks 7–12।</div>
  </div>`));

const fmt = (label, example, use) => `<tr><td><b>${label}</b></td><td class="c">${example}</td><td>${use}</td></tr>`;
pages.push(page("3. HOME — Number", `
  <div class="card"><div class="head"><h3>Number Format box (General ▾) — 11 formats</h3>${fav}</div><div class="where">कहाँ: ${path("HOME", "Number", "Number Format ▾")} · पूरा dialog: ${k("Ctrl+1")} › Number</div>
  <table><tr><th>Format</th><th>12000 / 0.75 / 46027 ऐसा दिखेगा</th><th>कब</th></tr>
  ${fmt("General", "12000", "default — जैसा type किया")}
  ${fmt("Number", "12000.00", "decimal places + 1000 Separator (,) ✔ का option")}
  ${fmt("Currency", "₹12,000.00", "symbol अंक से सटा हुआ")}
  ${fmt("Accounting", "₹ &nbsp;&nbsp;&nbsp; 12,000.00", "symbol cell के बाएँ किनारे, 0 की जगह –")}
  ${fmt("Short Date", "05-01-2026", "dd-mm-yyyy (India)")}
  ${fmt("Long Date", "05 January 2026", "महीने का पूरा नाम")}
  ${fmt("Time", "10:30:00 AM", "समय")}
  ${fmt("Percentage", "75.00%", "0.75 को 100 से गुणा करके %")}
  ${fmt("Fraction", "3/4", "भिन्न")}
  ${fmt("Scientific", "1.20E+04", "बहुत बड़े/छोटे अंक")}
  ${fmt("Text", "12000 (बाएँ)", "number को text की तरह — जैसे S.No, Mobile no.")}
  </table></div>
  <div class="grid2">
    ${card("Accounting ₹ बनाम Currency ₹", path("Ctrl+1", "Number"), `<table class="doc" style="width:auto"><tr><th>Accounting</th><th>Currency</th></tr><tr><td style="width:110px">₹ <span style="float:right">12,000.00</span></td><td class="n">₹12,000.00</td></tr><tr><td>₹ <span style="float:right">–</span></td><td class="n">₹0.00</td></tr><tr><td>₹ <span style="float:right">(500.00)</span></td><td class="n">-₹500.00</td></tr></table><p>Symbol: <b>₹ Rupee (Rs.) English (India)</b>, $ English (United States), £, €, ¥ । Ribbon का <b>Accounting Number Format</b> (₹ ▾) button सीधे Accounting लगाता है।</p>`, "सवाल में \"Currency\" लिखा हो तो Currency चुनें, \"Accounting\" लिखा हो तो Accounting — दोनों अलग हैं और checker भी दोनों को अलग पढ़ता है।", fav)}
    ${card("Percent · Comma · Decimal", path("HOME", "Number"), `<table><tr><td><b>Percent Style</b> %</td><td>0.75 → 75% (0 decimal) ${k("Ctrl+Shift+%")}</td></tr><tr><td><b>Comma Style</b> ,</td><td>12000 → 12,000.00</td></tr><tr><td><b>Increase Decimal</b> .0→.00</td><td>एक decimal और</td></tr><tr><td><b>Decrease Decimal</b> .00→.0</td><td>एक decimal कम (round होकर दिखेगा)</td></tr></table>`, "\"Percentage 2 decimal\" = % लगाकर Increase Decimal दो बार, या Ctrl+1 › Percentage › Decimal places 2। Paid % (=G/F) में 0.5666… आता है — Percentage से 56.67% दिखेगा। Value नहीं बदलती, सिर्फ़ दिखावट।", fav)}
  </div>
  <div class="grid2">
    <div class="tip"><b>Date:</b> Excel में date एक number है (1-1-1900 से दिन गिनकर) — इसीलिए date पर General लगाने से 46027 जैसा अंक दिखता है। Custom format: ${k("Ctrl+1")} › Custom › dd-mmm-yyyy।</div>
    <div class="tip"><b>Exam में:</b> \"Total Fee को Accounting ₹ 0 decimal\" · \"Paid % को Percentage 2 decimal\" · \"Date को Long Date\" · \"Balance पर Comma Style\"। Practice Tasks 13–19।</div>
  </div>`));

const cf = (bg, fg, text) => `<span style="display:inline-block;padding:0 5px;border-radius:3px;background:${bg};color:${fg};font-weight:700">${text}</span>`;
const bar = (w, c) => `<span style="display:inline-block;width:70px;background:#f1f5f9;border-radius:2px;vertical-align:middle"><span style="display:block;width:${w}%;height:9px;background:${c};border-radius:2px"></span></span>`;
pages.push(page("4. HOME — Conditional Formatting", `
  <div class="tip"><b>मतलब:</b> शर्त (condition) पूरी करने वाले cells अपने आप रंग जाते हैं — value बदलने पर रंग भी बदलता है। रास्ता: <b>HOME › Styles › Conditional Formatting ▾</b>। पहले range select करें (सिर्फ़ data — heading नहीं)।</div>
  <div class="grid2">
    ${card("Highlight Cells Rules", path("Conditional Formatting", "Highlight Cells Rules"), `<table><tr><td>Greater Than…</td><td>Balance &gt; 5000</td></tr><tr><td>Less Than…</td><td>Fee Paid &lt; 5000</td></tr><tr><td>Between…</td><td>50% से 80% के बीच</td></tr><tr><td>Equal To…</td><td>= Steno</td></tr><tr><td>Text that Contains…</td><td>\"Fail\"</td></tr><tr><td>A Date Occurring…</td><td>Yesterday, Last Week…</td></tr><tr><td>Duplicate Values…</td><td>दोहराए गए (या Unique)</td></tr></table><p>Format box: ${cf("#FFC7CE", "#9C0006", "Light Red Fill with Dark Red Text")} ${cf("#FFEB9C", "#9C5700", "Yellow Fill with Dark Yellow Text")} ${cf("#C6EFCE", "#006100", "Green Fill with Dark Green Text")} ${cf("#FFC7CE", "#000", "Light Red Fill")} ${cf("#fff", "#FF0000", "Red Text")} · Red Border · Custom Format…</p>`, "Default format <b>Light Red Fill with Dark Red Text</b> होता है — सवाल में दूसरा लिखा हो तो ▾ से बदलना न भूलें।", fav)}
    ${card("Top/Bottom Rules", path("Conditional Formatting", "Top/Bottom Rules"), `<table><tr><td>Top 10 Items…</td><td>सबसे बड़े N (10 की जगह 3 लिखें)</td></tr><tr><td>Top 10%…</td><td>ऊपर के N%</td></tr><tr><td>Bottom 10 Items… / Bottom 10%…</td><td>सबसे छोटे</td></tr><tr><td>Above Average… / Below Average…</td><td>औसत से ऊपर / नीचे</td></tr></table>`, "\"Top 3\" के लिए Top 10 Items खोलकर box में 3 लिखें — नाम Top 10 है, पर संख्या बदलती है।", fav)}
    ${card("Data Bars · Color Scales · Icon Sets", path("Conditional Formatting"), `<p><b>Data Bars</b> — cell में value जितनी लंबी पट्टी: ${bar(90, "#638EC6")} ${bar(45, "#638EC6")} ${bar(20, "#638EC6")} (Gradient Fill / Solid Fill: Blue, Green, Red, Orange, Light Blue, Purple)।</p><p><b>Color Scales</b> — 2 या 3 रंगों में ढलान: ${cf("#63BE7B", "#000", "बड़ा")} ${cf("#FFEB84", "#000", "बीच")} ${cf("#F8696B", "#000", "छोटा")} = Green – Yellow – Red।</p><p><b>Icon Sets</b> — 3 Arrows ↑→↓, 3 Traffic Lights, 3 Flags, 5 Ratings…</p>`, "Green – Yellow – Red में <b>सबसे बड़ी</b> value हरी होती है। Red – Yellow – Green उल्टा है।")}
    ${card("Clear Rules · Manage Rules · New Rule", path("Conditional Formatting"), `<p><b>Clear Rules</b> › Clear Rules from Selected Cells / from Entire Sheet। <b>Manage Rules…</b> — सारे rules की list (Edit, Delete, क्रम)। <b>New Rule…</b> — formula वाली शर्त (\"Use a formula to determine which cells to format\")।</p>`, "Conditional formatting का रंग <b>Fill Color</b> से अलग है — HOME › Fill Color › No Fill से वह नहीं हटता, Clear Rules से हटता है।")}
  </div>
  <div class="tip"><b>Exam में:</b> \"Balance 5000 से ज़्यादा → Light Red Fill with Dark Red Text\" · \"Duplicate City → Yellow Fill\" · \"Fee Paid के Top 3 → Green Fill\" · \"Paid % पर Data Bars\"। Practice Tasks 20–25।</div>`));

pages.push(page("5. HOME — Cells और Editing", `
  <div class="grid2">
    ${card("Insert · Delete", path("HOME", "Cells", "Insert ▾ / Delete ▾"), `<p><b>Insert:</b> Insert Cells…, <b>Insert Sheet Rows</b>, <b>Insert Sheet Columns</b>, Insert Sheet। <b>Delete:</b> Delete Cells…, Delete Sheet Rows, Delete Sheet Columns, Delete Sheet। Row number पर right-click › Insert भी।</p><p>${k("Ctrl+Shift+=")} insert · ${k("Ctrl+-")} delete · ${k("Shift+F11")} नई sheet।</p>`, "नई row <b>select की गई row के ऊपर</b> आती है, नया column <b>बाईं ओर</b>। \"Row 8 के ऊपर\" = row 8 select करके Insert।")}
    ${card("Format ▾ — Cell Size", path("HOME", "Cells", "Format ▾"), `<table><tr><td><b>Row Height…</b></td><td>points में (default 15)</td></tr><tr><td><b>AutoFit Row Height</b></td><td>सबसे ऊँचे text जितनी</td></tr><tr><td><b>Column Width…</b></td><td>अक्षरों में (default 8.43)</td></tr><tr><td><b>AutoFit Column Width</b></td><td>सबसे लंबे text जितनी · column border पर double-click</td></tr><tr><td>Default Width…</td><td>पूरी sheet की default</td></tr></table>`, "\"Width 25\" = Column Width box में 25 — mouse से खींचकर अंदाज़ा नहीं।", fav)}
    ${card("Format ▾ — Visibility और Organize Sheets", path("HOME", "Cells", "Format ▾"), `<p><b>Hide &amp; Unhide:</b> Hide Rows ${k("Ctrl+9")}, Hide Columns ${k("Ctrl+0")}, Hide Sheet, Unhide Rows ${k("Ctrl+Shift+9")}, Unhide Columns, Unhide Sheet।</p><p><b>Organize Sheets:</b> <b>Rename Sheet</b> (या tab पर double-click), Move or Copy Sheet…, <b>Tab Color</b>।</p><p><b>Protection:</b> Protect Sheet…, Lock Cell, Format Cells…</p>`, "Hidden column मिटता नहीं — सिर्फ़ छुपता है (G के बाद सीधे I दिखे तो H hidden है)। Unhide के लिए दोनों तरफ़ के columns (G:I) select करें।", fav)}
    ${card("Find & Select · Replace", path("HOME", "Editing", "Find &amp; Select ▾"), `<p><b>Find…</b> ${k("Ctrl+F")} · <b>Replace…</b> ${k("Ctrl+H")} · Go To… ${k("Ctrl+G")} / ${k("F5")} · Go To Special… (Blanks, Formulas, Constants)।</p><p>Replace: Find what → Replace with → <b>Replace All</b> (सब एक साथ) या Replace (एक-एक)। Options: Match case, Match entire cell contents।</p>`, "Replace All के बाद Excel बताता है \"Excel has completed its search and has made 3 replacements\" — गिनती मिला लें।")}
    ${card("Clear ▾", path("HOME", "Editing", "Clear ▾"), `<table><tr><td>Clear All</td><td>value + formatting + comment सब</td></tr><tr><td><b>Clear Formats</b></td><td>सिर्फ़ formatting, value बचे</td></tr><tr><td>Clear Contents</td><td>सिर्फ़ value (${k("Delete")} key), formatting बचे</td></tr><tr><td>Clear Comments · Clear Hyperlinks</td><td>सिर्फ़ वो</td></tr></table>`, "Delete key सिर्फ़ value मिटाती है — fill और border वैसे ही रहते हैं। Formatting हटानी हो तो Clear Formats।", fav)}
    ${card("Styles: Format as Table · Cell Styles", path("HOME", "Styles"), `<p><b>Format as Table</b> ${k("Ctrl+T")} — तैयार डिज़ाइन (Light, Medium, Dark), header में filter ▾ और banded rows। <b>Cell Styles</b> — Good, Bad, Neutral, Heading 1–4, Title, Total, Currency, Percent…</p><p>AutoSum Σ ${k("Alt+=")} · Fill ▾ (Down ${k("Ctrl+D")}, Right ${k("Ctrl+R")}, Series…) · Sort &amp; Filter ▾ भी Editing group में।</p>`, "")}
  </div>
  <div class="tip"><b>Exam में:</b> \"Column B की width 25\" · \"Column D पर AutoFit\" · \"Row 8 के ऊपर नई row\" · \"Column H hide\" · \"Sheet का नाम Fee Record, Tab Color Red\" · \"Jaipur को JAIPUR से Replace All\"। Practice Tasks 26–32।</div>`));

pages.push(page("6. INSERT — Charts, Hyperlink, Header &amp; Footer", `
  <div class="grid2">
    ${card("Charts — कौन सा कब", path("INSERT", "Charts"), `<table><tr><td><b>Column</b> (Clustered Column)</td><td>चीज़ों की तुलना — course-wise students</td></tr><tr><td><b>Bar</b></td><td>वही, पर पट्टियाँ आड़ी (लंबे नाम)</td></tr><tr><td><b>Line</b></td><td>समय के साथ बदलाव — महीने-वार fee</td></tr><tr><td><b>Pie</b></td><td>पूरे का हिस्सा (%) — सिर्फ़ <b>एक</b> series</td></tr><tr><td>Area · Scatter (XY) · Other</td><td>कम पूछे जाते हैं</td></tr></table><p>Data (heading सहित, जैसे L3:M6) select → INSERT › Column ▾ › <b>Clustered Column</b>। ${k("Alt+F1")} उसी sheet पर chart, ${k("F11")} नई chart sheet। <b>Recommended Charts</b> Excel 2013 में नया।</p>`, "Chart के लिए heading row भी select करें — उसी से legend और title बनते हैं। Pie में एक से ज़्यादा number column न लें।", fav)}
    ${card("CHART TOOLS (chart पर click करने पर)", path("CHART TOOLS", "DESIGN / FORMAT"), `<p><b>DESIGN:</b> Add Chart Element (<b>Chart Title</b>, Axis Titles, Data Labels, Legend, Gridlines), Quick Layout, Change Colors, Chart Styles, Switch Row/Column, Select Data, <b>Change Chart Type</b>, Move Chart।</p><p>Chart के पास तीन buttons: <b>+</b> Chart Elements, 🖌 Chart Styles, ▼ Chart Filters।</p>`, "\"Chart Title लिखें\" = chart पर \"Chart Title\" वाले box में click करके नया नाम type करें।")}
    ${card("Sparklines", path("INSERT", "Sparklines"), `<p>एक cell के अंदर छोटा chart: <b>Line</b>, <b>Column</b>, <b>Win/Loss</b>। Data Range (जैसे F4:H4) और Location Range (जैसे K4) देनी होती है।</p>`, "")}
    ${card("Hyperlink", path("INSERT", "Links", "Hyperlink"), `<p>${k("Ctrl+K")} — Link to: Existing File or Web Page (Address: https://sctyping.com), Place in This Document (कोई sheet/cell), Create New Document, E-mail Address। <b>Text to display</b> = cell में दिखने वाला text।</p>`, "Link हटाने के लिए right-click › Remove Hyperlink।")}
    ${card("Header & Footer", path("INSERT", "Text", "Header &amp; Footer"), `<p>Sheet <b>Page Layout view</b> में खुलती है — ऊपर तीन boxes (left, center, right)। <b>HEADER &amp; FOOTER TOOLS › DESIGN:</b></p><table><tr><td>Page Number</td><td class="c">&amp;[Page]</td></tr><tr><td>Number of Pages</td><td class="c">&amp;[Pages]</td></tr><tr><td>Current Date · Current Time</td><td class="c">&amp;[Date] · &amp;[Time]</td></tr><tr><td>File Path · File Name</td><td class="c">&amp;[Path]&amp;[File]</td></tr><tr><td>Sheet Name</td><td class="c">&amp;[Tab]</td></tr><tr><td>Picture · Format Picture</td><td></td></tr></table><p>Go to Header / Go to Footer · Options: Different First Page, Different Odd &amp; Even Pages, Scale with Document, Align with Page Margins।</p>`, "Page Number button code डालता है (&amp;[Page]) — \"1\" type न करें। बाहर निकलने के लिए किसी cell पर click करें, फिर VIEW › Normal।", fav)}
    ${card("Text · Symbols", path("INSERT", "Text / Symbols"), `<p>Text Box, WordArt, Signature Line, Object · <b>Equation</b>, <b>Symbol</b> (₹, ©, ✓…)।</p>`, "")}
  </div>
  <div class="tip"><b>Exam में:</b> \"Name और Fee Paid का Clustered Column chart, title …\" · \"Pie chart\" · \"Header के center में Samradhi Classes, Footer के right में Page Number\"। Practice Tasks 33–36।</div>`));

pages.push(page("7. PAGE LAYOUT — Print की तैयारी", `
  <div class="grid2">
    ${card("Margins", path("PAGE LAYOUT", "Page Setup", "Margins ▾"), `<table><tr><th>Preset</th><th>Top/Bottom</th><th>Left/Right</th><th>Header/Footer</th></tr><tr><td><b>Normal</b></td><td>1.9 cm</td><td>1.8 cm</td><td>0.8 cm</td></tr><tr><td><b>Wide</b></td><td>2.5 cm</td><td>2.5 cm</td><td>1.3 cm</td></tr><tr><td><b>Narrow</b></td><td>1.9 cm</td><td>0.6 cm</td><td>0.8 cm</td></tr></table><p><b>Custom Margins…</b> → Page Setup › Margins tab: Top, Bottom, Left, Right, Header, Footer + <b>Center on page: Horizontally / Vertically</b>।</p>`, "Header margin = page के ऊपरी किनारे से header की दूरी — Top margin से अलग।", fav)}
    ${card("Orientation · Size", path("PAGE LAYOUT", "Page Setup"), `<p><b>Orientation:</b> Portrait (खड़ा) / <b>Landscape</b> (आड़ा — चौड़ी table के लिए)।</p><p><b>Size:</b> Letter (default), Legal, Executive, <b>A4</b>, A5, B5…, More Paper Sizes।</p>`, "Paper size printer के हिसाब से Letter या A4 पहले से हो सकता है (sctyping.com के editor में Letter) — \"A4\" कहा हो तो Size में A4 देखकर चुनें।", fav)}
    ${card("Print Area · Breaks · Background", path("PAGE LAYOUT", "Page Setup"), `<p><b>Print Area</b> › Set Print Area (सिर्फ़ selected range print होगी) / Clear Print Area। <b>Breaks</b> › Insert Page Break (selected row के ऊपर), Remove Page Break, Reset All Page Breaks। <b>Background</b> — sheet के पीछे picture (print नहीं होती)।</p>`, "Print Area set करने से पहले ठीक वही range select करें, जैसे A3:J16।")}
    ${card("Print Titles", path("PAGE LAYOUT", "Page Setup", "Print Titles"), `<p>Page Setup › Sheet tab: <b>Rows to repeat at top</b> ($3:$3 — heading row हर page पर), <b>Columns to repeat at left</b> ($A:$A)। साथ में: Print — Gridlines, Black and white, Draft quality, Row and column headings; Comments; Cell errors as; Page order (Down, then over / Over, then down)।</p>`, "$3:$3 लिखने के लिए box में click करके row 3 के number पर click करें — Excel खुद $3:$3 लिख देता है।", fav)}
    ${card("Scale to Fit", path("PAGE LAYOUT", "Scale to Fit"), `<p><b>Width:</b> Automatic / 1 page / 2 pages… · <b>Height:</b> Automatic / 1 page… · <b>Scale:</b> 10%–400% (Width-Height Automatic होने पर ही)।</p><p>Page Setup › Page tab: Adjust to __% normal size / <b>Fit to __ page(s) wide by __ tall</b>; Paper size; Print quality; First page number।</p>`, "\"पूरी table एक page की चौड़ाई में\" = Width: 1 page (Height Automatic रहने दें)।")}
    ${card("Sheet Options", path("PAGE LAYOUT", "Sheet Options"), `<table><tr><th></th><th>View</th><th>Print</th></tr><tr><td><b>Gridlines</b></td><td>screen पर lines ✔ (default)</td><td>print में lines ☐</td></tr><tr><td><b>Headings</b></td><td>A B C / 1 2 3 दिखें ✔</td><td>print में ☐</td></tr></table>`, "सबसे ज़्यादा पूछा गया सवाल! \"Gridlines print करें\" = <b>Print</b> वाला ✔, \"Gridlines हटाएँ/छुपाएँ\" = <b>View</b> वाला ☐ (या VIEW tab › Gridlines)।", fav)}
  </div>
  <div class="tip"><b>Print preview:</b> FILE › Print ${k("Ctrl+P")} — दाईं ओर preview, बाईं ओर Settings (Print Active Sheets / Entire Workbook / Selection, Pages, Collated, Orientation, Size, Margins, Scaling) और नीचे Page Setup link। Practice Tasks 37–44।</div>`));

pages.push(page("8. FORMULAS (Define Name) और DATA", `
  <div class="grid2">
    ${card("Defined Names", path("FORMULAS", "Defined Names"), `<p><b>Define Name</b> — range का नाम (G4:G15 → FeePaid)। फिर =SUM(FeePaid)। <b>Name Box</b> में नाम type करके Enter से भी बनता है। <b>Name Manager</b> ${k("Ctrl+F3")} — सब नाम (New, Edit, Delete)। Create from Selection — heading से नाम।</p>`, "नाम में space नहीं (Fee Paid ✗, FeePaid ✔ / Fee_Paid ✔), और A1 जैसा पता नहीं हो सकता।")}
    ${card("Formula Auditing (थोड़ा सा)", path("FORMULAS", "Formula Auditing"), `<p><b>Show Formulas</b> ${k("Ctrl+`")} — result की जगह formula दिखते हैं। Trace Precedents / Dependents, Error Checking, Evaluate Formula। <b>Calculation Options</b>: Automatic / Manual (F9)।</p>`, "")}
    ${card("Sort", path("DATA", "Sort &amp; Filter"), `<p><b>A→Z</b> (छोटे से बड़ा) · <b>Z→A</b> (बड़े से छोटा) · <b>Sort…</b> dialog: My data has headers ✔ · Sort by (column) · Sort On (Values, Cell Color, Font Color, Cell Icon) · Order (A to Z / Smallest to Largest / Largest to Smallest / Custom List) · Add Level (दूसरा column)।</p>`, "पूरी table (A3:J15) select करके sort करें। सिर्फ़ एक column select करने पर Excel पूछता है \"Expand the selection?\" — हमेशा <b>Expand</b>, वरना नाम एक तरफ़ और fee दूसरी तरफ़ चली जाएगी।", fav)}
    ${card("Filter", path("DATA", "Sort &amp; Filter", "Filter"), `<p>${k("Ctrl+Shift+L")} — हर heading में ▾। ▾ में: Sort A to Z, Sort by Color, <b>Text Filters</b> (Equals, Contains, Begins With…) / <b>Number Filters</b> (Greater Than, Top 10, Above Average…), Search box, (Select All) और हर value का ✔।</p><p><b>Clear</b> — filter हटाएँ पर ▾ रहें · <b>Reapply</b> · <b>Advanced</b> — criteria range से।</p>`, "\"सिर्फ़ Jaipur दिखाएँ\" = (Select All) ✘ करें, फिर सिर्फ़ Jaipur ✔। बाकी rows <b>छुपती</b> हैं, मिटती नहीं (row numbers नीले हो जाते हैं)।", fav)}
    ${card("Data Validation", path("DATA", "Data Tools", "Data Validation"), `<p><b>Settings</b> — Allow: Any value, Whole number, Decimal, <b>List</b> (Source: LDC,Steno,Typing — comma से), Date, Time, Text length, Custom · Data: between, not between, equal to, greater than… · Ignore blank, In-cell dropdown।</p><p><b>Input Message</b> (cell select करने पर संदेश) · <b>Error Alert</b> — Style: Stop / Warning / Information, Title, Error message।</p><p>Circle Invalid Data · Clear Validation Circles।</p>`, "List के Source में items <b>comma</b> से अलग करें, quotes नहीं। Validation पहले से भरे गलत data को नहीं हटाता — सिर्फ़ नई entry रोकता है।")}
    ${card("Remove Duplicates · Text to Columns", path("DATA", "Data Tools"), `<p><b>Remove Duplicates</b> — columns चुनें (सब ✔ = पूरी row एक जैसी हो तभी हटेगी), My data has headers ✔ → \"1 duplicate values found and removed; 11 unique values remain\"।</p><p><b>Text to Columns</b> — एक column का text कई में: Delimited (comma, space, tab) / Fixed width। <b>Flash Fill</b> ${k("Ctrl+E")} (2013 में नया)। Outline: Group, Ungroup, Subtotal।</p>`, "Remove Duplicates में सिर्फ़ City ✔ रखने पर हर शहर की एक ही row बचेगी — बाकी students मिट जाएँगे!")}
  </div>
  <div class="tip"><b>Exam में:</b> \"Table को Name के हिसाब से A to Z\" · \"Fee Paid Largest to Smallest\" · \"Filter से सिर्फ़ Jaipur\" · \"Course पर List validation\" · \"Duplicate row हटाएँ\"। Practice Tasks 45–50।</div>`));

pages.push(page("9. REVIEW और VIEW", `
  <div class="grid2">
    ${card("Comments", path("REVIEW", "Comments"), `<p><b>New Comment</b> ${k("Shift+F2")} — cell के कोने में लाल तिकोन। Edit Comment, Delete, Previous, Next, Show/Hide Comment, <b>Show All Comments</b>, Show Ink। Right-click › Insert Comment भी।</p>`, "Comment print में नहीं आता जब तक Page Setup › Sheet › Comments: At end of sheet / As displayed on sheet न चुनें।")}
    ${card("Proofing", path("REVIEW", "Proofing"), `<p><b>Spelling</b> ${k("F7")} · Research · Thesaurus ${k("Shift+F7")} · Translate (Language group)।</p>`, "")}
    ${card("Protect Sheet · Protect Workbook", path("REVIEW", "Changes"), `<p><b>Protect Sheet</b> — Password (optional) और \"Allow all users of this worksheet to\": Select locked cells, Select unlocked cells, Format cells, Insert rows, Delete rows, Sort, Use AutoFilter… <b>Unprotect Sheet</b> से वापस।</p><p><b>Protect Workbook</b> — Structure (sheets जोड़ना/हटाना/rename बंद)। Share Workbook, Allow Users to Edit Ranges, Track Changes।</p>`, "सारे cells पहले से <b>Locked</b> होते हैं — पर lock तभी असर करता है जब sheet protect हो। कुछ cells खुले रखने हों तो पहले Format Cells › Protection › Locked ☐।", fav)}
    ${card("Workbook Views", path("VIEW", "Workbook Views"), `<p><b>Normal</b> (default) · <b>Page Break Preview</b> (नीली lines, page नंबर — खींचकर page बदलें) · <b>Page Layout</b> (पन्ने जैसे, header/footer, ruler) · Custom Views। Status bar के दाएँ भी ये तीन buttons।</p>`, "")}
    ${card("Show · Zoom", path("VIEW", "Show / Zoom"), `<p><b>Show:</b> Ruler (Page Layout view में), <b>Gridlines</b>, <b>Formula Bar</b>, <b>Headings</b> — ✔ हटाने पर छुप जाते हैं।</p><p><b>Zoom</b> dialog: 200%, 100%, 75%, 50%, 25%, Fit selection, <b>Custom</b> (10–400)। <b>100%</b> button, <b>Zoom to Selection</b>। Status bar slider / Ctrl+mouse wheel।</p>`, "VIEW › Gridlines ☐ = screen से lines हटें। PAGE LAYOUT › Gridlines Print ✔ = print में lines आएँ। दोनों अलग सवाल हैं।", fav)}
    ${card("Window — Freeze Panes", path("VIEW", "Window", "Freeze Panes ▾"), `<table><tr><td><b>Freeze Panes</b></td><td>active cell के <b>ऊपर</b> की rows और <b>बाएँ</b> के columns रुके</td></tr><tr><td><b>Freeze Top Row</b></td><td>सिर्फ़ row 1</td></tr><tr><td><b>Freeze First Column</b></td><td>सिर्फ़ column A</td></tr><tr><td>Unfreeze Panes</td><td>हटाएँ</td></tr></table><p>New Window · Arrange All (Tiled, Horizontal, Vertical, Cascade) · Split · Hide/Unhide · View Side by Side · Switch Windows।</p>`, "Row 1–3 और column A रोकने हों तो <b>B4</b> में click करके Freeze Panes — A4 में click करने पर column नहीं रुकेगा, B1 में करने पर rows नहीं।", fav)}
  </div>
  <div class="tip"><b>Exam में:</b> \"B5 पर comment\" · \"Sheet protect\" · \"Row 3 तक freeze\" · \"Gridlines और Headings हटाएँ\" · \"Formula Bar बंद, Zoom 120%\"। Practice Tasks 51–55।</div>`));

const sc = (rows) => `<table>${rows.map(([key, what]) => `<tr><td style="width:42%">${key.split(" / ").map(k).join(" / ")}</td><td>${what}</td></tr>`).join("")}</table>`;
pages.push(page("10. Shortcuts — एक page पर सब (Excel 2013)", `
  <div class="grid2">
    <div class="card"><h3>Formatting</h3>${sc([["Ctrl+1", "Format Cells dialog"], ["Ctrl+B / Ctrl+I / Ctrl+U", "Bold / Italic / Underline"], ["Ctrl+5", "Strikethrough"], ["Ctrl+Shift+$", "Currency (2 decimal)"], ["Ctrl+Shift+%", "Percentage (0 decimal)"], ["Ctrl+Shift+!", "Number, 2 decimal, comma"], ["Ctrl+Shift+#", "Date (dd-mmm-yy)"], ["Ctrl+Shift+@", "Time"], ["Ctrl+Shift+^", "Scientific"], ["Ctrl+Shift+~", "General"], ["Ctrl+Shift+&amp;", "Outside border"], ["Ctrl+Shift+_", "सारे borders हटाएँ"], ["Alt+Enter", "cell में नई line"], ["F4", "आख़िरी काम दोहराएँ"]])}</div>
    <div class="card"><h3>Rows, Columns, Sheets</h3>${sc([["Ctrl+Space / Shift+Space", "पूरा column / पूरी row"], ["Ctrl+Shift+= / Ctrl+-", "Insert / Delete"], ["Ctrl+9 / Ctrl+Shift+9", "Row hide / unhide"], ["Ctrl+0", "Column hide"], ["Shift+F11", "नई sheet"], ["Ctrl+PageDown / Ctrl+PageUp", "अगली / पिछली sheet"], ["Alt+H O I", "AutoFit Column Width"], ["Alt+H O A", "AutoFit Row Height"], ["Alt+W F F", "Freeze Panes"]])}</div>
    <div class="card"><h3>Editing और Data</h3>${sc([["Ctrl+F / Ctrl+H", "Find / Replace"], ["Ctrl+G / F5", "Go To"], ["Ctrl+D / Ctrl+R", "Fill Down / Fill Right"], ["Ctrl+E", "Flash Fill"], ["Ctrl+Shift+L", "Filter on/off"], ["Ctrl+T", "Format as Table"], ["Alt+=", "AutoSum"], ["Ctrl+;", "आज की date"], ["Ctrl+Z / Ctrl+Y", "Undo / Redo"], ["Delete", "Clear Contents"]])}</div>
    <div class="card"><h3>Insert, Review, View, Print</h3>${sc([["Alt+F1 / F11", "Chart (इसी sheet / नई chart sheet)"], ["Ctrl+K", "Hyperlink"], ["Shift+F2", "Comment"], ["F7", "Spelling"], ["Ctrl+F3", "Name Manager"], ["Ctrl+`", "Show Formulas"], ["Ctrl+P / Ctrl+F2", "Print / Print Preview"], ["Ctrl+S / F12", "Save / Save As"], ["Ctrl+A", "सब select"], ["Ctrl+F1", "Ribbon छुपाएँ / दिखाएँ"]])}</div>
  </div>
  <div class="tip"><b>Alt keys:</b> Alt दबाने पर ribbon पर अक्षर दिखते हैं — Alt › H (HOME) › … जैसे Alt H B A = All Borders, Alt H M C = Merge &amp; Center, Alt H W = Wrap Text, Alt H L = Conditional Formatting। Mouse के बिना तेज़ काम।</div>
  <div class="tip"><b>sctyping.com पर practice:</b> Excel Formatting के editor में सारे <b>Ctrl+Shift</b> number shortcuts (~ ! @ # $ % ^ &amp; _), Ctrl+1, Ctrl+B/I/U, Ctrl+5, Ctrl+9 / Ctrl+0 / Ctrl+Shift+9, Ctrl+D / Ctrl+R, Ctrl+F / Ctrl+H, Ctrl+\` चलते हैं — Shortcut वाले tasks इन्हीं से करें। कुछ (जैसे Ctrl+K, Shift+F2, Alt keys) website पर नहीं हैं — वहाँ ribbon से करें। Exam के असली Excel 2013 में ये सब चलते हैं।</div>`));

const mcq = [
  ["Format Cells dialog का shortcut?", ["Ctrl+F", "Ctrl+1", "Ctrl+Shift+F", "Alt+1"], 1],
  ["Accounting format में 0 कैसा दिखता है?", ["0.00", "₹0.00", "₹ –", "खाली"], 2],
  ["Percent Style (%) 0.756 को कैसे दिखाता है?", ["0.76%", "75.6%", "76%", "75.60%"], 2],
  ["Double Accounting underline कहाँ मिलती है?", ["HOME › Underline ▾", "Format Cells › Font", "INSERT › Text", "REVIEW"], 1],
  ["\"Angle Counterclockwise\" text को कितना घुमाता है?", ["+45°", "−45°", "+90°", "−90°"], 0],
  ["Merge & Center करने पर कौन सा data बचता है?", ["सबसे बड़ा", "सबसे दाएँ वाला", "बाएँ-ऊपर वाला", "सब जुड़ जाता है"], 2],
  ["Rows 1–3 और column A रोकने के लिए Freeze Panes किस cell पर?", ["A4", "B3", "B4", "A1"], 2],
  ["Print में gridlines लाने के लिए?", ["VIEW › Gridlines", "PAGE LAYOUT › Sheet Options › Gridlines Print", "HOME › Borders", "FILE › Options"], 1],
  ["Header & Footer किस tab से डालते हैं?", ["HOME", "INSERT", "VIEW", "REVIEW"], 1],
  ["\"Top 3\" highlight करने का rule?", ["Highlight Cells › Greater Than", "Top/Bottom Rules › Top 10 Items (3)", "Data Bars", "Above Average"], 1],
  ["Heading row हर page पर print करने के लिए?", ["Freeze Panes", "Print Area", "Print Titles › Rows to repeat at top", "Breaks"], 2],
  ["Clear Formats क्या करता है?", ["value और format दोनों हटाता है", "सिर्फ़ format हटाता है", "सिर्फ़ value हटाता है", "comment हटाता है"], 1],
  ["Data Validation List के Source में items कैसे लिखें?", ["space से", "comma से", "quotes में", "हर item अलग box में"], 1],
  ["Column hide का shortcut?", ["Ctrl+9", "Ctrl+0", "Ctrl+H", "Ctrl+Shift+0"], 1],
  ["Header में Page Number डालने पर box में क्या आता है?", ["1", "Page", "&[Page]", "#Page"], 2],
];
pages.push(page("11. आम गलतियाँ · MCQ Quiz", `
  <div class="two">
    <div class="card"><h3>Exam में होने वाली आम गलतियाँ</h3><ol class="tasks">
      <li>Range गलत — F4:F16 की जगह पूरा column F या F4:F15 चुन लेना।</li>
      <li>पहले से Bold heading पर Ctrl+B दबाकर Bold <b>हटा</b> देना।</li>
      <li>Currency की जगह Accounting (या उल्टा) लगाना।</li>
      <li>Percentage के decimals न बदलना (75% बनाम 75.00%)।</li>
      <li>Conditional Formatting में default Light Red छोड़ देना जब Yellow/Green माँगा हो।</li>
      <li>Top 10 Items में 10 को 3 न बदलना।</li>
      <li>Sort में सिर्फ़ एक column चुनकर \"Continue with the current selection\" करना।</li>
      <li>VIEW › Gridlines और PAGE LAYOUT › Gridlines Print में फ़र्क न समझना।</li>
      <li>Freeze Panes गलत cell पर (A4 या B1)।</li>
      <li>Header में page number खुद \"1\" type करना।</li>
      <li>Merge &amp; Center की range ज़्यादा या कम लेना।</li>
      <li>Delete key से formatting हटी समझना — वह सिर्फ़ value हटाती है।</li>
      <li>Remove Duplicates में सिर्फ़ एक column ✔ रखकर students मिटा देना।</li>
      <li>Size देखे बिना छोड़ देना जब A4 कहा हो।</li>
    </ol></div>
    <div class="card mcq"><h3>MCQ Quiz (उत्तर page %%ANSWER_PAGE%% पर)</h3>${mcq.map(([q, options], at) => `<p><b>${at + 1}.</b> ${esc(q)}<br><span class="small">${options.map((o, j) => `(${"abcd"[j]}) ${esc(o)}`).join(" &nbsp; ")}</span></p>`).join("")}</div>
  </div>`));

// Practice tasks grouped by tab (in the website's tab order), split over as many pages as they need. A page holds
// about PAGE_LINES lines of 11px text; a task's lines are guessed from its length (one line ~ 105 characters).
const ordered = EXCEL_FORMATTING_TABS.flatMap((tab) => EXCEL_FORMATTING_TASKS.filter((task) => task.tab === tab.id).map((task) => ({ ...task, tabTitle: tab.title })));
const lines = (text, perLine) => Math.max(1, Math.ceil(String(text).length / perLine));
/** Splits items into pages: budget(pageIndex) is the room on that page, cost(item, itemsAlreadyOnThePage) an item's size. */
const chunk = (items, budget, cost) => {
  const out = [[]]; let used = 0;
  for (const item of items) {
    if (used + cost(item, out[out.length - 1]) > budget(out.length - 1) && out[out.length - 1].length) { out.push([]); used = 0; }
    used += cost(item, out[out.length - 1]);
    out[out.length - 1].push(item);
  }
  return out;
};
const taskList = (tasks) => {
  let html = "", tab = "";
  for (const task of tasks) {
    if (task.tab !== tab) { tab = task.tab; html += `</ol><div class="sec">${task.tabTitle}</div><ol class="tasks">`; }
    html += `<li value="${task.number}">${esc(task.prompt)}</li>`;
  }
  return `<ol class="tasks">${html}</ol>`.replace("<ol class=\"tasks\"></ol>", "");
};
// A new tab heading costs about 2 lines; the first page also carries the how-to tip (about 5 lines).
const taskCost = (task, before) => lines(task.prompt, 105) + (before.length && before[before.length - 1].tab === task.tab ? 0 : 2) + 0.25;
const PAGE_LINES = 63;
const taskPages = chunk(ordered, (at) => PAGE_LINES - (at === 0 ? 6 : 0), taskCost);
const fixTip = `<div class="tip">हर task Sample Sheet (page 3) की <b>fresh copy</b> पर करें — sctyping.com › Efficiency › <b>Excel Formatting</b> में यही ${EXCEL_FORMATTING_TASKS.length} tasks हैं; ✓ Check बताता है कि सही हुआ या क्या बाकी है, 2 बार गलत होने पर answer खुलता है। <b>Exam Combo</b> = exam जैसा एक सवाल जिसमें कई काम; <b>Fix the Mistake</b> = sheet में पहले से गलती है (website पर अपने-आप लगी आती है; कागज़ पर पहले वह गलती खुद बना लें), उसे ठीक करें।</div>`;
taskPages.forEach((list, at) => {
  pages.push(page(at === 0 ? `12. Practice Tasks — Sample Sheet पर (${at + 1}/${taskPages.length})` : `Practice Tasks (${at + 1}/${taskPages.length})`, `${at === 0 ? fixTip : ""}${taskList(list)}`));
});
// Answer key, in full (owner, 12 Dec 2026): every task with its numbered steps and where each button is. Two
// columns of 9.4px text, about KEY_LINES lines a page (one column line ~ 60 characters). The MCQ answers close its
// last page, which the quiz names.
const KEY_LINES = 168;
const answerOf = (task) => detailedAnswer(task);
const keyCost = (task) => {
  const a = answerOf(task);
  return lines(`${task.number}. ${task.prompt}`, 60) + a.steps.reduce((n, step) => n + lines(plain(step), 56), 0) + a.notes.reduce((n, note) => n + lines(plain(note), 64) * 0.85, 0) + 0.8;
};
const keyEntry = (task) => {
  const a = answerOf(task);
  return `<div class="ans"><p class="q"><b>${task.number}.</b> ${esc(task.prompt)}</p><ol>${a.steps.map((step) => `<li>${step}</li>`).join("")}</ol>${a.notes.length ? `<div class="where2">${a.notes.map((note) => `<span>📍 ${note}</span>`).join("")}</div>` : ""}</div>`;
};
const keyPages = chunk(ordered, () => KEY_LINES, keyCost);
keyPages.forEach((list, at) => {
  const last = at === keyPages.length - 1;
  pages.push(page(at === 0 ? `13. Answer Key — पूरे steps के साथ (${at + 1}/${keyPages.length})` : `Answer Key (${at + 1}/${keyPages.length})`, `${at === 0 ? `<div class="tip">हर answer में <b>1, 2, 3…</b> क्रम से steps हैं; <b>📍</b> वाली line बताती है कि वह बटन / dialog कहाँ है (tab › group › बटन)। ▾ = बटन के बगल का छोटा तीर, › = उसके अंदर का option। Exam में वही क्रम रखें: पहले cells select, फिर command।</div>` : ""}
  <div class="keycols">${list.map(keyEntry).join("")}</div>${last ? `
  <div class="card" style="margin-top:6px"><h3>MCQ Answers</h3><p>${mcq.map(([, options, right], i) => `<b>${i + 1}</b>-(${"abcd"[right]}) ${esc(options[right])}`).join(" &nbsp;·&nbsp; ")}</p></div>
  <div class="tip"><b>आगे:</b> formatting के बाद formulas — <b>Formula Practice</b> (sctyping.com) और Excel Formula booklet। पूरे Excel papers: Efficiency › Excel Efficiency (Hindi + English)। Samradhi Classes · 70143 71324।</div>` : ""}`));
});

const css = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { font-family: "Segoe UI", "Nirmala UI", sans-serif; color: #10251a; font-size: 12px; line-height: 1.55; -webkit-print-color-adjust: exact; print-color-adjust: exact; background: #fff; }
p { margin: 2px 0; }
.page { width: 210mm; height: 297mm; padding: 10mm 11mm 12mm; position: relative; overflow: hidden; page-break-after: always; break-after: page; }
.page:last-child { page-break-after: auto; break-after: auto; }
.top { display: flex; justify-content: space-between; font-size: 9px; font-weight: 700; color: #107c41; margin-bottom: 6px; }
.top span:last-child { color: #64748b; }
.num { position: absolute; bottom: 6mm; left: 0; right: 0; text-align: center; font-size: 9px; color: #64748b; }
h2.band { margin: 0 0 8px; padding: 7px 12px; border-radius: 8px; color: #fff; font-size: 17px; font-weight: 800; background: linear-gradient(90deg, #0b5d31, #21a366); }
h3 { margin: 0; font-size: 14px; font-weight: 800; color: #0b5d31; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-items: start; }
.card { border: 1px solid #d5eadc; border-left: 4px solid #21a366; border-radius: 8px; padding: 6px 8px 7px; margin-bottom: 7px; break-inside: avoid; background: #fff; }
.card .head { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px; }
.where { font-size: 11px; color: #475569; margin-bottom: 3px; }
.path b { color: #0b5d31; }
.badge { display: inline-block; font-size: 8px; font-weight: 800; padding: 1px 6px; border-radius: 10px; white-space: nowrap; }
.fav { background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; }
.ok { background: #dcfce7; color: #166534; border: 1px solid #22c55e; }
.kbd { display: inline-block; font-family: Consolas, monospace; font-size: 10.4px; font-weight: 700; background: #0b3d23; color: #fff; padding: 0 4px; border-radius: 4px; white-space: nowrap; }
table { width: 100%; border-collapse: collapse; font-size: 11px; }
th { text-align: left; font-size: 8.3px; text-transform: uppercase; letter-spacing: .04em; color: #64748b; padding: 2px 4px; border-bottom: 1px solid #e2e8f0; }
td { padding: 2px 4px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
td.c { font-family: Consolas, monospace; font-size: 9px; color: #0b5d31; white-space: nowrap; }
.note { background: #fefce8; border-radius: 5px; padding: 3px 6px; margin-top: 4px; font-size: 11px; }
.note b:first-child { color: #92400e; }
.tip { background: #ecfdf3; border: 1px solid #b7e4c7; border-radius: 8px; padding: 6px 9px; margin-bottom: 7px; font-size: 11.6px; }
.tip b:first-child { color: #0b5d31; }
table.doc th, table.doc td { border: 1px solid #a3b8ab; padding: 2px 4px; font-size: 9.4px; text-transform: none; letter-spacing: 0; color: #10251a; white-space: nowrap; }
table.doc th { background: #ddebf7; text-align: center; font-weight: 800; }
table.doc td.n { text-align: right; }
table.doc .rc { background: #f1f5f9; color: #64748b; font-size: 8px; text-align: center; font-weight: 700; width: 16px; }
ol.tasks { margin: 0; padding-left: 22px; }
ol.tasks li { margin: 0 0 3px; font-size: 11px; line-height: 1.45; }
.sec { font-size: 10px; font-weight: 800; color: #fff; background: #107c41; display: inline-block; padding: 1px 8px; border-radius: 4px; margin: 6px 0 3px; }
.mcq p { margin: 0 0 5px; font-size: 11px; }
.mcq .small { font-size: 10.2px; }
.keycols { column-count: 2; column-gap: 12px; font-size: 9.6px; line-height: 1.4; }
.keycols p { margin: 0 0 2.5px; break-inside: avoid; }
.keycols { font-size: 9.4px; line-height: 1.38; }
.ans { break-inside: avoid; margin: 0 0 5px; padding: 0 0 4px; border-bottom: 1px dotted #b7c9bd; }
.ans .q { margin: 0 0 1px; color: #0b3d24; }
.ans ol { margin: 0; padding-left: 15px; }
.ans li { margin: 0; }
.ans .alt { color: #475569; font-style: italic; }
.ans .alt::before { content: " ("; } .ans .alt::after { content: ")"; }
.where2 { margin-top: 1px; font-size: 8.4px; color: #475569; line-height: 1.3; }
.where2 span { display: block; }
.toc li { margin: 3px 0; font-size: 12px; }
.small { font-size: 9px; color: #475569; }
.cover { padding: 14mm; }
.frame { height: 100%; border: 2.5px solid #107c41; border-radius: 16px; background: radial-gradient(circle at 50% 30%, #e8f5ec 0, #fff 60%); display: flex; flex-direction: column; align-items: center; text-align: center; padding: 22mm 14mm 10mm; }
.frame img { width: 115px; height: 115px; }
.brand { font-size: 27px; font-weight: 900; letter-spacing: .08em; color: #0b3d23; margin-top: 10px; }
.sub { font-size: 10.5px; color: #475569; margin-top: 3px; }
.title { font-size: 40px; font-weight: 900; color: #107c41; margin-top: 26px; line-height: 1.1; }
.title2 { font-size: 14px; font-weight: 700; color: #10251a; margin-top: 10px; }
.stats { display: flex; gap: 10px; margin-top: 22px; width: 100%; }
.stat { flex: 1; border: 1.5px solid #b7e4c7; border-radius: 10px; padding: 9px 6px; background: #fff; }
.stat b { display: block; font-size: 22px; color: #107c41; }
.addr { margin-top: auto; border-top: 1.5px dashed #b7e4c7; padding-top: 10px; font-size: 10px; color: #334155; width: 100%; }`;

const html = `<!DOCTYPE html>
<html lang="hi">
<head>
<meta charset="utf-8">
<title>MS Excel 2013 Formatting Booklet - Samradhi Classes</title>
<style>${css}</style>
</head>
<body>
${balanceColumns(pages.join("\n\n")).replace("%%ANSWER_PAGE%%", String(pageNo))}
</body>
</html>
`;
writeFileSync(new URL("./excel-formatting-booklet.html", import.meta.url), html);
console.log(`excel-formatting-booklet.html: ${pages.length} pages, ${EXCEL_FORMATTING_TASKS.length} tasks`);

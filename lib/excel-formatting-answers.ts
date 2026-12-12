// Excel Formatting: the full, step-by-step answer of every task (owner, 12 Dec 2026: "answers in full detail"). The
// booklet's Answer Key and the website's answer box both use it. Each step of a task's hint becomes one numbered
// step, and the first time a button or dialog box is named the answer says where it is (tab › group › button), what
// it looks like and what happens after the click. The Exam Combo tasks are written out by hand below.
import type { ExcelFormattingTask } from "./excel-formatting-tasks.ts";

export type Place = [RegExp, string];
// Longest / most specific first. Each note is added once per answer, after the first step that names the button.
const PLACES: Place[] = [
  // dialogs and keys
  [/Ctrl\+1/, "Ctrl+1 = <b>Format Cells</b> dialog (या selection पर right-click › Format Cells…)। ऊपर tabs: Number · Alignment · Font · Border · Fill · Protection"],
  [/Ctrl\+H/, "Ctrl+H = <b>Find and Replace</b> dialog का Replace tab (HOME › Editing › Find & Select › Replace)"],
  [/Ctrl\+Shift\+&/, "Ctrl+Shift+& = Outside Border, Ctrl+Shift+_ = border हटाना"],
  [/Ctrl\+Shift\+~/, "Ctrl+Shift+~ = General format"],
  [/Ctrl\+Shift\+\$/, "Ctrl+Shift+$ = Currency (2 decimal)"],
  [/Ctrl\+Shift\+%/, "Ctrl+Shift+% = Percentage (0 decimal)"],
  [/Ctrl\+Shift\+\^/, "Ctrl+Shift+^ = Scientific"],
  [/Ctrl\+Shift\+@/, "Ctrl+Shift+@ = Time (h:mm AM/PM)"],
  [/Ctrl\+Shift\+!/, "Ctrl+Shift+! = Number, 2 decimal, comma के साथ"],
  [/Ctrl\+9/, "Ctrl+9 = selected rows hide (Ctrl+Shift+9 = unhide)"],
  [/Ctrl\+0/, "Ctrl+0 = selected columns hide"],
  [/Ctrl\+D/, "Ctrl+D = Fill Down: सबसे ऊपर वाली cell नीचे की cells में copy (HOME › Editing › Fill ▾ › Down)"],
  [/Ctrl\+R/, "Ctrl+R = Fill Right: सबसे बाईं cell दाईं cells में copy (HOME › Editing › Fill ▾ › Right)"],
  [/Ctrl\+B/, "Ctrl+B = Bold (HOME › Font › <b>B</b>)"],
  [/Ctrl\+I/, "Ctrl+I = Italic (HOME › Font › <i>I</i>)"],
  [/Ctrl\+U/, "Ctrl+U = Underline (HOME › Font › <u>U</u>)"],
  [/Ctrl\+X/, "Ctrl+X = Cut (चलती dotted line दिखेगी)"],
  [/Ctrl\+C/, "Ctrl+C = Copy (चलती dotted line दिखेगी)"],
  [/Ctrl\+V/, "Ctrl+V = Paste (जिस cell पर click किया है, वहीं से शुरू)"],
  [/Ctrl\+A/, "Ctrl+A = पूरी sheet select"],
  [/Alt\+=/, "Alt+= = AutoSum"],
  [/Shift\+F2/, "Shift+F2 = New Comment"],
  [/Page Setup \(कोने|^Page Setup\b/, "Page Setup dialog: PAGE LAYOUT tab › Page Setup group के नीचे दाएँ कोने का छोटा तीर (↘)। Tabs: Page · Margins · Header/Footer · Sheet"],
  [/Custom Header|Custom Footer/, "Page Setup › Header/Footer tab में Custom Header… / Custom Footer… बटन: Left / Center / Right section के boxes और ऊपर icons (Page Number, Date, File Name, Sheet Name …)"],
  [/Custom Margins/, "PAGE LAYOUT › Margins ▾ › सबसे नीचे Custom Margins… = Page Setup का Margins tab (cm में boxes)"],
  [/Paste Special/, "Paste Special: HOME › Clipboard › Paste के नीचे ▾ › सबसे नीचे Paste Special… (या Ctrl+Alt+V)। dialog में Paste: All / Formulas / Values / Formats … ; Operation: Add / Multiply … ; Transpose ✔"],
  [/Go To Special/, "Go To Special: HOME › Editing › Find & Select ▾ › Go To Special… (या F5 › Special…)"],
  [/Data Validation/, "DATA tab › Data Tools group › Data Validation। Settings tab में Allow ▾, Data ▾, Minimum / Maximum / Source; Error Alert tab में Title"],
  [/Text to Columns/, "DATA tab › Data Tools › Text to Columns: wizard — Step 1 Delimited › Next › Step 2 में delimiter (Space / Comma) ✔ › Finish"],
  [/Remove Duplicates/, "DATA tab › Data Tools › Remove Duplicates: columns की list आती है — सब ✔ रहने दें › OK; Excel बताता है कितनी rows हटीं"],
  [/Name Manager/, "FORMULAS tab › Defined Names group › Name Manager (Ctrl+F3)"],
  [/Define Name/, "FORMULAS tab › Defined Names group › Define Name: New Name dialog — Name box में नाम (space नहीं), Refers to में range अपने-आप"],
  [/Name Box/, "Name Box = formula bar के बाईं ओर वाला छोटा box (जहाँ A1 लिखा दिखता है)"],
  [/Format as Table/, "HOME › Styles group › Format as Table ▾: Light / Medium / Dark की gallery; style पर mouse रखने से नाम दिखता है (जैसे Table Style Medium 2)। फिर Format As Table dialog › My table has headers ✔ › OK"],
  [/Cell Styles/, "HOME › Styles group › Cell Styles ▾: Good, Bad and Neutral · Data and Model (Input, Calculation, Note, Explanatory Text …) · Titles and Headings (Title, Heading 1–4, Total)"],
  [/Highlight Cells Rules|Greater Than|Less Than|Between|Equal To|Text that Contains|Duplicate Values/, "HOME › Styles › Conditional Formatting ▾ › Highlight Cells Rules ▸ (Greater Than…, Less Than…, Between…, Equal To…, Text that Contains…, Duplicate Values…)। dialog: बाएँ box में value, दाएँ ‘with’ ▾ में रंग › OK"],
  [/Top\/Bottom Rules|Top 10|Bottom 10|Above Average|Below Average/, "HOME › Styles › Conditional Formatting ▾ › Top/Bottom Rules ▸ (Top 10 Items…, Top 10 %…, Bottom 10 Items…, Bottom 10 %…, Above Average…, Below Average…)। dialog: बाएँ number, दाएँ ‘with’ ▾ में रंग › OK"],
  [/Data Bars/, "HOME › Styles › Conditional Formatting ▾ › Data Bars ▸ : Gradient Fill / Solid Fill के रंग (Blue, Green, Red …) — mouse रखने पर नाम दिखता है"],
  [/Color Scales/, "HOME › Styles › Conditional Formatting ▾ › Color Scales ▸ : पहली line में Green-Yellow-Red, Red-Yellow-Green …; दूसरी line में दो-रंग (Green-White …)"],
  [/Icon Sets/, "HOME › Styles › Conditional Formatting ▾ › Icon Sets ▸ : Directional (3 Arrows …), Shapes (3 Traffic Lights …)"],
  [/Clear Rules/, "HOME › Styles › Conditional Formatting ▾ › Clear Rules ▸ › Clear Rules from Selected Cells (सिर्फ़ selection से) / Entire Sheet (पूरी sheet से)"],
  [/Conditional Formatting/, "HOME tab › Styles group › Conditional Formatting ▾"],
  [/Merge Across|Merge Cells|Unmerge Cells|Merge & Center/, "HOME › Alignment group › Merge & Center (बटन) — उसके ▾ में Merge Across, Merge Cells, Unmerge Cells"],
  [/Wrap Text/, "HOME › Alignment group › Wrap Text (लंबा text cell के अंदर अगली line में)"],
  [/Shrink to fit|Indent: 2|Degrees/, "Format Cells › Alignment tab: Horizontal / Vertical ▾, Indent box, Orientation (Degrees box), Text control: Wrap text · Shrink to fit · Merge cells"],
  [/Orientation \(ab|Orientation ▾|Vertical Text|Rotate Text|Angle Counterclockwise/, "HOME › Alignment group › Orientation (ab↗ बटन) ▾ : Angle Counterclockwise, Angle Clockwise, Vertical Text, Rotate Text Up, Rotate Text Down"],
  [/Increase Indent|Decrease Indent/, "HOME › Alignment group › Increase Indent (→≡) / Decrease Indent (←≡); एक click = indent 1"],
  [/Top Align|Middle Align|Bottom Align/, "HOME › Alignment group, ऊपर वाली line: Top Align · Middle Align · Bottom Align"],
  [/Align Left|Align Right|(?<!& )\bCenter\b(?! on| box| section)/, "HOME › Alignment group, नीचे वाली line: Align Left · Center · Align Right"],
  [/Font Color/, "HOME › Font group › Font Color (नीचे रंगीन पट्टी वाला A) का ▾ : Theme Colors, Standard Colors (Dark Red, Red, Orange, Yellow, Light Green, Green, Light Blue, Blue, Dark Blue, Purple), More Colors…"],
  [/Fill Color|No Fill|Fill (Yellow|Dark Blue|Light Green)/, "HOME › Font group › Fill Color (बाल्टी 🪣) का ▾ : Theme Colors, Standard Colors, No Fill, More Colors…"],
  [/Borders ▾|All Borders|Outside Borders|Thick Box Border|Bottom Double Border|Thick Bottom Border|Top and Double Bottom Border/, "HOME › Font group › Borders (□ बटन) का ▾ : Bottom, Top, Left, Right, No Border, All Borders, Outside Borders, Thick Box Border, Bottom Double Border, Thick Bottom Border, Top and Double Bottom Border …"],
  [/Underline \(U\)|Underline ▾|Double Underline/, "HOME › Font group › Underline (U) के बगल का ▾ : Underline / Double Underline"],
  [/Underline: (Single|Double) Accounting|Strikethrough|Superscript|Subscript/, "Format Cells › Font tab: Underline ▾ (None, Single, Double, Single Accounting, Double Accounting) और Effects: Strikethrough · Superscript · Subscript"],
  [/Increase Font Size|Decrease Font Size/, "HOME › Font group › Font Size box के दाईं ओर दो A बटन: बड़ा A▴ = Increase Font Size, छोटा A▾ = Decrease Font Size"],
  [/Font Size|\bSize \d|Font box|Font:|Times New Roman|Cambria|Arial/, "HOME › Font group: पहला box = Font name (Calibri), दूसरा box = Font Size (11) — box में लिखकर Enter या ▾ से चुनें"],
  [/More Colors/, "More Colors… › Custom tab › Red / Green / Blue boxes"],
  [/Accounting ▾|₹ button/, "HOME › Number group › Accounting Number Format (₹ / $ बटन) का ▾ : ₹ English (India), $ English (United States), £ English (United Kingdom), € Euro …"],
  [/Comma Style/, "HOME › Number group › Comma Style ( , बटन ) = Accounting बिना symbol, 2 decimal"],
  [/% \(Percent Style\)|Percent Style|% button/, "HOME › Number group › Percent Style (% बटन) = 0 decimal percentage"],
  [/Increase Decimal|Decrease Decimal/, "HOME › Number group › Increase Decimal (.0→.00) / Decrease Decimal (.00→.0); हर click = एक decimal ज़्यादा / कम"],
  [/Number Format box|Number Format ▾/, "HOME › Number group का ऊपर वाला box (जिसमें General लिखा है) ▾ : General, Number, Currency, Accounting, Short Date, Long Date, Time, Percentage, Fraction, Scientific, Text"],
  [/→ (Accounting|Currency|Percentage|Number)\b|Number → Number|Number → Accounting/, "Format Cells › Number tab › बाईं Category list (General, Number, Currency, Accounting, Date, Time, Percentage, Fraction, Scientific, Text …); दाईं ओर Decimal places box और Symbol ▾"],
  [/Insert Sheet Rows|Insert Sheet Columns|Insert Cells|Insert ▾/, "HOME › Cells group › Insert ▾ : Insert Cells…, Insert Sheet Rows, Insert Sheet Columns, Insert Sheet"],
  [/Delete Sheet Rows|Delete Cells|Delete ▾/, "HOME › Cells group › Delete ▾ : Delete Cells…, Delete Sheet Rows, Delete Sheet Columns"],
  [/Shift cells (down|right|up)/, "Insert / Delete dialog में चार option: Shift cells right/left, Shift cells down/up, Entire row, Entire column"],
  [/Column Width|Row Height|AutoFit|Hide & Unhide|Lock Cell|Tab Color|Format → Protect|Rename/, "HOME › Cells group › Format ▾ : Row Height…, AutoFit Row Height, Column Width…, AutoFit Column Width, Hide & Unhide ▸, Rename Sheet, Tab Color ▸, Protect Sheet…, Lock Cell"],
  [/Protection → Hidden/, "Format Cells › Protection tab: Locked ✔ (पहले से) और Hidden — असर तभी होता है जब Sheet protect हो"],
  [/AutoSum/, "HOME › Editing group › AutoSum (Σ) — Excel ऊपर की range अपने-आप चुनता है, Enter से पक्का"],
  [/Fill → Series|Fill → (Down|Right)|→ Fill →|→ Series/, "HOME › Editing group › Fill (नीचे तीर) ▾ : Down, Right, Up, Left, Series… ; Series dialog: Series in Rows/Columns, Type Linear/Growth/Date/AutoFill, Date unit, Step value, Stop value"],
  [/Clear ▾|Clear Formats|Clear Contents|Clear Comments|Clear Hyperlinks/, "HOME › Editing group › Clear (रबड़ 🧽) ▾ : Clear All, Clear Formats, Clear Contents, Clear Comments, Clear Hyperlinks"],
  [/Match entire cell contents|Match case/, "Find and Replace में Options >> दबाने पर Match case और Match entire cell contents के ✔ boxes दिखते हैं"],
  [/Format Painter/, "HOME › Clipboard group › Format Painter (ब्रश 🖌)। एक click = एक बार लगेगा; double-click = बार-बार, Esc से बंद"],
  [/Paste ▾|Paste Values/, "HOME › Clipboard group › Paste के नीचे ▾ : Paste, Formulas, Values (123), Transpose, Formatting …, Paste Special…"],
  [/Change Chart Type/, "Chart पर click करें तो ऊपर CHART TOOLS › DESIGN tab आता है › Type group › Change Chart Type"],
  [/Chart Title/, "Chart पर click › ऊपर बना ‘Chart Title’ box पर click करके पुराना text हटाएँ और नया लिखें (या CHART TOOLS › DESIGN › Add Chart Element › Chart Title)"],
  [/INSERT → (Charts → )?(Column|Bar|Line|Pie)|Pie or Doughnut|Clustered (Column|Bar)/, "INSERT tab › Charts group: Column, Line, Pie or Doughnut, Bar के छोटे बटन — ▾ खोलकर पहला 2-D चार्ट (Clustered Column / Line / Pie / Clustered Bar)"],
  [/Hyperlink/, "INSERT tab › Links group › Hyperlink (Ctrl+K): Insert Hyperlink dialog › नीचे Address box"],
  [/INSERT → Symbols?\b/, "INSERT tab › Symbols group › Symbol: Symbol dialog में character चुनें › Insert › Close"],
  [/Header & Footer|Go to Footer/, "INSERT tab › Text group › Header & Footer: page पर Header के तीन boxes (left / center / right) बनते हैं; HEADER & FOOTER TOOLS › DESIGN › Go to Footer, Page Number, Current Date …"],
  [/Breaks/, "PAGE LAYOUT › Page Setup group › Breaks ▾ : Insert Page Break (चुनी cell के ऊपर), Remove Page Break, Reset All Page Breaks"],
  [/Print Area/, "PAGE LAYOUT › Page Setup group › Print Area ▾ : Set Print Area / Clear Print Area"],
  [/Print Titles|Rows to repeat|Columns to repeat/, "PAGE LAYOUT › Page Setup group › Print Titles = Page Setup का Sheet tab: Rows to repeat at top ($3:$3) / Columns to repeat at left ($A:$B) — box में click करके sheet पर row/column header पर click भी कर सकते हैं"],
  [/Sheet Options/, "PAGE LAYOUT › Sheet Options group: Gridlines (View ✔ / Print ☐) और Headings (View ✔ / Print ☐)"],
  [/Width ▾|Height ▾|Width: 1|Scale to Fit|Scale \d|Scale:|Width 1 page/, "PAGE LAYOUT › Scale to Fit group: Width ▾ (Automatic / 1 page …), Height ▾, Scale box (%)"],
  [/Margins → (Narrow|Wide|Normal)|Margins ▾|→ Narrow/, "PAGE LAYOUT › Page Setup group › Margins ▾ : Normal, Wide, Narrow, Custom Margins…"],
  [/Orientation → (Landscape|Portrait)/, "PAGE LAYOUT › Page Setup group › Orientation ▾ : Portrait / Landscape"],
  [/Size → |Size ▾/, "PAGE LAYOUT › Page Setup group › Size ▾ : Letter, Legal, A3, A4, A5 …"],
  [/DATA → (Sort|Filter)|→ Sort\b|Sort by|Sort Z to A|A to Z|Z to A|Largest to Smallest|Smallest to Largest/, "DATA tab › Sort & Filter group › Sort: Sort dialog — My data has headers ✔, Sort by ▾ (column का नाम), Sort On: Values, Order ▾ (A to Z / Z to A / Smallest to Largest / Largest to Smallest) › OK"],
  [/Filter|Select All/, "DATA tab › Sort & Filter › Filter: headings पर ▾ बटन आते हैं; ▾ › (Select All) ✘ करके जो चाहिए वही ✔ › OK। DATA › Clear = सब फिर दिखें"],
  [/New Comment|Edit Comment|Delete \(Comment\)|Delete Comment/, "REVIEW tab › Comments group › New Comment / Edit Comment / Delete। पीला box आता है — उसमें लिखें, फिर बाहर किसी cell पर click"],
  [/Protect Sheet|Unprotect Sheet/, "REVIEW tab › Changes group › Protect Sheet (password खाली) › OK; protect होने पर बटन Unprotect Sheet बन जाता है"],
  [/Freeze Panes|Freeze Top Row|Freeze First Column|Unfreeze/, "VIEW tab › Window group › Freeze Panes ▾ : Freeze Panes (चुनी cell के ऊपर की rows + बाईं columns रुकेंगी), Freeze Top Row, Freeze First Column, Unfreeze Panes"],
  [/VIEW → (Show → )?(Gridlines|Headings|Formula Bar)|Gridlines ✘|Headings ✘|Formula Bar ✘/, "VIEW tab › Show group: Ruler, Gridlines, Formula Bar, Headings के ✔ boxes"],
  [/Zoom/, "VIEW tab › Zoom group › Zoom: dialog में 200%, 100%, 75% … या Custom box में अपना %"],
  [/Sheet tab|Sheet1 पर|tab पर right-click/, "Sheet tab = नीचे बाईं ओर Sheet1 लिखा tab। Double-click = नाम बदलना; right-click = Rename, Tab Color, Hide …"],
];

const SELECT = /^(?:[A-Z]{1,2}\d+(?::[A-Z]{1,2}\d+)?(?:(?:,\s*| और |, Ctrl\+click )[A-Z]{1,2}\d+)*|Rows? [\d–-]+(?: से \d+)?|Columns? [A-Z](?:[:\s]?[A-Z])*(?: से [A-Z])?(?: select)?|Column [A-Z]|Row \d+|[A-Z]:[A-Z]|[A-Z])(?: select(?: \(Ctrl से\))?| में click(?: \(या [A-Z0-9:]+\))?| पर click)?$/;
const KEY = /^(Ctrl|Alt|Shift)\+|^(Enter|Esc|Delete key|F\d+)$/;
const FIELD = /^([^:]{2,40}):\s*(.+)$/;

function selectStep(s: string): string {
  const target = s.replace(/ (select|में click|पर click).*$/, "");
  if (/^[A-Z]{1,2}\d+$/.test(target)) return `<b>${target}</b> cell पर click करें।`;
  if (/(,| और |Ctrl\+click)/.test(target)) return `<b>${target.replace(/, Ctrl\+click /, ", ")}</b> select करें — पहली cell पर click, फिर <b>Ctrl</b> दबाए रखकर बाकी पर click।`;
  if (/^Rows?|^Row/.test(target)) return `<b>${target}</b> select करें — बाईं ओर row number पर click (कई rows: numbers पर drag)।`;
  if (/^Columns?|^Column|^[A-Z](:[A-Z])?$/.test(target)) return `<b>${target}</b> select करें — ऊपर column letter पर click (कई columns: letters पर drag)।`;
  return `<b>${target}</b> select करें (पहली cell से आख़िरी cell तक mouse drag करें)।`;
}
function keyStep(s: string): string {
  if (s === "Enter") return "<b>Enter</b> दबाएँ।";
  if (s === "Esc") return "<b>Esc</b> दबाएँ।";
  return `<b>${s}</b> दबाएँ।`;
}
function fieldStep(name: string, val: string): string {
  return `<b>${name.trim()}</b> में <b>${val.trim()}</b> लिखें / चुनें।`;
}

/** Turns the parts of a hint into sentences: a selection, a key, a box to fill and OK are steps of their own;
 *  the menu clicks between them become one step “A › B › C पर click करें”. */
function stepsFromParts(parts: string[]): string[] {
  const out: string[] = [];
  let menu: string[] = [];
  const flush = () => {
    if (!menu.length) return;
    const path = menu.map((m) => `<b>${m}</b>`).join(" › ");
    out.push(/-click\b[^›]*$/.test(menu[menu.length - 1]) ? `${path} करें।` : `${path} पर click करें।`);
    menu = [];
  };
  let typeNext = false;
  const TYPE_AFTER = /(पर double-click|New Comment|Edit Comment|Chart Title|Equal To|Text that Contains)$/;
  for (const raw of parts) {
    const s = raw.trim().replace(/[।]$/, "").trim();
    const m = /^(.*?)(\s*\((?:या|Shortcut|shortcut)[^)]*\)|\s*Shortcut: .*)$/.exec(s);
    let main = (m ? m[1] : s).trim().replace(/[।]$/, "").trim(), extra = m ? m[2].trim() : "";
    const okTail = /^OK[।]?\s*(\(.*\))$/.exec(main);
    if (okTail) { main = "OK"; extra = okTail[1]; }
    const tail = extra ? ` <span class="alt">${extra.replace(/^\(|\)$/g, "").replace(/[।]$/, "")}</span>` : "";
    const last = menu[menu.length - 1] ?? "";
    if (typeNext) { typeNext = false; flush(); out.push(`<b>${main}</b> लिखें।${tail}`); continue; }
    if (/Size$/.test(last) && /^(A\d|Legal|Letter)$/.test(main)) { menu.push(main); continue; }
    if (/ पर double-click$/.test(main) && !/^Sheet tab|^Sheet1/.test(main)) { flush(); out.push(`<b>${main.replace(/ पर double-click$/, "")}</b> पर <b>double-click</b> करें।${tail}`); continue; }
    if (/ पर drag$/.test(main)) { flush(); out.push(`mouse से <b>${main.replace(/ पर drag$/, "")}</b> पर drag करें।${tail}`); continue; }
    if (SELECT.test(main)) { flush(); out.push(selectStep(main) + tail); continue; }
    if (/^OK$/.test(main)) { flush(); out.push(`<b>OK</b> दबाएँ।${tail}`); continue; }
    const enterFormula = /^Enter \((.+)\)$/.exec(main);
    if (enterFormula) { flush(); out.push(`<b>Enter</b> दबाएँ — cell में <b>${enterFormula[1]}</b> बन जाएगा।${tail}`); continue; }
    if (/^(Finish|Close|Insert|Replace All|Delete)$/.test(main) && menu.length) { menu.push(main); flush(); continue; }
    if (KEY.test(main)) {
      flush();
      if (main === "Enter" && /Enter दबाएँ।$/.test(out[out.length - 1] ?? "")) continue;
      out.push(keyStep(main.replace(/\s*\(.*\)$/, "")) + (main.includes("(") ? ` <span class="alt">${main.replace(/^[^(]*\(|\)$/g, "")}</span>` : "") + tail); continue;
    }
    const cellTyping = /^([A-Z]{1,2}\d+)(?::| में) (.+?)( → Enter)?$/.exec(main);
    if (cellTyping && !/select|click/.test(main)) { flush(); out.push(`<b>${cellTyping[1]}</b> cell में <b>${cellTyping[2].replace(/ लिखें$/, "")}</b> लिखें और Enter दबाएँ।`); continue; }
    // “Top: 2.5, Header: 1” = two boxes; “Decimal places 0” / “Step 5” / a bare “5000” = a box to type in.
    if (/^[^:,]+:[^:]+(, [^:,]+:[^:]+)+$/.test(main)) { flush(); for (const piece of main.split(/, (?=[^:,]+:)/)) { const [n, v] = piece.split(/:\s*/); out.push(fieldStep(n, v)); } continue; }
    if (/^\d[\d.,%]*$/.test(main)) { flush(); out.push(`box में <b>${main}</b> लिखें।${tail}`); continue; }
    const pair = /^(\d[\d.]*) and (\d[\d.]*)$/.exec(main);
    if (pair) { flush(); out.push(`पहले box में <b>${pair[1]}</b> और दूसरे box में <b>${pair[2]}</b> लिखें।`); continue; }
    const instead = /^(\d+) की जगह (\d+)$/.exec(main);
    if (instead) { flush(); out.push(`box में <b>${instead[1]}</b> हटाकर <b>${instead[2]}</b> लिखें।`); continue; }
    if (/,/.test(main) && /\d/.test(main) && !/\(/.test(main) && menu.length) { flush(); out.push(`dialog में चुनें / लिखें: <b>${main}</b>।${tail}`); continue; }
    if (/(Fill with .+ Text|^Red Text|^Light Red Fill|^Green Fill|^Yellow Fill)$/.test(main)) { flush(); out.push(`दाईं ओर <b>with</b> ▾ में <b>${main}</b> चुनें, फिर <b>OK</b>।${tail}`); continue; }
    const boxed = /^(Decimal places|Decimal|Step value|Step|Stop value|Stop|Indent|Degrees|Adjust to|First page number|Font Size|Size|Column Width|Row Height|Minimum|Maximum|Header|Footer|Left|Right|Scale|Zoom|Custom)\s+(\d[\d.]*%?)( cm)?$/.exec(main);
    if (boxed) { flush(); out.push(`<b>${boxed[1]}</b> box में <b>${boxed[2]}</b> लिखें।${tail}`); continue; }
    const field = FIELD.exec(main);
    if (field && !/^(Shortcut)/.test(field[1])) { flush(); out.push(fieldStep(field[1], field[2]) + tail); continue; }
    if (/^(between|not between|greater than|less than|greater than or equal to|less than or equal to|equal to)$/.test(main)) { flush(); out.push(`<b>Data</b> ▾ में <b>${main}</b> चुनें।${tail}`); continue; }
    if (/ में \S/.test(main)) { flush(); out.push(`${main.replace(/ लिखें$/, "").replace(/ में (.+)$/, " में <b>$1</b>")} लिखें।${tail}`); continue; }
    if (/✔|✘|\d$| \d+ /.test(main) && menu.length) { menu.push(main); flush(); if (tail) out[out.length - 1] += tail; continue; }
    menu.push(main);
    if (TYPE_AFTER.test(main)) { flush(); typeNext = true; }
    if (tail) { flush(); out[out.length - 1] += tail; }
  }
  flush();
  return out;
}

/** Splits a hint into its parts: on → and on “; / फिर”, keeping a bracket (alternative / shortcut) with its part. */
function splitHint(hint: string): string[] {
  const text = hint.replace(/\s*;\s*(फिर\s+)?/g, " → ").replace(/\s+फिर\s+/g, " → ");
  const out: string[] = [];
  let depth = 0, buf = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && text.startsWith(" → ", i)) { out.push(buf); buf = ""; i += 2; continue; }
    buf += ch;
  }
  out.push(buf);
  return out.map((s) => s.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")).filter(Boolean);
}

// The Exam Combo answers (E231-E250), written out in full.
// Keyed by task id (E231 ...): the shown numbers follow the tab order.
const COMBO: Record<string, string[]> = {
  E210: ["<b>A3:J15</b> select करें।", "DATA › Sort & Filter › <b>Sort</b> → My data has headers ✔ → Sort by ▾: <b>Student Name</b> → Order ▾: <b>Z to A</b> → OK। <span class=\"alt\">या Student Name column की किसी cell पर click करके DATA › Z→A बटन</span>"],
  E231: ["<b>A1:J1</b> select करें → HOME › Alignment › <b>Merge & Center</b>।", "Selection रहते HOME › Font › Font box में <b>Cambria</b> लिखकर Enter → Font Size box में <b>18</b> → Enter → <b>Ctrl+B</b> (Bold)।", "HOME › Font › <b>Fill Color</b> (बाल्टी) ▾ → Standard Colors → <b>Light Green</b>।", "बाईं ओर row number <b>1</b> पर click → HOME › Cells › <b>Format ▾ → Row Height…</b> → <b>30</b> → OK।"],
  E232: ["<b>A3:J16</b> select → HOME › Font › <b>Borders ▾ → All Borders</b>।", "<b>A3:J3</b> select → HOME › Alignment › <b>Center</b> → फिर <b>Wrap Text</b>।", "<b>F4:H16</b> select → <b>Ctrl+1</b> → Number tab → Category: <b>Accounting</b> → Decimal places: <b>0</b> → Symbol ▾: <b>₹ English (India)</b> → OK।"],
  E233: ["PAGE LAYOUT › Page Setup › <b>Orientation ▾ → Landscape</b>।", "PAGE LAYOUT › <b>Size ▾ → A4</b>।", "PAGE LAYOUT › <b>Margins ▾ → Narrow</b>।", "PAGE LAYOUT › <b>Print Titles</b> → Rows to repeat at top box में <b>$3:$3</b> (या box में click करके row 3 के number पर click) → OK।", "INSERT › Text › <b>Header & Footer</b> → HEADER & FOOTER TOOLS › DESIGN › <b>Go to Footer</b> → footer के <b>बीच वाले box</b> में click → DESIGN › <b>Page Number</b> (&[Page] लिखा आएगा) → sheet में किसी cell पर click।"],
  E234: ["<b>H4:H15</b> select → HOME › Conditional Formatting ▾ › Highlight Cells Rules › <b>Greater Than…</b> → बाएँ box में <b>5000</b> → with ▾: <b>Light Red Fill with Dark Red Text</b> → OK।", "<b>I4:I15</b> select → Conditional Formatting ▾ › <b>Data Bars</b> › Gradient Fill › <b>Blue Data Bar</b>।", "<b>C4:C15</b> select → DATA › Data Tools › <b>Data Validation</b> → Settings tab → Allow ▾: <b>List</b> → Source box: <b>LDC,Steno,Typing</b> (comma से, बिना space) → OK।"],
  E235: ["नीचे <b>Sheet1</b> tab पर double-click → <b>Fee 2026</b> लिखें → Enter।", "उसी tab पर right-click → <b>Tab Color ▸</b> → Standard Colors → <b>Dark Blue</b>।", "<b>B4</b> cell पर click → VIEW › Window › <b>Freeze Panes ▾ → Freeze Panes</b>।", "VIEW › <b>Zoom</b> → Custom box में <b>90</b> → OK।"],
  E236: ["<b>A3:J3</b> select → HOME › Font › <b>Fill Color ▾ → Dark Blue</b>।", "Selection रहते <b>Font Color ▾</b> → Theme Colors की पहली line → <b>White</b>।", "<b>A16:J16</b> select → HOME › Font › <b>Borders ▾ → Top and Double Bottom Border</b>।"],
  E237: ["<b>E4:E15</b> select → HOME › Number › Number Format box ▾ → <b>Long Date</b> (जैसे Monday, January 5, 2026)।", "<b>I4:I15</b> select → HOME › Number › <b>%</b> (Percent Style) → <b>Increase Decimal</b> एक बार (जैसे 75.0%)।", "ऊपर column letter <b>E</b> पर click → HOME › Cells › <b>Format ▾ → AutoFit Column Width</b> (या E और F के बीच की line पर double-click)।"],
  E238: ["<b>A3:J15</b> select → DATA › <b>Sort</b> → My data has headers ✔ → Sort by ▾: <b>Course</b> → Order: <b>A to Z</b> → OK।", "Selection रहते DATA › <b>Filter</b> → Result (J3) के ▾ पर click → <b>(Select All)</b> ✘ → सिर्फ़ <b>Pass</b> ✔ → OK।"],
  E239: ["<b>A18:J18</b> select → HOME › Alignment › <b>Merge & Center</b>।", "Font Size box में <b>9</b> → Enter (Italic जैसा है वैसा रहे — Ctrl+I न दबाएँ)।", "HOME › Font › <b>Fill Color ▾ → No Fill</b>।"],
  E240: ["<b>B4:B15</b> select → HOME › Alignment › <b>Increase Indent</b> एक बार।", "Selection रहते Font box में <b>Arial</b> → Enter → Font Size <b>12</b> → Enter।", "<b>C4:D15</b> select → HOME › Alignment › <b>Center</b>।"],
  E241: ["<b>A3:J15</b> select → DATA › Data Tools › <b>Remove Duplicates</b> → सब columns ✔ → OK (1 duplicate row हटेगी)।", "<b>L3:M6</b> select → INSERT › Charts › <b>Column ▾ → Clustered Column</b> → chart के ‘Chart Title’ पर click → text हटाकर <b>Courses</b> लिखें।", "<b>A1:J16</b> select → PAGE LAYOUT › <b>Print Area ▾ → Set Print Area</b>।"],
  E242: ["<b>G4:G15</b> select → HOME › Conditional Formatting ▾ › Top/Bottom Rules › <b>Top 10 Items…</b> → 10 की जगह <b>3</b> → with ▾: <b>Green Fill with Dark Green Text</b> → OK।", "वही <b>G4:G15</b> रहते → Conditional Formatting ▾ › Top/Bottom Rules › <b>Bottom 10 Items…</b> → <b>3</b> → with ▾: <b>Light Red Fill with Dark Red Text</b> → OK।", "<b>A16:J16</b> select → <b>Ctrl+B</b>।"],
  E243: ["Column letter <b>B</b> पर click → HOME › Cells › <b>Format ▾ → Column Width…</b> → <b>22</b> → OK।", "Column letter <b>E</b> पर click → Format ▾ → Column Width… → <b>15</b> → OK।", "Row number <b>3</b> पर click → Format ▾ → <b>Row Height…</b> → <b>25</b> → OK।", "<b>A3:J3</b> select → HOME › Alignment › <b>Middle Align</b>।"],
  E244: ["PAGE LAYOUT › Page Setup group के कोने का <b>↘</b> → <b>Header/Footer</b> tab → <b>Custom Header…</b>", "<b>Left section</b> में <b>Samradhi Classes</b> लिखें → <b>Right section</b> में click → ऊपर <b>Insert Date</b> (📅) icon → OK।", "उसी tab में <b>Footer ▾</b> → <b>Page 1 of ?</b> (यह बीच में आता है)।", "<b>Margins</b> tab → Center on page: <b>Horizontally ✔</b> → OK।"],
  E245: ["Column letter <b>I</b> पर right-click → <b>Hide</b> (या Ctrl+0)।", "VIEW › Show › <b>Gridlines ✘</b>।", "<b>A1</b> पर click → HOME › Font › <b>Font Color ▾ → Dark Red</b> → Font Size box में <b>14</b> → Enter।"],
  E246: ["HOME › Cells › <b>Format ▾ → Tab Color ▸ → Red</b> (या sheet tab पर right-click → Tab Color)।", "<b>G4:G15</b> select → Format ▾ → <b>Lock Cell</b> पर click (lock हट जाएगा; Ctrl+1 → Protection → Locked ✘ भी चलेगा)।", "Format ▾ → <b>Protect Sheet…</b> (या REVIEW › Protect Sheet) → password खाली → OK। Protect के बाद कुछ और न बदलें।"],
  E247: ["<b>H4:H16</b> select → HOME › Number › <b>Comma Style</b> → <b>Decrease Decimal</b> दो बार (0 decimal)।", "<b>F16:H16</b> select → <b>Ctrl+B</b> → <b>Fill Color ▾ → Yellow</b>।"],
  E248: ["<b>J4:J15</b> select → Conditional Formatting ▾ › Highlight Cells Rules › <b>Text that Contains…</b> → <b>Fail</b> → with ▾: <b>Light Red Fill with Dark Red Text</b> → OK।", "<b>B7</b> पर click → REVIEW › <b>New Comment</b> → नाम वाली line हटाकर <b>Fee pending</b> लिखें → बाहर click। यही <b>B11</b> पर करें।", "<b>A1</b> पर click → <b>Ctrl+B</b>।"],
  E249: ["<b>A3:J15</b> select → HOME › Styles › <b>Format as Table ▾</b> → Medium में <b>Table Style Medium 7</b> → My table has headers ✔ → OK।", "VIEW › <b>Freeze Panes ▾ → Freeze Top Row</b>।", "PAGE LAYOUT › Scale to Fit › <b>Width ▾ → 1 page</b>।"],
  E250: ["<b>A1</b> पर click → HOME › Styles › <b>Cell Styles ▾</b> → Titles and Headings → <b>Title</b>।", "<b>A19</b> पर click → INSERT › <b>Hyperlink</b> → Address: <b>https://sctyping.com</b> → OK।", "A19 पर ही <b>Ctrl+I</b> (Italic)।"],
};

export type DetailedAnswer = { steps: string[]; notes: string[] };

/** Numbered steps from a hint (or the given hand-written steps), plus where each named button is (once each). Word
 *  Practice uses it too, with its own list of places. */
export function answerFromHint(hint: string, places: Place[], written?: string[]): DetailedAnswer {
  const steps = written ?? stepsFromParts(splitHint(hint));
  // Where-is-it notes come from the hint's own words (and the hand-written steps), not from the sentences made above.
  const text = `${hint} → ${(written ?? []).join(" → ").replace(/<[^>]+>/g, "")}`;
  const notes: string[] = [];
  for (const [pattern, note] of places) if (pattern.test(text) && !notes.includes(note)) notes.push(note);
  return { steps, notes: notes.slice(0, 4) };
}

/** The full answer of an Excel Formatting task. */
export function detailedAnswer(task: Pick<ExcelFormattingTask, "id" | "hint">): DetailedAnswer {
  return answerFromHint(task.hint, PLACES, COMBO[task.id]);
}

/** Plain text of the answer (no HTML), for places that show text only. */
export const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

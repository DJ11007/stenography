# SAMRADHI CLASSES — MS Word 2013 Efficiency Booklet (DRAFT for owner's review)

Typing · Stenography · Efficiency (Word & Excel) · SCTyping App
हिंदी में आसान समझ + Exam वाले examples · RSSB LDC / Junior Assistant · Efficiency Test

> **Draft notes for the owner (not printed):**
> - Same plan as the Excel Formula Sheet: one booklet (PDF) + website practice. Practice = (1) **hands-on tasks** in our
>   Word 2013 editor, checked automatically, hint after a mistake, answer after 2 tries; (2) a short **MCQ quiz** per section.
> - ✋ = hands-on task possible in our editor (checked automatically). 📖 = theory / MCQ only (our editor does not have it yet,
>   or it needs a picture/shape, which the exam does not ask).
> - Only Word 2013 names and behaviour. No picture / shape / SmartArt / chart questions.
> - Please mark anything to add, remove or change. After your OK: PDF booklet + website practice.
> - **Gaps found in our Word editor while writing this (to fix before the practice goes live):**
>   1. Table Formula supports only SUM / AVERAGE / COUNT / MAX / MIN / PRODUCT with ABOVE / BELOW / LEFT / RIGHT.
>      Word 2013 also takes cell addresses (`=C2+D2`, `=SUM(C2:D2)`), the other 12 functions (ABS, IF, ROUND, MOD, INT…)
>      and Number format — tasks 40 and 42 need these.
>   2. VIEW tab names are not Word 2013's: "Full Screen Reading" → **Read Mode**, "Document Map" → **Navigation Pane**,
>      "Two Pages" → **Multiple Pages**; Zoom dialog and Page Width are missing from the VIEW ribbon.
>   3. `=SUM(LEFT)` row: please check once in real Word 2013 that Roll No 101 gets added (our editor adds it: 238).

---

## विषय-सूची

0. Word की बुनियादी बातें, selection shortcuts, Sample Document
1. HOME tab — Clipboard, Font, Paragraph, Styles, Editing
2. INSERT tab — Pages, Tables, Links, Header & Footer, Text, Symbols
3. DESIGN tab — Watermark, Page Color, Page Borders
4. PAGE LAYOUT tab — Margins, Orientation, Size, Columns, Breaks, Line Numbers, Indent, Spacing
5. TABLE TOOLS — DESIGN
6. TABLE TOOLS — LAYOUT (Rows & Columns, Merge, Cell Size, Alignment, Data, **Formula**)
7. VIEW tab — Views, Show, Zoom
8. Shortcuts (एक page पर सब)
9. Exam में होने वाली आम गलतियाँ
10. Practice Questions + Answer Key (timed test, exam की तरह)

**Exam Tip — Word version:** RSSB LDC exam में MS Word 2013 होता है। इस booklet में सारे नाम Word 2013 वाले हैं
(जैसे VIEW में **Read Mode**, **Navigation Pane**, **Multiple Pages**)। Word 2016/365 में कुछ नाम बदल गए हैं
(PAGE LAYOUT → LAYOUT) — exam में 2013 वाले नाम ही दिखेंगे।

---

## 0. बुनियादी बातें

**Word 2013 की screen:** Title bar → Quick Access Toolbar (Save, Undo, Redo) → Ribbon (tabs: FILE, HOME, INSERT,
DESIGN, PAGE LAYOUT, REFERENCES, MAILINGS, REVIEW, VIEW) → हर tab में **groups** → हर group में **commands**।
Group के कोने का छोटा तीर (↘) = **dialog box launcher** — पूरा dialog खोलता है।

**Contextual tabs:** Table के अंदर click करते ही **TABLE TOOLS** (DESIGN + LAYOUT) आते हैं; Header/Footer में
**HEADER & FOOTER TOOLS – DESIGN** आता है। बाहर click करते ही ये छुप जाते हैं।

**Selection — exam में सबसे ज़रूरी:** पहले select करें, फिर command दें।

| कैसे | क्या select होगा |
|---|---|
| Word पर double-click | एक शब्द |
| Ctrl + click | पूरा sentence |
| Paragraph में triple-click | पूरा paragraph |
| Left margin में एक click | एक line |
| Left margin में double-click | पूरा paragraph |
| Left margin में triple-click / Ctrl+A | पूरा document |
| Shift + → / ← / ↑ / ↓ | अक्षर / line बढ़ाते हुए |
| Ctrl + Shift + → | शब्द-दर-शब्द |
| Shift + End / Shift + Home | cursor से line के अंत / शुरू तक |
| Alt + drag | खड़ा (vertical) block |

**हमारा Sample Document (इस पूरी booklet के examples इसी पर हैं):**

```
NOTICE
Annual Sports Day 2026
All students are informed that the annual sports day will be held on 15 January 2026 in the school ground.
Students who want to take part must give their names to the class teacher before 5 January 2026.
The programme will start at 9 am. Parents are also invited.
Events: race, long jump, kho-kho, kabaddi, chess
Principal
```

| Roll No | Name | Hindi | English | Total |
|---|---|---|---|---|
| 101 | Rahul Sharma | 72 | 65 | |
| 102 | Priya Meena | 85 | 91 | |
| 103 | Amit Kumar | 38 | 55 | |
| 104 | Neha Gupta | 64 | 47 | |
| Total | | | | |

(Table के नाम और marks Excel booklet वाले ही हैं — दोनों booklets साथ में पढ़ी जा सकें।)

---

## 1. HOME tab

### Clipboard
| Command | Shortcut | क्या करता है | |
|---|---|---|---|
| Paste | Ctrl+V | Copy/Cut किया हुआ लगाता है। Paste Options: Keep Source Formatting, Merge Formatting, Keep Text Only | ✋ |
| Cut | Ctrl+X | हटाकर clipboard में | ✋ |
| Copy | Ctrl+C | Clipboard में copy | ✋ |
| Format Painter | Ctrl+Shift+C / Ctrl+Shift+V | एक जगह की formatting दूसरी जगह। **Double-click** = कई जगह लगाने तक चालू, Esc से बंद | ✋ |

### Font (dialog: Ctrl+D)
| Command | Shortcut | ध्यान दें | |
|---|---|---|---|
| Font name | Ctrl+Shift+F | Default: Calibri (Body), 11 | ✋ |
| Font size | Ctrl+Shift+P | Box में 1 से 1638 तक कोई भी size (आधा भी: 10.5) | ✋ |
| Grow / Shrink Font | Ctrl+Shift+> / Ctrl+Shift+< | List के अगले/पिछले size पर। Ctrl+] / Ctrl+[ = 1 point | ✋ |
| Change Case | Shift+F3 | 5 options: Sentence case. · lowercase · UPPERCASE · Capitalize Each Word · tOGGLE cASE | ✋ |
| Clear All Formatting | Ctrl+Space (अक्षर की) | Font की formatting हटाता है | ✋ |
| Bold / Italic / Underline | Ctrl+B / I / U | Underline के तीर से: Double, Thick, Dotted, Dashed, Wave… + Underline Color | ✋ |
| Double underline | Ctrl+Shift+D | | ✋ |
| Words only underline | Ctrl+Shift+W | Spaces के नीचे line नहीं | ✋ |
| Strikethrough | — | शब्द के बीच से line | ✋ |
| Double strikethrough | Font dialog (Ctrl+D) → Effects | Ribbon पर button नहीं — dialog से | ✋ |
| Subscript / Superscript | Ctrl+= / Ctrl+Shift+= | H₂O, x² | ✋ |
| Text Highlight Color | — | Default पीला; marker जैसा | ✋ |
| Font Color | — | Default Automatic (काला) | ✋ |
| Text Effects | — | Outline, Shadow, Reflection, Glow | 📖 |

### Paragraph (dialog: Paragraph group का ↘)
| Command | Shortcut | ध्यान दें | |
|---|---|---|---|
| Bullets / Numbering / Multilevel List | — | Numbering में 1. 2. 3. · a) b) · i. ii. · I. II. | ✋ |
| Decrease / Increase Indent | Ctrl+Shift+M / Ctrl+M | हर click = 0.5" | ✋ |
| Sort | — | Paragraphs को A→Z / Z→A; Text, Number, Date | ✋ |
| Show/Hide ¶ | Ctrl+Shift+8 | Space (·), Enter (¶), Tab (→) दिखाता है — print नहीं होते | ✋ |
| Align Left / Center / Right / Justify | Ctrl+L / E / R / J | Justify = दोनों तरफ़ सीधा | ✋ |
| Line and Paragraph Spacing | Ctrl+1 / Ctrl+5 / Ctrl+2 | 1.0, 1.15, 1.5, 2.0, 2.5, 3.0; Add Space Before/After Paragraph | ✋ |
| Shading | — | Paragraph के पीछे रंग | ✋ |
| Borders | — | Bottom, Top, Left, Right, All, Outside, Inside… ; Borders and Shading dialog | ✋ |

**Line spacing vs Paragraph spacing:** Line spacing = एक paragraph की lines के बीच; Spacing Before/After =
paragraphs के बीच (pt में, जैसे 6 pt, 12 pt)।

### Styles 📖
Normal, No Spacing, Heading 1 (Ctrl+Alt+1), Heading 2 (Ctrl+Alt+2), Title, Subtitle… Styles Pane: Ctrl+Alt+Shift+S।
Heading styles लगाने पर ही **Navigation Pane** में headings दिखती हैं।

### Editing
| Command | Shortcut | ध्यान दें | |
|---|---|---|---|
| Find | Ctrl+F | Word 2013 में **Navigation Pane** खुलता है | ✋ |
| Advanced Find / Go To | Ctrl+G (Go To) | Page, Line, Bookmark पर जाएँ | 📖 |
| Replace | Ctrl+H | Find what / Replace with · Replace · **Replace All** · More >> (Match case, Find whole words only) | ✋ |
| Select | Ctrl+A | Select All, Select Objects, Select Text with Similar Formatting | ✋ |

---

## 2. INSERT tab

| Group | Command | Shortcut | ध्यान दें | |
|---|---|---|---|---|
| Pages | Cover Page | — | Built-in designs (Austin, Banded, Facet, Ion…); हमेशा पहले page पर लगता है | ✋ |
| Pages | Blank Page | — | Cursor की जगह एक पूरा खाली page | ✋ |
| Pages | Page Break | **Ctrl+Enter** | Cursor के बाद का text अगले page पर | ✋ |
| Tables | Table | — | Grid से अधिकतम **10 × 8** (10 columns, 8 rows); बड़ी table → Insert Table… | ✋ |
| Tables | Insert Table… | — | Number of columns / rows, AutoFit behavior | ✋ |
| Tables | Draw Table, Convert Text to Table, Excel Spreadsheet, Quick Tables | — | | 📖 |
| Links | Hyperlink | **Ctrl+K** | Text to display + Address | ✋ |
| Links | Bookmark | Ctrl+Shift+F5 | नाम अक्षर से शुरू, space नहीं (Sports_Day) | ✋ |
| Links | Cross-reference | — | Bookmark / Heading की ओर link | ✋ |
| Comments | Comment | Ctrl+Alt+M | | 📖 |
| Header & Footer | Header / Footer | — | हर page के ऊपर/नीचे; double-click से खोलें/बंद करें | ✋ |
| Header & Footer | Page Number | — | Top of Page, Bottom of Page, Page Margins, Current Position; Format Page Numbers (1,2,3 · i,ii · A,B; Start at) | ✋ |
| Text | Drop Cap | — | **Dropped** / **In margin**; Options: Lines to drop (default 3), Distance from text | ✋ |
| Text | Date & Time | Alt+Shift+D | Available formats; **Update automatically** ✔ हो तो field | ✋ |
| Text | Text Box, Quick Parts, WordArt, Signature Line, Object | — | | 📖 |
| Symbols | Symbol | — | Symbol → More Symbols (Font: Symbol / Wingdings); ©, ®, ™, ₹, ° | ✋ |
| Symbols | Equation | Alt+= | | 📖 |

(Pictures, Online Pictures, Shapes, SmartArt, Chart, Screenshot — exam में computer से picture नहीं माँगते, इसलिए इस booklet में नहीं।)

---

## 3. DESIGN tab

| Command | ध्यान दें | |
|---|---|---|
| Watermark | CONFIDENTIAL, DO NOT COPY, DRAFT, SAMPLE, ASAP, URGENT; **Custom Watermark**: Text, Font, Size, Color, Semitransparent, **Diagonal / Horizontal**; Remove Watermark | ✋ |
| Page Color | पूरे page का background रंग (print में default नहीं छपता) | ✋ |
| Page Borders | Borders and Shading → **Page Border** tab: Setting (Box, Shadow, 3-D, Custom), Style, Color, Width, **Art**, Apply to (Whole document / This section) | ✋ |
| Themes, Style Set, Colors, Fonts, Paragraph Spacing, Effects | पूरे document का look | 📖 |

**ध्यान दें:** Word 2013 में Watermark, Page Color, Page Borders **DESIGN** tab में हैं (Word 2010 में PAGE LAYOUT में थे)।
Paragraph border = HOME → Borders; **Page** border = DESIGN → Page Borders।

---

## 4. PAGE LAYOUT tab

| Command | Options | |
|---|---|---|
| Margins | Normal (1" सब तरफ़) · Narrow (0.5") · Moderate (1" ऊपर-नीचे, 0.75" दाएँ-बाएँ) · Wide (1" ऊपर-नीचे, 2" दाएँ-बाएँ) · Mirrored · Office 2003 Default (1"/1.25") · **Custom Margins…** | ✋ |
| Orientation | Portrait (खड़ा) / Landscape (आड़ा) | ✋ |
| Size | Letter (8.5" × 11", default) · **A4 (8.27" × 11.69")** · Legal… · More Paper Sizes | ✋ |
| Columns | One, Two, Three, Left, Right · More Columns: Number, Width, Spacing, **Line between** | ✋ |
| Breaks | Page Breaks: Page, Column, Text Wrapping · Section Breaks: **Next Page**, Continuous, Even Page, Odd Page | ✋ (Page, Next Page) |
| Line Numbers | None, Continuous, Restart Each Page, Restart Each Section, Suppress for Current Paragraph | ✋ |
| Hyphenation | None / Automatic / Manual | 📖 |
| Paragraph: Indent Left/Right, Spacing Before/After | Ribbon पर सीधे number डालें | ✋ (HOME के Paragraph dialog से) |

**Tip:** सिर्फ़ एक paragraph को 2 columns में: पहले paragraph select करें, फिर Columns → Two (Word अपने आप
Continuous section breaks लगा देता है)।

---

## 5. TABLE TOOLS — DESIGN

| Group | Command | ध्यान दें | |
|---|---|---|---|
| Table Style Options | Header Row, Total Row, Banded Rows, First Column, Last Column, Banded Columns | ✔ / ✘ | ✋ |
| Table Styles | Gallery (Plain Tables, Grid Tables, List Tables); Modify / Clear | ✋ |
| Table Styles | Shading | Cell/selection का background | ✋ |
| Borders | Border Styles, Line Style, Line Weight (¼ – 6 pt), Pen Color | ✋ |
| Borders | Borders: Bottom, Top, Left, Right, No Border, All, Outside, Inside, Inside Horizontal, Inside Vertical, Diagonal Down, Diagonal Up | ✋ |
| Borders | Border Painter | 📖 |

---

## 6. TABLE TOOLS — LAYOUT

| Group | Command | ध्यान दें | |
|---|---|---|---|
| Table | Select (Cell, Column, Row, Table), View Gridlines, Properties | | ✋ |
| Rows & Columns | Delete (Cells, Columns, Rows, Table) · Insert Above / Below / Left / Right | आख़िरी cell में **Tab** = नई row | ✋ |
| Merge | Merge Cells · Split Cells (columns, rows) · Split Table | | ✋ |
| Cell Size | AutoFit: Contents / Window / Fixed Column Width · Height · Width · Distribute Rows · Distribute Columns | | ✋ |
| Alignment | 9 buttons (Top/Center/Bottom × Left/Center/Right) · Text Direction · Cell Margins | | ✋ |
| Data | Sort · Repeat Header Rows · Convert to Text · **Formula** | | ✋ |

### Formula (fx) — Table में हिसाब
Table के cell में click → LAYOUT → Data → **Formula**। Dialog: Formula box (= से शुरू), Number format, Paste function, Paste bookmark।

- Word अपने-आप सुझाता है: ऊपर numbers हों तो `=SUM(ABOVE)`, वरना बाएँ हों तो `=SUM(LEFT)`।
- Position words: **ABOVE, BELOW, LEFT, RIGHT**। Cell address Excel जैसे: column A, B, C… row 1, 2, 3…
- Paste function के 18 functions: ABS, AND, AVERAGE, COUNT, DEFINED, FALSE, IF, INT, MAX, MIN, MOD, NOT, OR, PRODUCT, ROUND, SIGN, SUM, TRUE।
- Number format: `0`, `0.00`, `#,##0`, `#,##0.00`, `0%`; ₹ के लिए `₹#,##0.00`।

| Sample table में कहाँ | Formula | Result |
|---|---|---|
| Rahul का Total (E2), गलत तरीका | `=SUM(LEFT)` | **238** — Roll No 101 भी जुड़ गया! |
| Rahul का Total, सही तरीका | `=SUM(C2:D2)` या `=C2+D2` | 137 |
| Hindi का कुल (C6) | `=SUM(ABOVE)` | 259 |
| English का औसत | `=AVERAGE(D2:D5)` | 64.5 |
| सबसे ज़्यादा Hindi | `=MAX(C2:C5)` | 85 |
| Hindi − English का अंतर (Neha), हमेशा positive | `=ABS(C5-D5)` | 17 |
| Pass/Fail (Amit, Hindi 40 से कम) | `=IF(C4>=40,1,0)` | 0 (Word का IF सिर्फ़ numbers लौटाता है) |

**ध्यान दें:** Result एक **field** है — numbers बदलने पर अपने-आप नहीं बदलता। Result select करके **F9** (पूरी table select करके
F9 = सब update)। **Alt+F9** = सब field codes दिखाएँ/छुपाएँ, **Shift+F9** = सिर्फ़ चुना field।

---

## 7. VIEW tab

| Group | Command | ध्यान दें | |
|---|---|---|---|
| Views | **Read Mode** · Print Layout (default) · Web Layout · Outline · Draft | Read Mode में typing नहीं होती; Esc से बाहर | ✋ |
| Show | Ruler · Gridlines · **Navigation Pane** | ✔ / ✘ | ✋ |
| Zoom | Zoom (dialog) · 100% · One Page · **Multiple Pages** · Page Width | Ctrl + mouse wheel भी | ✋ |
| Window | New Window, Arrange All, Split, View Side by Side, Switch Windows | | 📖 |
| Macros | | | 📖 |

---

## 8. Shortcuts — एक नज़र में

Ctrl+N new · Ctrl+O open · Ctrl+S save · F12 Save As · Ctrl+P print · Ctrl+Z undo · Ctrl+Y redo ·
Ctrl+B/I/U · Ctrl+Shift+D double underline · Ctrl+= sub · Ctrl+Shift+= super · Shift+F3 case · Ctrl+D font dialog ·
Ctrl+Shift+> / < size · Ctrl+L/E/R/J align · Ctrl+1/5/2 spacing · Ctrl+M / Ctrl+Shift+M indent · Ctrl+T hanging indent ·
Ctrl+Shift+8 ¶ · Ctrl+F find · Ctrl+H replace · Ctrl+G go to · Ctrl+A select all · Ctrl+K hyperlink · Ctrl+Enter page break ·
Ctrl+Shift+Enter column break · Alt+Shift+D date · Alt+Shift+T time · Ctrl+Alt+1/2/3 heading · Ctrl+Space clear char format ·
Ctrl+Q clear paragraph format · F9 update field · Alt+F9 field codes · F7 spelling · Shift+F7 thesaurus · Ctrl+Home / End document शुरू / अंत।

---

## 9. Exam में आम गलतियाँ

1. Select किए बिना command → सिर्फ़ cursor वाले शब्द/paragraph पर लगता है।
2. Paragraph border (HOME) की जगह Page Border (DESIGN) या उल्टा।
3. Watermark Horizontal माँगा, Diagonal (default) छोड़ दिया।
4. Margins "Narrow" माँगा, Custom में 0.5 हर तरफ़ नहीं डाला।
5. Table formula में `=SUM(LEFT)` से Roll No भी जुड़ गया।
6. Numbers बदलने के बाद F9 नहीं दबाया — पुराना total।
7. Line spacing 1.5 की जगह Spacing After 1.5 pt डाल दिया।
8. Size A4 नहीं किया (default Letter रहता है)।
9. Change Case में "Capitalize Each Word" की जगह "Sentence case"।
10. सवाल में जितना कहा उससे ज़्यादा बदल दिया (दूसरे paragraph की formatting भी) — marks कटते हैं।

---

## 10. Practice (website पर भी)

### A. Hands-on tasks (Sample Document पर, हमारे Word editor में — अपने-आप check)

HOME
1. "NOTICE" को Bold, Font size 20, Center करें।
2. "Annual Sports Day 2026" को UPPERCASE करें (Change Case)।
3. पहले paragraph (All students…) को Justify करें, line spacing 1.5।
4. "15 January 2026" पर Double underline।
5. "Parents are also invited." पर Strikethrough।
6. "Events: …" वाली line की items को Bullets में बदलें (हर event अलग line, ● bullet)।
7. पूरे document का font Times New Roman, size 12 (heading छोड़कर)।
8. "Principal" को Right align, Italic।
9. "NOTICE" की formatting Format Painter से "Principal" पर लगाएँ।
10. दूसरे paragraph पर Bottom border और हल्की पीली shading।
11. "9 am" में "am" को Superscript।
12. पूरे document में "students" को "pupils" से Replace All।
13. पहले paragraph में Spacing After 12 pt।
14. "Annual Sports Day 2026" पर Yellow highlight, font color Red।

INSERT
15. "Principal" से पहले Page Break।
16. Header में "Samradhi Public School", Footer में page number Bottom of Page — Plain Number 2 (center)।
17. पहले paragraph के पहले अक्षर पर Drop Cap — Dropped, 2 lines।
18. "Principal" के बाद आज की Date (dd-mm-yyyy वाला format)।
19. "sctyping.com" लिखकर उस पर Hyperlink https://sctyping.com।
20. "Annual Sports Day 2026" पर Bookmark "SportsDay"।
21. "NOTICE" के बाद © symbol।
22. Cover Page लगाएँ (कोई भी built-in)।
23. Document के अंत में 3 columns × 4 rows की table।

DESIGN
24. Watermark "CONFIDENTIAL" — Horizontal।
25. Custom Watermark "SAMRADHI", Red, Diagonal।
26. Page Color: Light Green।
27. Page Border: Box, Double line, 3 pt।

PAGE LAYOUT
28. Margins: Narrow।
29. Custom margins: Top 1", Bottom 1", Left 1.5", Right 1"।
30. Orientation: Landscape।
31. Size: A4।
32. दूसरे paragraph को Two columns, Line between के साथ।
33. Line Numbers: Restart Each Page।
34. "Events" से पहले Section Break (Next Page)।

TABLE TOOLS
35. Table पर style "Grid Table 4 – Accent 1"; Banded Rows ✘।
36. Header row (Roll No… Total) को Repeat Header Rows।
37. Neha Gupta (row 5) के नीचे नई row: 105, Suresh Bairwa, 91, 88।
38. "Roll No" column delete करें।
39. आख़िरी row "Total" के पहले दो cells Merge करें।
40. Total column में हर student का Total — Formula से (`=SUM(C2:D2)` …)।
41. आख़िरी row में Hindi और English का कुल — `=SUM(ABOVE)`।
42. English का औसत, format 0.00।
43. Table को Name के हिसाब से A→Z Sort (header row छोड़कर)।
44. पूरी table के cells: Align Center (बीच में)।
45. Table: AutoFit Contents, फिर Distribute Columns।
46. Header row की height 0.5", shading Dark Blue, font White।
47. Table के सारे borders 1½ pt, Inside borders हटाएँ।
48. Table को Convert to Text (Tabs से)।

VIEW
49. Read Mode में खोलें और वापस Print Layout।
50. Ruler और Navigation Pane चालू करें; Zoom 150%।

### B. MCQ quiz (हर section के बाद 5–8 सवाल — कुछ examples)

1. Word 2013 में Watermark किस tab में है? (a) PAGE LAYOUT (b) **DESIGN** (c) INSERT (d) VIEW
2. Page Break का shortcut? (a) Shift+Enter (b) **Ctrl+Enter** (c) Alt+Enter (d) Ctrl+Shift+Enter
3. Change Case का shortcut? (a) **Shift+F3** (b) Ctrl+F3 (c) Alt+F3 (d) F3
4. Grid से insert होने वाली सबसे बड़ी table? (a) 8 × 10 (b) **10 × 8** (c) 10 × 10 (d) 12 × 8
5. Table formula update करने की key? (a) F5 (b) F7 (c) **F9** (d) F12
6. "Narrow" margin कितना है? (a) 1" (b) 0.75" (c) **0.5"** (d) 0.25"
7. A4 size? (a) 8.5" × 11" (b) **8.27" × 11.69"** (c) 8.5" × 14" (d) 7.25" × 10.5"
8. Justify का shortcut? (a) **Ctrl+J** (b) Ctrl+Shift+J (c) Ctrl+E (d) Ctrl+R
9. Double underline? (a) Ctrl+U (b) Ctrl+Shift+U (c) **Ctrl+Shift+D** (d) Ctrl+D
10. Navigation Pane किस tab से? (a) HOME (b) **VIEW** (c) REVIEW (d) DESIGN
11. Repeat Header Rows कहाँ है? (a) TABLE TOOLS DESIGN (b) **TABLE TOOLS LAYOUT → Data** (c) INSERT (d) HOME
12. Drop Cap में default lines to drop? (a) 2 (b) **3** (c) 4 (d) 5
13. Subscript? (a) **Ctrl+=** (b) Ctrl+Shift+= (c) Ctrl+- (d) Alt+=
14. Line spacing 1.5 का shortcut? (a) Ctrl+1 (b) **Ctrl+5** (c) Ctrl+2 (d) Ctrl+15
15. Word table formula में "Paste function" में कौन नहीं है? (a) ROUND (b) MOD (c) **VLOOKUP** (d) SIGN

### C. Practice Test (timed, exam की तरह — 15 सवाल, 15 मिनट)
Sample Document की fresh copy पर ऊपर के tasks में से हर tab के 2-3 मिले-जुले सवाल; अंत में marks + "क्यों कटे"।

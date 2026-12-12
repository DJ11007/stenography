# Excel Formatting — more questions (draft for approval, 12 Dec 2026)

The existing 55 tasks (E01–E55) stay as they are. This plan adds **175 new tasks (E56–E230)**, for **230 in all**.
They cover every button on every tab and every option of the big dialogs that our Excel 2013 editor has and that
✓ Check can read from the saved sheet.

Question ideas come from exam-style Excel practice: RSMSSB/CPCT-type multi-instruction questions, Excel 2013
exercise books (Format Cells dialog, cell styles, conditional formatting, print setup), and the Microsoft Excel 2013
exam skill list (format cells and ranges, tables, print settings). The questions are written fresh, not copied.

## Five kinds of question (new)

| Mark | Kind | Example |
|---|---|---|
| **[O]** | One option: a single button or menu item | "B4:B15 पर Double Underline लगाएँ।" |
| **[D]** | Dialog option: a deeper setting inside a dialog box | "Page Setup › Sheet › Comments: At end of sheet" |
| **[S]** | Shortcut practice: same result, hint teaches the shortcut | "Ctrl+Shift+& से A3:J15 पर Outside Border" |
| **[C]** | Exam-style combo: 3–5 instructions in one question, like the real paper | "Title merge A1:J1, Cambria 18 Bold, Fill Light Green, Row height 30" |
| **[F]** | Fix the mistake: the sheet opens already formatted wrong; the student corrects it | "Fee columns को Text format में रखा गया है — Number (0 decimal) करें।" |

[F] questions open on their own copy of the sheet with the mistake already in it. Everything else opens on the same
Student Fee Record sheet as today.

## New tabs on the page (9 today → 16)

Font · Alignment · Number · Conditional Formatting · **Styles & Tables (new)** · Cells · **Clipboard (new)** ·
**Editing: Fill, Find, Go To (new)** · INSERT · PAGE LAYOUT · **Page Setup dialog (new)** · FORMULAS · DATA ·
REVIEW · **VIEW (new, split from Review)** · **Exam Combo (new)** · **Fix the Mistake (new)**

---

## HOME · Font (+16)

56. [O] B4:B15 पर Italic और Underline लगाएँ।
57. [O] A3:J3 heading पर Double Underline (Underline ▾ › Double Underline)।
58. [D] F16:H16 (Total) पर Single Accounting underline (Format Cells › Font › Underline)।
59. [D] A1 पर Double Accounting underline।
60. [O] B4:B15 का Font "Times New Roman", Size 12।
61. [O] A1 पर Increase Font Size दो बार (11 → 12 → 14)।
62. [O] A19 पर Decrease Font Size एक बार (11 → 10)।
63. [D] L1 में "Rank" लिखें और Superscript (Format Cells › Font › Effects)।
64. [D] M1 में "Code" लिखें और Subscript।
65. [D] A1 का Font Color More Colors › Custom: RGB 192, 0, 0।
66. [O] A3:J3 का Fill Color "Gold, Accent 4, Lighter 60%" (theme colour)।
67. [O] A18:C18 का Fill Color No Fill (yellow हटाना)।
68. [O] A16:J16 पर Top and Double Bottom Border।
69. [O] A3:J3 पर Thick Bottom Border।
70. [O] A3:J15 पर Outside Borders (Excel में shortcut Ctrl+Shift+& भी)।
71. [D] A3:J16 पर Format Cells › Border: Outline Double line, Inside thin।

## HOME · Alignment (+12)

72. [O] A3:J3 पर Top Align।
73. [O] A4:A15 (S.No) पर Align Left।
74. [O] F3:I3 पर Bottom Align + Align Right।
75. [O] A1:J1 पर Merge Across (row-wise merge)।
76. [O] L3:M3 पर Merge Cells (बिना Center)।
77. [F] A1:J1 merged है — Unmerge Cells करें।
78. [D] B4:B15 पर Indent 2 (Format Cells › Alignment › Indent)।
79. [D] A3:J3 पर Shrink to fit।
80. [O] A3 पर Orientation › Vertical Text।
81. [O] B3 पर Rotate Text Up (90°)।
82. [O] C3 पर Rotate Text Down (−90°)।
83. [D] D3 पर Text angle 30 degrees (Format Cells › Alignment › Degrees)।

## HOME · Number (+14)

84. [O] F4:G16 पर Number, 1000 Separator ✓, 0 decimal।
85. [D] F4:F16 पर Currency, Symbol $ English (United States), 2 decimal।
86. [D] G4:G16 पर Currency, Symbol €।
87. [D] H4:H16 पर Accounting, Symbol £, 0 decimal।
88. [O] E4:E15 पर Short Date।
89. [D] L3 में 10:30 लिखें और Time format।
90. [O] I4:I15 पर Fraction।
91. [O] F4:F15 पर Scientific।
92. [O] A4:A15 पर Text format।
93. [F] F4:G15 Currency में है — वापस General करें।
94. [O] I4:I15 पर Percent Style (0 decimal; Excel में Ctrl+Shift+%)।
95. [O] I4:I15 पर Percentage, Increase Decimal तीन बार (3 decimal)।
96. [O] F4:F16 पर Comma Style, फिर Decrease Decimal दो बार (0 decimal)।
97. [O] HOME › Accounting Number Format ▾ › $ English (United States) — G4:G16।

## HOME · Conditional Formatting (+16)

98. [O] Fee Paid (G4:G15) Less Than 5000 → Yellow Fill with Dark Yellow Text।
99. [O] Total Fee (F4:F15) Between 6000 और 12000 → Green Fill with Dark Green Text।
100. [O] Course (C4:C15) Equal To "Steno" → Light Red Fill।
101. [O] City (D4:D15) Text that Contains "pur" → Red Text।
102. [O] Student Name (B4:B15) Unique Values → Green Fill।
103. [O] Fee Paid Bottom 10 Items (3) → Light Red Fill with Dark Red Text।
104. [O] Balance Top 10% → Yellow Fill।
105. [O] Balance Bottom 10% → Green Fill।
106. [O] Fee Paid Above Average → Green Fill with Dark Green Text।
107. [O] Paid % Below Average → Red Text।
108. [O] Fee Paid पर Data Bars › Green।
109. [O] Balance पर Data Bars › Red (या Orange)।
110. [O] Paid % पर Color Scales › Red – Yellow – Green।
111. [O] Total Fee पर Color Scales › Green – White।
112. [O] Paid % पर Icon Sets › 3 Arrows; Fee Paid पर 3 Traffic Lights।
113. [F] H4:H15 पर गलत rule लगा है — Clear Rules from Selected Cells; दूसरे columns का rule बना रहे।

## Styles & Tables (new tab, +12)

114. [O] A1 पर Cell Style "Title"।
115. [O] A3:J3 पर Cell Style "Heading 2"।
116. [O] A16:J16 पर Cell Style "Total"।
117. [O] J4:J15 में Pass वाली cells पर "Good", Fail वाली पर "Bad" (Cell Styles)।
118. [O] A18 पर Cell Style "Note"; A19 पर "Explanatory Text"।
119. [O] F4:G15 पर "Input"; H4:H15 पर "Calculation"।
120. [O] L3:M6 पर "Neutral"; L3:M3 पर "Heading 4"।
121. [O] A3:J15 पर Format as Table › Table Style Medium 2।
122. [O] A3:J15 पर Format as Table › Table Style Light 9।
123. [O] A3:J15 पर Format as Table › Table Style Medium 7 (green)।
124. [O] L3:M6 पर INSERT › Table (header ✓)।
125. [F] Cell Style "Bad" गलत लगी है (B4:B15) — Normal style से हटाएँ।

## HOME · Cells (+14)

126. [O] Column H (Balance) से पहले नया column (Insert Sheet Columns)।
127. [O] Row 15 (दोहराई row) Delete Sheet Rows।
128. [D] A8:J8 पर Insert Cells › Shift cells down।
129. [D] K4:K15 पर Insert Cells › Shift cells right (L-M summary खिसके)।
130. [D] A15:J15 पर Delete Cells › Shift cells up।
131. [O] Rows 4–15 की Row Height 20।
132. [O] Row 1 पर AutoFit Row Height (title font 20 करने के बाद)।
133. [O] Columns F:I की Column Width 12।
134. [O] Rows 10–12 Hide।
135. [F] Column D hidden है — Unhide करें।
136. [O] Sheet Tab Color "Light Green" (theme/standard)।
137. [D] F4:G15 को Unlock (Format › Lock Cell हटाकर) और फिर Protect Sheet।
138. [D] H4:I15 पर Format Cells › Protection › Hidden ✓ और Protect Sheet (formula छिपे)।
139. [O] Sheet का नाम "Fees 2026"।

## Clipboard (new tab, +10)

140. [O] L3:M6 को Cut करके O3 पर Paste (move)।
141. [O] A3:J3 को Copy करके A22 पर Paste।
142. [O] H4:H15 को Copy → Paste Values उसी जगह (formula हटें, value रहें)।
143. [D] H4:H16 Copy → A22 पर Paste Special › Formulas।
144. [D] A3:J3 Copy → L10 पर Paste Special › Transpose।
145. [D] A3:J3 Copy → A22:J22 पर Paste Special › Formats।
146. [D] A3:J16 Copy → A22 पर Paste Special › All except borders।
147. [D] Column B Copy → Column L पर Paste Special › Column widths।
148. [D] K2 में 1.1 लिखें, Copy → F4:F15 पर Paste Special › Multiply (fees 10% बढ़ें)।
149. [O] Format Painter double-click से A3:J3 का format L3:M3 और A22:J22 पर।

## Editing: Fill, Find, Go To (new tab, +14)

150. [O] F16 हटाकर AutoSum से फिर total (=SUM(F4:F15))।
151. [S] K4 में =F4*10% लिखें और K4:K15 पर Fill Down (Ctrl+D)।
152. [S] F17 में =F16/12 लिखें, F17:H17 पर Fill Right (Ctrl+R)।
153. [D] A4:A15 हटाकर Fill › Series: Columns, Linear, Step 1, Stop 12।
154. [D] L8 में 1 लिखें, Series: Rows, Linear, Step 5, Stop 50।
155. [D] E20 में 01-01-2026, Series: Columns, Date, Month, Stop 01-12-2026।
156. [O] L3:M6 पर Clear Contents (format रहे)।
157. [F] कई cells पर comments हैं — Clear Comments।
158. [F] A19 पर hyperlink है — Clear Hyperlinks (text रहे)।
159. [D] Find & Replace: "Steno" → "Stenographer", Match entire cell contents ✓।
160. [D] Find & Replace: "ldc" → "LDC Clerk", Match case ✗ (case से फर्क नहीं)।
161. [D] Go To Special › Blanks — table की खाली cells पर Yellow fill।
162. [D] Go To Special › Formulas — सभी formula cells Bold।
163. [D] Go To Special › Constants — numbers वाली cells Blue font।

## INSERT (+10)

164. [O] L3:M6 से Bar Chart (Clustered Bar)।
165. [O] B3:B15 और G3:G15 से Line Chart, title "Fee Paid"।
166. [O] L3:M6 से Pie Chart, title "Students"।
167. [F] Column chart बना है — Change Chart Type से Pie करें।
168. [O] L3:M6 से Column Chart, फिर Chart Title "Course Wise"।
169. [O] A20 में Symbol © (INSERT › Symbol)।
170. [O] A21 में Symbol ₹ और फिर "500"।
171. [O] A19 पर Hyperlink "mailto:info@sctyping.com"।
172. [F] B7 पर comment "Old note" है — Edit Comment से "Fee due"।
173. [F] B7 का comment Delete Comment।

## PAGE LAYOUT tab (+14)

174. [F] Sheet Landscape में है — Portrait करें।
175. [O] Size › Legal।
176. [O] Size › A3।
177. [O] Margins › Wide।
178. [O] Margins › Normal (Narrow से वापस)।
179. [O] Breaks › Insert Page Break row 10 से पहले।
180. [F] Row 8 पर page break है — Remove Page Break।
181. [F] कई page breaks हैं — Reset All Page Breaks।
182. [F] Print Area गलत (A1:D10) — Clear Print Area।
183. [O] Print Titles › Columns to repeat at left: $A:$B।
184. [O] Scale 80% (Scale to Fit › Scale)।
185. [O] Width 1 page, Height 1 page।
186. [O] Sheet Options › Gridlines View ✗ (screen से हटें)।
187. [O] Sheet Options › Headings View ✗।

## Page Setup dialog (new tab, +18)

188. [D] Page › Orientation Landscape, Scaling: Adjust to 90%।
189. [D] Page › Fit to 1 page wide by 2 tall।
190. [D] Page › Print quality 300 dpi।
191. [D] Page › First page number 5।
192. [D] Margins › Left 1.5, Right 1.5 cm।
193. [D] Margins › Footer 1.0, Header 1.0।
194. [D] Margins › Center on page: Vertically ✓।
195. [D] Margins › Horizontally ✓ और Vertically ✓।
196. [D] Header/Footer › Header preset "Page 1 of ?"।
197. [D] Header/Footer › Footer preset "Sheet1, Page 1"।
198. [D] Custom Header: Left "Samradhi Classes", Right Current Date (&[Date])।
199. [D] Custom Footer: Left File Name (&[File]), Right Sheet Name (&[Tab])।
200. [D] Header/Footer › Different first page ✓।
201. [D] Header/Footer › Different odd and even pages ✓; Scale with document ✗।
202. [D] Sheet › Black and white ✓ और Draft quality ✓।
203. [D] Sheet › Comments: At end of sheet।
204. [D] Sheet › Cell errors as: &lt;blank&gt;।
205. [D] Sheet › Page order: Over, then down।

## FORMULAS (+4)

206. [O] L4:L6 का नाम "Courses" (Define Name)।
207. [S] B4:B15 का नाम "Students" — Name Box से।
208. [F] नाम "OldFee" गलत है — Name Manager से Delete।
209. [D] F16 में =SUM(FeePaid) लिखें (पहले G4:G15 = FeePaid बनाएँ)।

## DATA (+12)

210. [O] Table को Student Name पर Z → A Sort।
211. [O] City पर A → Z Sort।
212. [O] Balance पर Smallest to Largest।
213. [O] Filter › Course = LDC।
214. [O] Filter › City = Jaipur और Kota (दो values)।
215. [F] Filter लगा है (Steno) — Clear filter, सब rows दिखें।
216. [D] Data Validation: F4:F15 Whole number between 0 और 20000।
217. [D] Data Validation: I4:I15 Decimal between 0 और 1।
218. [D] Data Validation: E4:E15 Date greater than 01-01-2026।
219. [D] Data Validation: B4:B15 Text length ≤ 25, Input Message title "Name"।
220. [D] Text to Columns: K4:K15 के "Rahul Sharma" जैसे नाम Space से दो columns में।
221. [D] Remove Duplicates — सिर्फ़ Student Name column ✓।

## REVIEW (+3)

222. [O] H3 पर comment "F − G"।
223. [F] Sheet protected है — Unprotect, फिर A1 Bold।
224. [D] F4:G15 unlock करके Protect Sheet (बाकी locked)।

## VIEW (new tab, +6)

225. [O] Freeze Panes › Freeze Top Row।
226. [O] Freeze Panes › Freeze First Column।
227. [O] C4 select → Freeze Panes (rows 1–3 + columns A–B)।
228. [F] Panes frozen हैं — Unfreeze Panes।
229. [O] Zoom 75% (Zoom dialog)।
230. [O] View › Headings ✗ और Gridlines ✗ दोनों।

## Exam Combo (new tab) and Fix the Mistake

Besides the [C] marks above, the **Exam Combo** tab gets 20 of its own full RSMSSB-style questions, e.g.

- "A1:J1 Merge & Center, Font Cambria 18 Bold, Fill Light Green, Row height 30।"
- "A3:J16 All Borders, A3:J3 Bold + Center + Wrap, F:H Accounting ₹ 0 decimal।"
- "Landscape, A4, Margins Narrow, Print Titles $3:$3, Footer center Page &[Page]।"
- "Balance > 5000 Light Red; Paid % पर Data Bars; Course पर Data Validation list।"

(These 20 are numbered after 230: E231–E250, **250 tasks in all**.) The **Fix the Mistake** tab gathers all the
[F] questions above in one place.

## Not included, and why

- Show Formulas, Page Break Preview / Page Layout view, Zoom to Selection, Spelling, Thesaurus, New Window, Arrange:
  the editor does not save them, so ✓ Check cannot see them.
- Sort with several levels (Add Level), fill patterns, border colours, WordArt, pictures, shapes: the editor does not
  have them (and picture/shape questions are not asked).

## What changes besides the questions

- **Option (your call):** our editor lacks Excel's Ctrl+Shift number/border shortcuts (Ctrl+Shift+$ % # @ ! ~ & _).
  I can add them so these questions can teach them as [S] shortcut questions. It would help the Excel tests too.

- **One small migration** (you apply it): task numbers above 99 (E100–E250) are allowed.
- The booklet's practice-task pages and answer key grow to all 250 tasks (about 8 more pages).
- Admin › Students shows progress out of 250.
- Every task is solved once in the real editor before it goes live, as with the first 55.

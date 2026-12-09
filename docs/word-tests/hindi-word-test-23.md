# Hindi Word Efficiency Test 23 — भारतीय डाक (built 9 Dec 2026)

15 questions, 25 marks (1.66 each, last 1.76), settings copied from Test 22. Only Word 2013 options that Hindi Tests
1–22 never asked, and only ones the exam editor really saves (each solved in the real editor; model answer
`tests/fixtures/hindi-word-test-23-exam-model.json`). Migration: `supabase/migrations/202612091400_hindi_word_test23_new_paper.sql`
(self-check: model answer 25, untouched paper 0 — checked locally with the grader: 15/15 and 0).

| Q | Tab | Question |
|---|---|---|
| 1 | HOME | Text Effects "Fill - Gold, Accent 4, Soft Bevel" on paragraph 1 |
| 2 | HOME | Replace "in" → "on" with Find whole words only |
| 3 | HOME | Underline style "Words only" (Font dialog) on paragraph 4 |
| 4 | HOME | Arrow bullets on the list |
| 5 | INSERT | Symbol → Special Characters → En Dash in "2019–2026" |
| 6 | INSERT | Quick Tables → Tabular List at the end |
| 7 | DESIGN | Custom Watermark "INDIA POST", Arial Black, size 72 |
| 8 | PAGE LAYOUT | More Paper Sizes → custom 20 × 25 cm |
| 9 | TABLE DESIGN | Diagonal Down Border on the first cell |
| 10 | TABLE LAYOUT | First column width 3 cm |
| 11 | TABLE LAYOUT | Column 3 (शुल्क) Align Center Right |
| 12 | TABLE LAYOUT | Distribute Rows |
| 13 | TABLE LAYOUT | Preferred width 80% + Text wrapping Around |
| 14 | TABLE DESIGN | Pen Style Double, 1½ pt, Outside Borders |
| 15 | TABLE LAYOUT | Split Table at row 4 (पार्सल) |

## Owner-approved questions dropped (the editor cannot do or save them yet)

- Page Setup → Vertical alignment: Center — greyed out.
- Section Break (Continuous) — greyed out.
- Theme "Retrospect" — no Themes button.
- Set Numbering Value, Tab leader, Define New Bullet, Line Numbering options, Different first page — missing / greyed out.
- Inside Horizontal Border after Outside Borders — fixed in the editor (9 Dec), but Outside Borders on two paragraphs
  already saves the same as Outside + Inside, so it can't be marked apart.
- Horizontal Line — was saved as a page break; fixed 9 Dec (now an empty paragraph with a grey bottom line).
- Page border Shadow / 3-D setting — was not saved; fixed 9 Dec (saved as `effect:shadow` / `effect:3d` in pageLayout.border).
- Text Effects → Shadow — "Not available in this exam editor".

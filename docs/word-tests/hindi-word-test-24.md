# Hindi Word Efficiency Test 24 — डिजिटल सेवाएँ (built 13 Dec 2026)

15 questions, 25 marks (1.66 each, last 1.76), settings copied from Test 23. Only Word 2013 options that Hindi Tests
1–23 never asked, every colour from Theme Colors, no picture/shape questions. Each question was solved in the real
exam editor (model answer `tests/fixtures/hindi-word-test-24-exam-model.json`). Migration:
`supabase/migrations/202612131700_hindi_word_test24_new_paper.sql` (self-check: publishes only if the model answer
gets 25 and the untouched paper 0; every check was dry-run on the database: 15/15 true on the model, false on the paper).

| Q | Tab | Question |
|---|---|---|
| 1 | HOME | Font dialog: Thick underline, Underline color "Orange, Accent 2" on paragraph 1 |
| 2 | HOME | Borders and Shading → Shading → Patterns: Style 20%, Color "Gold, Accent 4" on paragraph 4 |
| 3 | HOME | Borders and Shading: Shadow border, "Blue, Accent 1, Darker 25%", 3 pt on paragraph 3 |
| 4 | HOME | Bullet Library: Hollow round (○) on the list |
| 5 | HOME | Replace with Match case: "india" → "India" in paragraph 2 ("INDIA" stays) |
| 6 | INSERT | Hyperlink on "SCTyping" → https://www.sctyping.com |
| 7 | INSERT | Bookmark "Contact" on "सम्पर्क" |
| 8 | INSERT | Cover Page with Title "डिजिटल इंडिया" |
| 9 | INSERT | Convert Text to Table (3 tab-separated lines → 3 columns) |
| 10 | DESIGN | Page Borders: 3-D, "Green, Accent 6", 3 pt |
| 11 | PAGE LAYOUT | Size B4 (JIS) + Custom Margins Top 1.2", Left 1.1" |
| 12 | TABLE DESIGN | Table Style Options: Header Row off, Last Column on |
| 13 | TABLE LAYOUT | Table Properties → Options: spacing between cells 0.2 cm |
| 14 | TABLE LAYOUT | Formula =AVERAGE(ABOVE) in the "औसत" row |
| 15 | VIEW | Web Layout + Navigation Pane |

Q12 was "First Column on" in the approved list; First Column is already on in a new table, so it asks for Last Column.

## Editor fixes made while solving it (committed 13 Dec, c069fe1)

- Borders and Shading → Shading → Patterns on a paragraph: the pattern was dropped (only the Fill was kept).
- Borders and Shading → Setting: Shadow: saved as a plain box; now `… effect:shadow` with a shadow on screen.
- Bookmark with text selected: the text was replaced by a 🔖 sign; now the text is kept and marked.
- Cover Page: was inserted at the cursor (splitting that paragraph); now always at the start, with a page break after it.

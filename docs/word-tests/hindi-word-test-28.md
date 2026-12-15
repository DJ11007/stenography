# Hindi Word Efficiency Test 28 — सूचना का अधिकार (built 15 Dec 2026)

15 questions, 25 marks (1.66 each, last 1.76), settings copied from Test 24. Exam-style paper on Word 2013 options no
earlier paper asked; colours from Theme Colors. The paper starts from plain text (5 paragraphs, a 6-line list and an
applications table). Model answer: `tests/fixtures/hindi-word-test-28-exam-model.json`. Migration:
`supabase/migrations/202612151100_hindi_word_tests_27_28_new_papers.sql` (with Test 27). Every check was run on the
database's own matcher: 15/15 true on the model, false on the untouched paper.

| Q | Option | Question |
|---|---|---|
| 1 | HOME → Change Case | English line: Sentence case. |
| 2 | Font → Effects | "(केवल कार्यालय उपयोग हेतु)": Hidden |
| 3 | Font | Paragraph 1: Wave underline, colour "Blue, Accent 1" |
| 4 | HOME → Multilevel List | 1. / 1.1. / 1.1.1., sub-points on level 2 |
| 5 | Paragraph | Paragraph 2: Before 18 pt, After 6 pt |
| 6 | Line Spacing Options | Paragraph 3: Multiple at 1.8 |
| 7 | INSERT → Symbol | "शुल्क 10" → ₹10 |
| 8 | INSERT → Hyperlink | "ईमेल करें" → rti@rajasthan.gov.in (e-mail) |
| 9 | INSERT → Page Number | Top of Page, Plain Number 2 + format I, II, III |
| 10 | DESIGN → Page Borders | Shadow, "Green, Accent 6", 2¼ pt |
| 11 | PAGE LAYOUT → Columns | Three |
| 12 | PAGE LAYOUT → Hyphenation | Automatic |
| 13 | TABLE TOOLS → LAYOUT | Insert Below + "5 \| पंचायती राज \| 60 \| 55" |
| 14 | TABLE TOOLS → LAYOUT → Sort | By "प्राप्त आवेदन", Number, Descending |
| 15 | VIEW | Gridlines on, Ruler off |

Changed from the approved list: Q6 was "Exactly 20 pt" (the editor's Line spacing has no Exactly / At least, and
"Page break before" is not saved either), so it asks for Multiple at 1.8. Q8: the editor's Hyperlink box has no
"E-mail Address" pane; typing mailto:rti@rajasthan.gov.in (or the bare address) in Address gets the marks.

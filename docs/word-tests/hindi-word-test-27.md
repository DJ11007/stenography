# Hindi Word Efficiency Test 27 — राजस्थान पर्यटन (built 15 Dec 2026)

15 questions, 25 marks (1.66 each, last 1.76), settings copied from Test 24. Exam-style paper on Word 2013 options no
earlier paper asked; colours from Theme Colors. The paper starts from plain text (5 paragraphs, a list of 5 cities and a
forts table). Model answer: `tests/fixtures/hindi-word-test-27-exam-model.json`. Migration:
`supabase/migrations/202612151100_hindi_word_tests_27_28_new_papers.sql` (with Test 28). Every check was run on the
database's own matcher: 15/15 true on the model, false on the untouched paper.

| Q | Option | Question |
|---|---|---|
| 1 | HOME → Change Case | English line: Capitalize Each Word |
| 2 | Font → Advanced | Title: Scale 150% |
| 3 | Font → Advanced | Paragraph 1: Spacing Expanded 2 pt |
| 4 | HOME → Format Painter | "प्रमुख किले" formatting onto "प्रमुख झीलें" |
| 5 | HOME → Sort | City list: Descending |
| 6 | Paragraph | Paragraph 3: Special Hanging 1.27 cm (0.5") |
| 7 | INSERT → Symbol | "48 C" → 48°C |
| 8 | INSERT → Date & Time | After "दिनांक:" — dd-MM-yyyy |
| 9 | INSERT → Page Number | Bottom of Page, Plain Number 3 + format i, ii, iii |
| 10 | DESIGN → Custom Watermark | "PADHARO MHARE DES", "Orange, Accent 2", Horizontal |
| 11 | PAGE LAYOUT → Line Numbers | Continuous |
| 12 | PAGE LAYOUT → Breaks | Section Break (Next Page) before the table |
| 13 | TABLE TOOLS → LAYOUT | Merge the first row |
| 14 | TABLE TOOLS → LAYOUT | Delete the "टिप्पणी" column |
| 15 | VIEW | Draft |

Same as the approved list. Q8 accepts any dd-MM-yyyy date (the date is the day the student does it).

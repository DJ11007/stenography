# Hindi Word Efficiency Test 26 — ई-ऑफिस (built 14 Dec 2026)

15 questions, 25 marks (1.66 each, last 1.76), settings copied from Test 24. Only the Word 2013 options added on
13 Dec 2026 from the owner's screenshots; colours from Theme Colors. The paper starts with tab stops (5 cm Left,
10 cm Center) on the "फाइल संख्या" line and a page break before the last paragraph
(`tests/fixtures/hindi-word-test-26-start.json`). Model answer: `tests/fixtures/hindi-word-test-26-exam-model.json`.
Migration: `supabase/migrations/202612141000_hindi_word_tests_25_26_new_papers.sql` (with Test 25). Every check was run
on the database's own matcher: 15/15 true on the model, false on the untouched paper.

| Q | Option | Question |
|---|---|---|
| 1 | Text Effects → Text Fill | Paragraph 1: Solid fill "Green, Accent 6", Transparency 40% |
| 2 | Text Effects → Text Outline | Heading: Gradient line "Blue, Accent 1", 2 pt |
| 3 | Text Effects → Shadow | Title: Offset Bottom, Distance 6 pt |
| 4 | Text Effects → Reflection | Heading: Full Reflection, 4 pt offset |
| 5 | Text Effects → Glow | Title: 11 pt glow, Green, Accent color 6 |
| 6 | Text Effects → 3-D Format | Heading: Material Metal, Depth 4 pt |
| 7 | Tabs | Office line: Center tab 8 cm |
| 8 | Tabs | "नाम:" / "पद:" lines: Right tab 14 cm, Leader 4 |
| 9 | Tabs | Two-column list: Bar tab 7 cm |
| 10 | Tabs | "फाइल संख्या" line: Clear All |
| 11 | Horizontal Line | After the last paragraph: 50%, 2 pt, solid "Blue, Accent 1", Right |
| 12 | Borders → Options | Paragraph 3: Box, From text Left/Right 12 pt |
| 13 | Page Border → Options | Box, Measure from Edge of page, all sides 20 pt |
| 14 | Page Border → Apply to | This section – All except first page |
| 15 | Shading | Paragraph 4: Pattern 12.5% "Orange, Accent 2" |

Changed from the approved list: Q11 said "before the last paragraph" (the editor's Horizontal Line goes after the
paragraph with the cursor, so it asks for after); Q15 was "Pattern Dk Horizontal" (only percentage patterns exist).

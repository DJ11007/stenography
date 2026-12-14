# Hindi Word Efficiency Test 25 — जल संरक्षण (built 14 Dec 2026)

15 questions, 25 marks (1.66 each, last 1.76), settings copied from Test 24. Only the Word 2013 options added on
13 Dec 2026 from the owner's screenshots; colours from Theme Colors; no picture/shape questions. Each question was
solved in the real exam editor (model answer `tests/fixtures/hindi-word-test-25-exam-model.json`). Migration:
`supabase/migrations/202612141000_hindi_word_tests_25_26_new_papers.sql` (with Test 26; self-check: publishes only if
the model answer gets 25 and the untouched paper 0). Every check was run on the database's own matcher: 15/15 true on
the model, false on the untouched paper.

| Q | Option | Question |
|---|---|---|
| 1 | Text Effects → Text Fill | Paragraph 1: Gradient fill "Blue, Accent 1" |
| 2 | Text Effects → Text Outline | Heading: Solid line "Orange, Accent 2", 1.5 pt |
| 3 | Text Effects → Shadow | Heading: Offset Diagonal Bottom Right |
| 4 | Text Effects → Reflection | Title: Half Reflection, touching |
| 5 | Text Effects → Glow | Paragraph 2: 8 pt glow, Orange, Accent color 2 |
| 6 | Text Effects → 3-D Format | Title: Top bevel Circle 6 pt × 6 pt |
| 7 | Tabs | Contents list: Right tab 15 cm, Leader 2 |
| 8 | Tabs | Amounts list: Decimal tab 12 cm |
| 9 | Tabs | Default tab stops 2 cm |
| 10 | Horizontal Line | After paragraph 3: 75%, 3 pt, solid "Orange, Accent 2", Center |
| 11 | Borders → Options | Paragraph 4: Box, From text Top/Bottom 8 pt |
| 12 | Page Border → Options | Box, Measure from Text, Top/Bottom 12 pt |
| 13 | Page Border → Apply to | This section – First page only |
| 14 | Shading | Paragraph 3: Fill "Green, Accent 6, Lighter 80%" + Pattern 10% "Green, Accent 6" |
| 15 | Shading | Paragraph 5: Pattern 30% "Blue, Accent 5" |

Changed from the approved list: Q14 was "Shading Apply to: Text" and Q15 "Pattern Lt Trellis"; the editor has only the
percentage patterns and shades whole paragraphs, so they ask for paragraph shading with percentage patterns.

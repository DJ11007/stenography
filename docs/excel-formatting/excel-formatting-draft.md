# SAMRADHI CLASSES — MS Excel 2013 Formatting Practice + Booklet (DRAFT for owner's review)

New Efficiency section **Excel Formatting**, placed after **Excel Efficiency** and before **Formula Practice**
(tab order: Word Efficiency · Word Practice · Excel Efficiency · **Excel Formatting** · Formula Practice).
Built like Word Practice: one task at a time in our Excel 2013 editor, on a fresh copy of one sample sheet,
✓ Check reads the saved sheet, hint after a mistake, answer after 2 tries, progress saved per student.
Formulas stay in Formula Practice; this section is only formatting, page setup, data tools and view.

Topics chosen from what our published Excel efficiency papers ask most (count of questions in the papers):
Gridlines/Headings 50 · Percent 48 · Bold/Italic/Underline 39 · Decimal places 27 · Conditional Formatting 26 ·
Fill colour 26 · Font 23 · Chart 20 · Freeze Panes 18 · Sheet rename/Tab colour 17 · Borders 17 · Orientation 15 ·
Font colour 15 · Currency/Accounting 14 · Header/Footer 13 · Hide/Unhide 13 · Print area/titles 11 · Margins 11.

## Sample sheet (every task starts from a fresh copy)

Sheet "Sheet1". A1: SAMRADHI CLASSES — STUDENT FEE RECORD 2026. Row 3 headings:
S.No | Student Name | Course | City | Admission Date | Total Fee | Fee Paid | Balance | Paid % | Result
Rows 4–15: 12 students (Jaipur, Ajmer, Kota, Jodhpur … ; courses LDC / Steno / Typing; some Fail results; one
duplicate city, one duplicate student row for Remove Duplicates). Row 16: Total.

## Tasks (52) — ✋ = checked automatically in our editor

### HOME — Font (6)
1. A1 का title: Bold, Font size 16, Font Color Dark Blue.
2. Row 3 की headings: Bold + Italic, Fill Color Light Green.
3. "Total" (A16) पर Double Accounting underline (Format Cells → Font → Underline)।
4. Result "Fail" वाले student का नाम Strikethrough करें (Format Cells → Font → Effects)।
5. Heading row पर All Borders, और पूरी table (A3:J16) पर Thick Box Border।
6. Row 15 के नीचे Bottom Double Border (Total row से ऊपर)।

### HOME — Alignment (6)
7. A1:J1 को Merge & Center।
8. Heading row: Wrap Text + Middle Align + Center।
9. Heading row का text 45° (Orientation → Angle Counterclockwise)।
10. Student Name column (B4:B15) पर Indent 1 (Increase Indent)।
11. City column को Right align, Course column को Center।
12. Heading row की formatting Format Painter से Total row (row 16) पर लगाएँ।

### HOME — Number (7)
13. Total Fee (F4:F16): Accounting, ₹ Rupee, 0 decimal।
14. Fee Paid (G4:G16): Currency, ₹, 2 decimal (Accounting और Currency का फ़र्क)।
15. Paid % (I4:I15): Percentage, 2 decimal।
16. Admission Date (E4:E15): Long Date।
17. Balance (H4:H16): Comma Style, फिर Decrease Decimal से 0 decimal।
18. S.No (A4:A15) को Text format।
19. Total Fee row 16 में Increase Decimal से 1 decimal।

### HOME — Styles: Conditional Formatting (6)
20. Balance > 5000 → Light Red Fill with Dark Red Text।
21. Paid % पर Data Bars (Blue)।
22. City में Duplicate Values → Yellow Fill with Dark Yellow Text।
23. Fee Paid में Top 3 → Green Fill with Dark Green Text।
24. Result में Text that Contains "Fail" → Red Text।
25. Total Fee पर Color Scale (Green – Yellow – Red)।

### HOME — Cells & Editing (7)
26. Column B की width 25, Row 3 की height 30।
27. Column D (City) पर AutoFit Column Width।
28. Row 8 के ऊपर नई row डालें (Insert Sheet Rows)।
29. Column H (Balance) Hide करें।
30. Sheet का नाम "Fee Record" और Tab Color Red।
31. पूरे sheet में "Jaipur" को "JAIPUR" से Replace All।
32. A18:C18 के सिर्फ़ formats हटाएँ (Clear Formats), text रहे।

### INSERT (4)
33. Student Name और Fee Paid का Clustered Column chart, title "Fee Paid"।
34. Course-wise किसी भी तीन rows का Pie chart।
35. A18 में "sctyping.com" पर Hyperlink https://sctyping.com।
36. Header (center) में "Samradhi Classes" और Footer (right) में Page Number।

### PAGE LAYOUT (8)
37. Orientation Landscape, Paper Size A4।
38. Margins Narrow।
39. Custom margin: Top 2.5 cm, Header 1 cm।
40. Print Area A3:J16।
41. Print Titles: Rows to repeat at top $3:$3।
42. Scale to Fit: Width 1 page।
43. Sheet Options: Gridlines Print ✔ और Headings Print ✔।
44. Page Setup → Margins → Center on page Horizontally ✔।

### FORMULAS (1)
45. G4:G15 का नाम "FeePaid" (Define Name / Name Box)।

### DATA (5)
46. पूरी table को Student Name के हिसाब से A → Z Sort।
47. Fee Paid के हिसाब से Largest to Smallest Sort।
48. Filter लगाकर सिर्फ़ City = Jaipur दिखाएँ।
49. Course (C4:C15) पर Data Validation List: LDC, Steno, Typing।
50. Duplicate student row Remove Duplicates से हटाएँ।

### REVIEW (2)
51. B5 पर Comment "Scholarship student"।
52. Sheet Protect करें (password खाली)।

### VIEW (3)  (numbering continues in the final list)
53. Freeze Panes B4 पर (row 1–3 और column A रुके रहें)।
54. Gridlines और Headings बंद करें।
55. Formula Bar बंद, Zoom 120%।

## Booklet (PDF, professional, Hindi + English) — same build as the Excel Formula booklet
1. Excel 2013 screen: ribbon, Name Box, formula bar, sheet tabs, selection shortcuts
2. HOME: Font, Alignment, Number (Accounting vs Currency, decimals, dates), Styles, Cells, Editing
3. Conditional Formatting (every rule type with a picture of the result)
4. INSERT: charts (which chart when), hyperlink, header & footer
5. PAGE LAYOUT: margins, orientation, size, print area, print titles, scale, sheet options, page breaks
6. DATA: sort, filter, data validation, remove duplicates, text to columns
7. REVIEW & VIEW: comments, protect, freeze panes, gridlines/headings, zoom
8. Shortcuts on one page · common exam mistakes · the 55 tasks + answer key

## To verify in our editor before building (each task solved once, checked on what is saved)
Format as Table / Cell Styles are not saved as their own setting — left out unless needed.
Single-cell part formatting (superscript inside a cell) is not saved — left out.

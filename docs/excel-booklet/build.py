# Builds the Samradhi Classes Excel Formula Sheet (HTML -> PDF with Chrome/Edge headless, for proper Hindi shaping).
import html, json, re, sys

E = html.escape

# The formula guide (lib/formula-guide.ts) and the Formula Practice questions, exported by export-guide.mjs.
GUIDE = json.load(open("guide.json", encoding="utf-8"))
BY_CARD = {g["card"]: g for g in GUIDE["guide"]}
QUESTIONS = GUIDE["questions"]
norm = lambda f: re.sub(r"\s+", "", f).upper()
ANSWERS = {}
for q in QUESTIONS: ANSWERS.setdefault(norm(q["answer"]), []).append(f'{q["set"]}·Q{q["n"]}')
def practice_tags(formula):
    tags = ANSWERS.get(norm(formula), [])
    return "".join(f'<span class="pq-tag">{t}</span>' for t in tags)
used_cards = set()

# ---------- sample sheet used by every example ----------
HEAD = ["Roll No", "Name", "Gender", "City", "Hindi", "English", "Total", "DOB"]
ROWS = [
    [101, "rahul sharma", "M", "Jaipur", 72, 65, 137, "15-08-2002"],
    [102, "Priya Meena", "F", "Ajmer", 85, 91, 176, "02-01-2003"],
    [103, "&nbsp;amit&nbsp;&nbsp; kumar&nbsp;", "M", "Jaipur", 38, 55, 93, "21-11-2001"],
    [104, "Neha Gupta", "F", "Kota", 64, 47, 111, "30-06-2002"],
    [105, "Suresh Bairwa", "M", "Ajmer", 91, 88, 179, "10-03-2000"],
    [106, "Kavita Saini", "F", "Jaipur", 55, 36, 91, "25-12-2003"],
    [107, "Manoj Yadav", "M", "Kota", 47, 72, 119, "05-09-2001"],
    [108, "Pooja Sharma", "F", "Jaipur", 80, 84, 164, "18-04-2002"],
]
assert all(r[4] + r[5] == r[6] for r in ROWS)

# "चित्र से समझें" pictures, drawn from this same sheet (visuals.py); every one must be used by a card.
import visuals
VIS = visuals.make(HEAD, ROWS)
used_vis = set()

def sample_table(small=False):
    cols = "ABCDEFGH"
    h = f'<table class="sheet{" small" if small else ""}"><tr><th class="rn"></th>' + "".join(f"<th>{c}</th>" for c in cols) + "</tr>"
    h += '<tr><td class="rn">1</td>' + "".join(f"<td class='hd'>{x}</td>" for x in HEAD) + "</tr>"
    for i, r in enumerate(ROWS, start=2):
        h += f'<tr><td class="rn">{i}</td>' + "".join(f"<td class='{'num' if isinstance(v, int) else ''}'>{v}</td>" for v in r) + "</tr>"
    return h + "</table>"

# ---------- cards ----------
# (name, tag, kaam, syntax, examples[(formula, result)], tip)   tag: "exam" | "new" | ""
def card(name, tag, kaam, syntax, examples, tip=""):
    g = BY_CARD.get(name)
    assert g, f"no guide entry for card {name!r}"
    used_cards.add(g["key"])
    ok = '<span class="badge ok">✔ Excel 2013+</span>'
    badge = '<span class="badges">' + {"exam": '<span class="badge exam">★ Exam favourite</span> ' + ok, "new": '<span class="badge new">✗ 2013 में नहीं (2016+)</span>', "": ok}[tag] + '</span>'
    ex = "".join(f"<tr><td><code>{E(f)}</code></td><td class='res'>{r}{practice_tags(f)}</td></tr>" for f, r in examples)
    t = f'<p class="tip"><b>ध्यान दें:</b> {tip}</p>' if tip else ""
    sets = {}
    for q in QUESTIONS:
        if q["card"] == g["key"]: sets.setdefault(q["set"], []).append(f'Q{q["n"]}')
    practice = ('<p class="cpq"><b>Formula Practice (sctyping.com):</b> ' + " · ".join(f'Set {k}: {", ".join(v)}' for k, v in sets.items()) + '</p>') if sets else ""
    why = "".join(f"<li>{w}</li>" for w in g["why"])
    picture = VIS.get(name, "")
    assert picture, f"card {name!r} has no picture in visuals.py (owner: every card gets one)"
    used_vis.add(name)
    return f'''<div class="card"><span class="mk">@@card:{g["key"]}@@</span><div class="ch"><span class="fn">{E(name)}</span>{badge}</div>
<div class="cbody"><div class="cleft"><p class="kaam">{kaam}</p><p class="en"><b>English:</b> {E(g["en"])}</p><p class="use"><b>कब use करें:</b> {g["use"]}</p>
<p class="syn"><code>{E(syntax)}</code></p>
<table class="ex"><tr><th>Formula</th><th>Result</th></tr>{ex}</table>{t}</div>
<div class="why"><b>समझिए — ऐसा क्यों?</b><ul>{why}</ul></div></div>{picture}{practice}</div>'''

S = []  # sections: (id, title, intro_html, [cards])

S.append(("A", "Arithmetic — जोड़, घटाना, गुणा, भाग", "", [
    card("+  -  *  /  ^  %", "exam", "चार basic operators, power (^) और percent (%)। हर formula <b>=</b> से शुरू होता है।", "=E2+F2   =G2/2   =E2^2   =G2*10%",
         [("=E2+F2", "137"), ("=G2/2", "68.5"), ("=5^2", "25 (square, घात 2)"), ("=E2^3", "373248 (cube, घात 3)"), ("=3^4", "81"), ("=2^6", "64"), ("=200*10%", "20")],
         "कोई भी घात ^ के बाद: <code>=A1^4</code> = A1 × A1 × A1 × A1। क्रम (BODMAS): पहले <b>( )</b>, फिर <b>^</b>, फिर <b>* /</b>, अंत में <b>+ -</b>। <code>=10+20/2</code> = 20, पर <code>=(10+20)/2</code> = 15।"),
    card("SUM", "exam", "Numbers / cells / ranges का जोड़। Shortcut: <b>Alt + =</b> (AutoSum)।", "=SUM(number1, [number2], ...)",
         [("=SUM(E2:E9)", "532"), ("=SUM(E2:F2)", "137"), ("=SUM(E2:E9,F2:F9)", "1070")],
         "Range में text हो तो SUM उसे छोड़ देता है, error नहीं देता।"),
    card("PRODUCT", "exam", "सब values का गुणा।", "=PRODUCT(number1, [number2], ...)",
         [("=PRODUCT(2,3,4)", "24"), ("=PRODUCT(E2,2)", "144")],
         "<code>=PRODUCT(2,3,4)</code> = 2 × 3 × 4 = 24 — दिए गए सब numbers का आपस में गुणा। <b>SUMPRODUCT</b> अलग है: वह दो ranges को row-by-row गुणा करके जोड़ता है (Section H)। खाली cell को PRODUCT छोड़ देता है (0 नहीं मानता), पर <code>=E2*K2</code> में खाली K2 = 0 बनेगा।"),
    card("ABS", "", "Minus हटाकर positive value (absolute value)।", "=ABS(number)",
         [("=ABS(-50)", "50"), ("=ABS(E4-E2)", "34")], "दो numbers का अंतर हमेशा positive चाहिए तो <code>=ABS(A-B)</code>।"),
    card("MOD", "", "भाग देने के बाद शेषफल (remainder)।", "=MOD(number, divisor)",
         [("=MOD(10,3)", "1"), ("=MOD(A2,2)", "1 (odd roll no.)"), ("=MOD(G2,50)", "37"), ("=MOD(51,2)", "1 → 51 Odd"), ("=MOD(51,3)", "0 → 3 से पूरा कटता है"), ("=(25-1)/6", "4 (भाजक)")],
         "MOD(x,2) = 0 → <b>Even</b>, 1 → <b>Odd</b>: <code>=IF(MOD(A2,2)=0,\"Even\",\"Odd\")</code>। MOD(x,n) = 0 मतलब x, n से पूरा कटता है। याद रखें: <b>भाज्य = भाजक × भागफल + शेषफल</b> → भाजक = (भाज्य − शेषफल) ÷ भागफल; जाँच <code>=4*QUOTIENT(25,4)+MOD(25,4)</code> = 25।"),
    card("QUOTIENT", "", "भाग का सिर्फ़ पूरा (integer) हिस्सा।", "=QUOTIENT(numerator, denominator)",
         [("=QUOTIENT(25,4)", "6"), ("=QUOTIENT(G2,50)", "2"), ("=25/4", "6.25 (पूरा जवाब)"), ("=25/4-QUOTIENT(25,4)", "0.25 (decimal हिस्सा)"), ("=MOD(12.75,1)", "0.75")],
         "Decimal (float) हिस्सा = पूरा जवाब − integer हिस्सा; या <code>=MOD(number,1)</code>।"),
    card("POWER / SQRT / मूल (root)", "", "POWER = घात (power); SQRT = वर्गमूल (square root)। Cube root या कोई भी n-वाँ मूल = घात <b>1/n</b>।", "=POWER(number, power)   =SQRT(number)   =number^(1/n)",
         [("=POWER(10,3)", "1000"), ("=SQRT(144)", "12"), ("=SQRT(456)", "21.354…"), ("=27^(1/3)", "3 (cube root)"), ("=POWER(456,1/3)", "7.697…"), ("=456^(1/4)", "4.621… (4th root)")],
         "Excel में cube root का अलग function नहीं है — <code>^(1/3)</code> लिखें, bracket ज़रूरी है (<code>=27^1/3</code> = 9 ग़लत!)। SQRT में negative number देने पर #NUM! error आता है।"),
]))

S.append(("B", "Rounding — दशमलव ठीक करना", "Exam में अक्सर पूछा जाता है: <i>“Average को 2 decimal तक round करें”</i>। Formatting (Decrease Decimal) सिर्फ़ <b>दिखावट</b> बदलती है, value नहीं — value बदलनी हो तो ROUND लगाएँ।", [
    card("ROUND", "exam", "दिए गए decimal places तक सामान्य rounding (5 या ज़्यादा → ऊपर)।", "=ROUND(number, num_digits)",
         [("=ROUND(67.25,1)", "67.3"), ("=ROUND(67.249,1)", "67.2"), ("=ROUND(2.5,0)", "3"), ("=ROUND(-2.5,0)", "-3"), ("=ROUND(AVERAGE(F2:F9),0)", "67"), ("=ROUND(1234,-2)", "1200")],
         "<b>0.5 का नियम:</b> हटने वाला पहला अंक 5 या ज़्यादा → ऊपर, 4 या कम → नीचे; सिर्फ़ <b>अगला एक अंक</b> देखा जाता है (67.249 → 67.2)। Negative में भी 0 से दूर: −2.5 → −3। num_digits = 0 → पूरा number; negative → दहाई / सैकड़ा तक।"),
    card("ROUNDUP / ROUNDDOWN", "exam", "हमेशा ऊपर (0 से दूर) / हमेशा नीचे (0 की ओर) round।", "=ROUNDUP(number, num_digits)",
         [("=ROUNDUP(67.21,1)", "67.3"), ("=ROUNDDOWN(67.29,1)", "67.2"), ("=ROUNDUP(G2/3,0)", "46"), ("=ROUNDUP(-12.1,0)", "-13")],
         "Negative number में ROUNDUP 0 से दूर जाता है: −12.1 → −13।"),
    card("INT / TRUNC", "", "INT = नीचे वाला पूरा number; TRUNC = सिर्फ़ decimal काट देता है।", "=INT(number)   =TRUNC(number, [num_digits])",
         [("=INT(12.9)", "12"), ("=INT(-12.9)", "-13"), ("=TRUNC(-12.9)", "-12"), ("=ROUNDDOWN(-12.9,0)", "-12")],
         "<b>Exam trap:</b> positive number में तीनों एक जैसे; negative में INT नीचे (−13) जाता है, जबकि TRUNC और ROUNDDOWN 0 की ओर (−12)।"),
    card("CEILING / FLOOR", "", "दिए गए multiple तक ऊपर (CEILING) / नीचे (FLOOR)।", "=CEILING(number, significance)",
         [("=CEILING(43,10)", "50"), ("=FLOOR(47,10)", "40"), ("=CEILING(23,5)", "25"), ("=CEILING(-43,-10)", "-50"), ("=FLOOR(-47,-10)", "-40")],
         "Packets / boxes गिनने में काम आता है। Negative number के साथ significance भी negative दें; positive number + negative significance = #NUM!।"),
    card("MROUND", "", "सबसे पास वाले multiple तक round (ऊपर या नीचे, जो पास हो)।", "=MROUND(number, multiple)",
         [("=MROUND(23,5)", "25"), ("=MROUND(22,5)", "20"), ("=MROUND(G2,10)", "140")],
         "CEILING हमेशा ऊपर, FLOOR हमेशा नीचे, MROUND पास वाला। Number और multiple का sign एक जैसा हो, वरना #NUM!।"),
    card("EVEN / ODD", "", "अगले Even (सम) / Odd (विषम) पूरे number तक, 0 से दूर।", "=EVEN(number)   =ODD(number)",
         [("=EVEN(3)", "4"), ("=ODD(4)", "5"), ("=EVEN(G2)", "138"), ("=ODD(-2)", "-3")],
         "पहले से even/odd हो तो वही रहता है: <code>=ODD(137)</code> = 137। Even/Odd <b>check</b> करना हो तो MOD लगाएँ (Section A)।"),
]))

S.append(("C", "Text Functions — नाम, शब्द, अक्षर", "Text formulas में text हमेशा <b>\"double quotes\"</b> में लिखें। Spaces भी character गिने जाते हैं।", [
    card("UPPER / LOWER / PROPER", "exam", "सब capital / सब small / हर शब्द का पहला अक्षर capital।", "=PROPER(text)",
         [("=PROPER(B2)", "Rahul Sharma"), ("=UPPER(D3)", "AJMER"), ("=LOWER(B3)", "priya meena"), ("=UPPER(LEFT(B2,1))&MID(B2,2,LEN(B2))", "Rahul sharma")],
         "सिर्फ़ पहले शब्द का पहला अक्षर capital चाहिए तो PROPER नहीं — UPPER(LEFT(…,1)) & MID(…,2,…)।"),
    card("TRIM", "exam", "शुरू-अंत के spaces हटाता है और बीच के कई spaces को एक कर देता है।", "=TRIM(text)",
         [("=TRIM(B4)", "amit kumar"), ("=PROPER(TRIM(B4))", "Amit Kumar"), ("=LEN(TRIM(B4))", "10"), ("=SUBSTITUTE(B4,\" \",\"\")", "amitkumar")],
         "Exam में TRIM + PROPER साथ में बहुत आता है — पहले TRIM, फिर PROPER। <b>सारे</b> spaces (बीच वाले भी) हटाने हों तो SUBSTITUTE।"),
    card("LEFT / RIGHT / MID", "exam", "बाएँ से / दाएँ से / बीच से कुछ अक्षर निकालना।", "=MID(text, start_num, num_chars)",
         [("=LEFT(B5,4)", "Neha"), ("=RIGHT(A2,2)", "01"), ("=MID(B3,7,5)", "Meena")],
         "LEFT / RIGHT में num_chars न दें तो 1 अक्षर आता है। Result text होता है (\"01\")।"),
    card("LEN", "exam", "कुल characters (spaces सहित) गिनता है।", "=LEN(text)",
         [("=LEN(D2)", "6"), ("=LEN(B3)", "11"), ("=LEN(B3)-LEN(SUBSTITUTE(B3,\" \",\"\"))+1", "2 (शब्द)")],
         "शब्द गिनना: कुल अक्षर − बिना space के अक्षर = spaces; शब्द = spaces + 1। Mobile number 10 अंक का है या नहीं: <code>=LEN(K2)=10</code>।"),
    card("CONCATENATE  /  &", "exam", "Text जोड़ना। <b>&</b> operator भी यही काम करता है।", "=CONCATENATE(text1, [text2], ...)",
         [("=CONCATENATE(B3,\" (\",D3,\")\")", "Priya Meena (Ajmer)"), ("=B5&\" - \"&A5", "Neha Gupta - 104")],
         "दो शब्दों के बीच space चाहिए तो <code>\" \"</code> अलग से जोड़ें।"),
    card("CONCAT / TEXTJOIN", "new", "नए Excel में text जोड़ने के functions; TEXTJOIN बीच में separator लगाता है।", "=TEXTJOIN(delimiter, ignore_empty, text1, ...)",
         [("=CONCAT(D2:D3)", "JaipurAjmer"), ("=TEXTJOIN(\", \",TRUE,D2:D4)", "Jaipur, Ajmer, Jaipur")],
         "Excel 2013 में ये नहीं हैं (#NAME? error) — वहाँ CONCATENATE या & लगाएँ।"),
    card("FIND / SEARCH", "exam", "किसी अक्षर / शब्द की position बताते हैं। FIND = case-sensitive, SEARCH = नहीं।", "=FIND(find_text, within_text, [start_num])",
         [("=FIND(\" \",B3)", "6"), ("=FIND(\"a\",B2,3)", "9 (दूसरा a)"), ("=LEFT(B3,FIND(\" \",B3)-1)", "Priya"), ("=RIGHT(B3,LEN(B3)-FIND(\" \",B3))", "Meena"), ("=LEFT(B3,1)&MID(B3,FIND(\" \",B3)+1,1)", "PM"), ("=SEARCH(\"meena\",B3)", "7")],
         "First name = LEFT + FIND; <b>surname</b> = RIGHT(text, LEN − FIND); initials = LEFT(…,1) & MID(…, FIND+1, 1)। start_num देने पर खोज वहीं से शुरू होती है।"),
    card("ISNUMBER + SEARCH / EXACT", "", "कोई शब्द text में है या नहीं (TRUE / FALSE); दो text बिल्कुल एक जैसे हैं या नहीं।", "=ISNUMBER(SEARCH(find_text, within_text))   =EXACT(text1, text2)",
         [("=ISNUMBER(SEARCH(\"Sharma\",B2))", "TRUE"), ("=IF(ISNUMBER(SEARCH(\"Sharma\",B2)),\"Yes\",\"No\")", "Yes"), ("=EXACT(D2,\"jaipur\")", "FALSE"), ("=D2=\"jaipur\"", "TRUE")],
         "SEARCH न मिलने पर #VALUE! देता है — ISNUMBER उसे FALSE बना देता है। <b>=</b> capital/small का फ़र्क नहीं देखता, <b>EXACT</b> देखता है। ISTEXT / ISBLANK / ISERROR भी इसी तरह TRUE / FALSE देते हैं।"),
    card("SUBSTITUTE / REPLACE", "", "SUBSTITUTE = शब्द बदलो; REPLACE = position से अक्षर बदलो।", "=SUBSTITUTE(text, old_text, new_text, [instance_num])",
         [("=SUBSTITUTE(B9,\"Sharma\",\"Verma\")", "Pooja Verma"), ("=SUBSTITUTE(\"2024-25-26\",\"-\",\"/\",2)", "2024-25/26"), ("=REPLACE(\"2024BSC\",1,4,\"2026\")", "2026BSC")],
         "instance_num न दें तो हर match बदलता है; 2 दें तो सिर्फ़ दूसरा।"),
    card("TEXT / FIXED / VALUE", "", "TEXT = number / date को चाहे गए format में text बनाना; FIXED = round + comma; VALUE = text को number बनाना।", "=TEXT(value, format_text)   =FIXED(number, [decimals])",
         [("=TEXT(H2,\"dd-mmm-yyyy\")", "15-Aug-2002"), ("=TEXT(H2,\"dddd\")", "Thursday"), ("=TEXT(H2,\"mmmm\")", "August"), ("=TEXT(1234.5,\"#,##0.00\")", "1,234.50"), ("=FIXED(1234.567,1)", "1,234.6"), ("=VALUE(\"0150\")", "150")],
         "<code>#,##0</code> = हज़ार पर comma, <code>.00</code> = दो decimal। Result text होता है। <code>=NUMBERVALUE(\"1,234.5\")</code> = 1234.5।"),
    card("REPT / CHAR / CODE", "", "REPT = text दोहराना; CHAR = code से अक्षर; CODE = अक्षर का code।", "=REPT(text, n)  =CHAR(n)  =CODE(text)",
         [("=REPT(\"*\",5)", "*****"), ("=CHAR(65)", "A"), ("=CODE(\"A\")", "65")],
         "<code>CHAR(10)</code> = line break। CLEAN न छपने वाले अक्षर हटाता है।"),
]))

S.append(("D", "Logical — IF, AND, OR, IFERROR", "Comparison operators: <code>=</code> बराबर, <code>&lt;&gt;</code> बराबर नहीं, <code>&gt;</code> <code>&lt;</code> <code>&gt;=</code> <code>&lt;=</code>। Text result हमेशा quotes में: <code>\"Pass\"</code>।", [
    card("IF", "exam", "Condition TRUE हो तो एक result, FALSE हो तो दूसरा।", "=IF(logical_test, value_if_true, value_if_false)",
         [("=IF(G2>=100,\"Pass\",\"Fail\")", "Pass"), ("=IF(C2=\"M\",\"Male\",\"Female\")", "Male"), ("=IF(D3<>\"Jaipur\",\"Outside\",\"Jaipur\")", "Outside"), ("=IF(E4<40,\"Re-exam\",\"\")", "Re-exam"), ("=IF(G2>=100,G2*10%,0)", "13.7"), ("=IF(G4>=100,\"Pass\")", "FALSE")],
         "<code>\"\"</code> = खाली दिखाओ। Result calculation भी हो सकता है (G2*10%)। value_if_false न दें तो FALSE लिखा आता है। <b>=</b> capital/small नहीं देखता: <code>=D2=\"JAIPUR\"</code> = TRUE।"),
    card("Nested IF", "exam", "एक IF के अंदर दूसरा IF — कई slabs के लिए। ऊपर वाली (बड़ी) condition पहले लिखें।", "=IF(cond1, r1, IF(cond2, r2, r3))",
         [("=IF(G2>=160,\"A\",IF(G2>=120,\"B\",IF(G2>=80,\"C\",\"D\")))", "B"), ("(same, row 3)", "A"), ("=IF(E2>F2,\"Hindi\",IF(E2<F2,\"English\",\"Equal\"))", "Hindi")],
         "Brackets गिनें: जितने IF, अंत में उतने <b>)</b>। <b>IFS</b> (Excel 2016+) Excel 2013 में <b>नहीं</b> है (#NAME?) — exam में यही Nested IF लिखें।"),
    card("AND / OR / NOT / XOR", "exam", "AND = सब conditions सही; OR = कोई एक सही; NOT = उल्टा; XOR = सिर्फ़ एक सही।", "=AND(logical1, [logical2], ...)",
         [("=AND(E2>=40,F2>=40)", "TRUE"), ("=IF(AND(E2>=40,F2>=40),\"Pass\",\"Fail\")", "Pass"), ("=IF(AND(G2>=100,G2<150),\"Between\",\"No\")", "Between"), ("=OR(E2>90,F2>90)", "FALSE"), ("=IF(OR(E3>=90,F3>=90),\"Merit\",\"-\")", "Merit"), ("=NOT(C2=\"F\")", "TRUE"), ("=XOR(E2>=70,F2>=70)", "TRUE")],
         "Range (100 से 149) = दो conditions AND में। अकेले AND / OR TRUE / FALSE देते हैं; IF के अंदर अपना text। गिनती: <code>=IF(E2>=40,1,0)+IF(F2>=40,1,0)</code> = 2।"),
    card("IFERROR / IFNA / ISERROR", "exam", "Formula में error आए तो उसकी जगह अपना message / value।", "=IFERROR(value, value_if_error)   =IFNA(value, value_if_na)",
         [("=IFERROR(VLOOKUP(110,A2:H9,2,FALSE),\"Not Found\")", "Not Found"), ("=IFERROR(G2/0,0)", "0"), ("=IFNA(VLOOKUP(110,A2:H9,2,FALSE),\"Not Found\")", "Not Found"), ("=IF(ISERROR(G2/0),\"Error\",\"OK\")", "Error"), ("=IF(ISBLANK(I2),\"Blank\",\"Filled\")", "Blank")],
         "VLOOKUP + IFERROR exam का पक्का combination है। IFNA सिर्फ़ #N/A पकड़ता है, IFERROR हर error।"),
]))

S.append(("E", "Date & Time", "Excel में date असल में एक number है (1-1-1900 = 1)। इसलिए दो dates घटाने पर दिनों का अंतर मिलता है: <code>=H3-H2</code>।", [
    card("TODAY / NOW", "", "आज की date / date + time। File खुलने पर अपने-आप बदलते हैं।", "=TODAY()   =NOW()",
         [("=TODAY()", "आज की date"), ("=TODAY()-H2", "जन्म से आज तक के दिन"), ("=H2+30", "14-09-2002 (30 दिन बाद)"), ("=DAYS(H3,H2)", "140")], "Fixed date डालनी हो: <b>Ctrl + ;</b> (time: <b>Ctrl + Shift + ;</b>)। Date + number = उतने दिन बाद; DAYS(end, start) = दिनों का अंतर।"),
    card("DAY / MONTH / YEAR / DATE", "exam", "Date में से दिन / महीना / साल निकालना; साल, महीना, दिन से date बनाना।", "=YEAR(serial_number)   =DATE(year, month, day)",
         [("=YEAR(H6)", "2000"), ("=MONTH(H2)", "8"), ("=DAY(H5)", "30"), ("=DATE(2026,12,29)", "29-12-2026"), ("=DATE(YEAR(H2),12,31)", "31-12-2002"), ("=DATE(YEAR(H2),MONTH(H2)+1,1)", "01-09-2002")],
         "<code>=DATEVALUE(\"15-08-2002\")</code> = text को असली date बनाता है।"),
    card("DATEDIF (उम्र)", "exam", "दो dates के बीच पूरे साल (\"Y\"), महीने (\"M\"), दिन (\"D\"); \"YM\" = साल के बाद बचे महीने, \"MD\" = महीनों के बाद बचे दिन।", "=DATEDIF(start_date, end_date, unit)",
         [("=DATEDIF(H2,DATE(2026,1,1),\"Y\")", "23"), ("=DATEDIF(H2,DATE(2026,1,1),\"YM\")", "4"), ("=DATEDIF(H2,DATE(2026,1,1),\"MD\")", "17"), ("=DATEDIF(H3,DATE(2026,1,1),\"M\")", "275")],
         "उम्र = 23 साल 4 महीने 17 दिन: Y &amp; \" साल \" &amp; YM &amp; \" महीने \" &amp; MD &amp; \" दिन\"। Insert Function list में नहीं दिखता, पर Excel 2013 में चलता है।"),
    card("WEEKDAY / WEEKNUM", "", "हफ़्ते का दिन number में (Sunday = 1 … Saturday = 7); WEEKNUM = साल का हफ़्ता।", "=WEEKDAY(serial_number, [return_type])",
         [("=WEEKDAY(H2)", "5 (Thursday)"), ("=WEEKDAY(H2,2)", "4 (Mon = 1)"), ("=IF(WEEKDAY(H2,2)>5,\"Weekend\",\"Weekday\")", "Weekday"), ("=WEEKNUM(H2)", "33")], "return_type 2 में Saturday = 6, Sunday = 7।"),
    card("EDATE / EOMONTH", "exam", "EDATE = n महीने बाद की date; EOMONTH = महीने की आख़िरी date।", "=EDATE(start_date, months)",
         [("=EDATE(H2,6)", "15-02-2003"), ("=EDATE(H2,60*12)", "15-08-2062 (60 साल)"), ("=EOMONTH(H2,0)", "31-08-2002"), ("=EOMONTH(H2,-1)+1", "01-08-2002 (पहली date)"), ("=DAY(EOMONTH(H2,0))", "31 (महीने के दिन)")], "Result number दिखे तो cell को Date format दें। Retirement date = EDATE(DOB, 60*12)।"),
    card("NETWORKDAYS / WORKDAY", "", "Working days (Sat/Sun छोड़कर) गिनना / n working days बाद की date।", "=NETWORKDAYS(start_date, end_date, [holidays])",
         [("=NETWORKDAYS(H2,H3)", "101"), ("=WORKDAY(H2,10)", "29-08-2002")], "छुट्टियों की list तीसरे argument में दें। दोनों dates गिनी जाती हैं।"),
    card("TIME / HOUR / MINUTE / SECOND", "", "Time बनाना और उसमें से घंटा / मिनट / सेकंड निकालना।", "=TIME(hour, minute, second)",
         [("=TIME(10,30,0)", "10:30 AM"), ("=TIMEVALUE(\"10:30\")", "10:30 AM"), ("=HOUR(\"18:45\")", "18"), ("=MINUTE(\"18:45\")", "45"), ("=SECOND(\"18:45:30\")", "30"), ("=(TIME(17,0,0)-TIME(9,30,0))*24", "7.5 (घंटे)")], "दो times का अंतर दिन का हिस्सा होता है; घंटे चाहिए तो ×24।"),
]))

S.append(("F", "Statistical — गिनती, औसत, बड़ा-छोटा, Rank", "", [
    card("COUNT / COUNTA / COUNTBLANK", "exam", "COUNT = सिर्फ़ numbers; COUNTA = सब भरे cells; COUNTBLANK = खाली cells।", "=COUNTA(value1, [value2], ...)",
         [("=COUNT(E2:E9)", "8"), ("=COUNTA(A1:A9)", "9"), ("=COUNTBLANK(I2:I9)", "8")], "Students गिनने हों तो Name column पर COUNTA।"),
    card("AVERAGE / MEDIAN", "exam", "AVERAGE = औसत; MEDIAN = बीच वाली value।", "=AVERAGE(number1, [number2], ...)",
         [("=AVERAGE(E2:E9)", "66.5"), ("=AVERAGE(F2:F9)", "67.25"), ("=MEDIAN(E2:E9)", "68")], "AVERAGE खाली cells छोड़ देता है, पर 0 वाले cells गिनता है।"),
    card("MAX / MIN", "exam", "सबसे बड़ी / सबसे छोटी value।", "=MAX(number1, [number2], ...)",
         [("=MAX(G2:G9)", "179"), ("=MIN(G2:G9)", "91")], ""),
    card("LARGE / SMALL", "exam", "k-वाँ सबसे बड़ा / सबसे छोटा।", "=LARGE(array, k)",
         [("=LARGE(E2:E9,2)", "85"), ("=SMALL(E2:E9,2)", "47"), ("=LARGE(G2:G9,3)", "164")], "<code>LARGE(range,1)</code> = MAX।"),
    card("RANK", "exam", "List में किसी value का rank (0 / छोड़ें = बड़ा पहले; 1 = छोटा पहले)।", "=RANK(number, ref, [order])",
         [("=RANK(G2,$G$2:$G$9)", "4"), ("=RANK(G6,$G$2:$G$9)", "1"), ("=RANK(G7,$G$2:$G$9,1)", "1")],
         "ref में <b>$</b> लगाना ज़रूरी है, वरना नीचे copy करने पर range खिसक जाएगी।"),
]))

S.append(("G", "Criteria वाले Formulas — COUNTIF, SUMIF, AVERAGEIF", '''<div class="box"><b>Criteria लिखने के नियम</b>
<ul><li>Text या operator वाली condition quotes में: <code>"Jaipur"</code>, <code>"&gt;=80"</code>, <code>"&lt;&gt;M"</code></li>
<li>Cell से condition: <code>"&gt;="&amp;J1</code> (quotes के बाहर &amp; से जोड़ें)</li>
<li>Wildcards: <code>*</code> = कितने भी अक्षर, <code>?</code> = एक अक्षर → <code>"*sharma"</code>, <code>"P*"</code></li>
<li>Text criteria में capital / small का फ़र्क नहीं पड़ता।</li></ul></div>''', [
    card("COUNTIF", "exam", "एक condition पूरी करने वाले cells गिनना।", "=COUNTIF(range, criteria)",
         [("=COUNTIF(C2:C9,\"F\")", "4"), ("=COUNTIF(D2:D9,\"Jaipur\")", "4"), ("=COUNTIF(E2:E9,\">=80\")", "3"), ("=COUNTIF(B2:B9,\"*sharma\")", "2")], ""),
    card("COUNTIFS", "exam", "एक से ज़्यादा conditions (सब सही होनी चाहिए)।", "=COUNTIFS(range1, criteria1, range2, criteria2, ...)",
         [("=COUNTIFS(C2:C9,\"F\",D2:D9,\"Jaipur\")", "2"), ("=COUNTIFS(E2:E9,\">=40\",F2:F9,\">=40\")", "6")], "हर range की size बराबर होनी चाहिए।"),
    card("SUMIF", "exam", "Condition वाली rows का ही जोड़।", "=SUMIF(range, criteria, [sum_range])",
         [("=SUMIF(D2:D9,\"Jaipur\",G2:G9)", "485"), ("=SUMIF(C2:C9,\"M\",E2:E9)", "248"), ("=SUMIF(G2:G9,\">150\")", "519")],
         "sum_range न दें तो range का ही जोड़ होता है।"),
    card("SUMIFS", "exam", "कई conditions के साथ जोड़। ध्यान: यहाँ <b>sum_range पहले</b> आता है।", "=SUMIFS(sum_range, range1, criteria1, ...)",
         [("=SUMIFS(G2:G9,C2:C9,\"M\",D2:D9,\"Kota\")", "119")], ""),
    card("AVERAGEIF / AVERAGEIFS", "", "Condition वाली rows का औसत।", "=AVERAGEIF(range, criteria, [average_range])",
         [("=AVERAGEIF(C2:C9,\"F\",G2:G9)", "135.5"), ("=AVERAGEIFS(E2:E9,C2:C9,\"M\",D2:D9,\"Jaipur\")", "55")], ""),
    card("MAXIFS / MINIFS", "new", "Condition वाली rows में सबसे बड़ा / छोटा।", "=MAXIFS(max_range, range1, criteria1, ...)",
         [("=MAXIFS(G2:G9,C2:C9,\"F\")", "176")], "Excel 2013 में नहीं है।"),
]))

S.append(("H", "Maths — SUMPRODUCT और बाक़ी", "", [
    card("SUMPRODUCT", "", "दो (या ज़्यादा) ranges को row-by-row गुणा करके जोड़ना — जैसे Quantity × Rate का कुल।", "=SUMPRODUCT(array1, [array2], ...)",
         [("=SUMPRODUCT({2,3,5},{10,20,30})", "230"), ("=SUMPRODUCT(B2:B10,C2:C10)", "कुल बिक्री")], "दोनों ranges की size बराबर हो, वरना #VALUE!।"),
    card("GCD / LCM", "", "महत्तम समापवर्तक (HCF) / लघुत्तम समापवर्त्य (LCM)।", "=GCD(number1, [number2], ...)",
         [("=GCD(24,36)", "12"), ("=LCM(4,6)", "12")], ""),
    card("FACT", "", "Factorial: 5! = 5×4×3×2×1।", "=FACT(number)", [("=FACT(5)", "120"), ("=FACT(0)", "1")], ""),
    card("RAND / RANDBETWEEN", "", "Random number (हर बार बदलता है)।", "=RANDBETWEEN(bottom, top)",
         [("=RAND()", "0 से 1 के बीच"), ("=RANDBETWEEN(1,100)", "1 से 100 के बीच")], ""),
]))

S.append(("I", "Lookup — VLOOKUP, HLOOKUP, INDEX + MATCH", "Lookup = किसी ID / नाम से उसी row (या column) की दूसरी जानकारी लाना। Exam में VLOOKUP सबसे ज़्यादा आता है।", [
    card("VLOOKUP", "exam", "Table की <b>पहली column</b> में value खोजो, उसी row की n-वीं column लौटाओ।", "=VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])",
         [("=VLOOKUP(104,A2:H9,2,FALSE)", "Neha Gupta"), ("=VLOOKUP(105,A2:H9,7,FALSE)", "179"), ("=VLOOKUP(102,$A$2:$H$9,4,0)", "Ajmer")],
         "Exact match के लिए आख़िर में <b>FALSE (या 0)</b> ज़रूर लिखें — छोड़ने पर Excel approximate match करता है। Table में $ लगाएँ। Lookup column हमेशा table की पहली column हो।"),
    card("HLOOKUP", "exam", "Table की <b>पहली row</b> में खोजो, नीचे की n-वीं row लौटाओ (data आड़ा हो तब)।", "=HLOOKUP(lookup_value, table_array, row_index_num, [range_lookup])",
         [("=HLOOKUP(\"City\",A1:H9,3,FALSE)", "Ajmer"), ("=HLOOKUP(\"Total\",A1:H9,6,FALSE)", "179")], "row_index_num में heading row भी 1 गिनी जाती है।"),
    card("INDEX + MATCH", "", "MATCH position बताता है, INDEX उस position की value देता है। बाईं ओर की column भी ला सकते हैं (VLOOKUP नहीं ला सकता)।", "=INDEX(return_range, MATCH(lookup_value, lookup_range, 0))",
         [("=MATCH(179,G2:G9,0)", "5"), ("=INDEX(B2:B9,MATCH(179,G2:G9,0))", "Suresh Bairwa")], "MATCH में आख़िरी 0 = exact match।"),
    card("LOOKUP", "", "पुराना simple lookup — lookup range <b>छोटे से बड़े (ascending)</b> क्रम में होनी चाहिए।", "=LOOKUP(lookup_value, lookup_vector, [result_vector])",
         [("=LOOKUP(106,A2:A9,B2:B9)", "Kavita Saini")], "Range sorted न हो तो ग़लत result आ सकता है।"),
    card("XLOOKUP", "new", "VLOOKUP का नया रूप; Not-found message भी साथ में।", "=XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found])",
         [("=XLOOKUP(104,A2:A9,B2:B9,\"Not Found\")", "Neha Gupta")], "सिर्फ़ Excel 2021 / 365 में। Exam PC पर पुराना Excel हो तो VLOOKUP + IFERROR लगाएँ।"),
]))

# ---------- practice ----------
PRACTICE = [
    ("सबके Hindi marks का जोड़", "=SUM(E2:E9)", "532"),
    ("English का औसत, 1 decimal तक", "=ROUND(AVERAGE(F2:F9),1)", "67.3"),
    ("Name column (B2) को Proper case में", "=PROPER(B2)", "Rahul Sharma"),
    ("B4 से फ़ालतू spaces हटाकर Proper case", "=PROPER(TRIM(B4))", "Amit Kumar"),
    ("Name और City जोड़कर: Priya Meena - Ajmer", "=B3&\" - \"&D3", "Priya Meena - Ajmer"),
    ("DOB से जन्म का साल (row 6)", "=YEAR(H6)", "2000"),
    ("दोनों subjects में 40+ हो तो Pass वरना Fail (row 7)", "=IF(AND(E7>=40,F7>=40),\"Pass\",\"Fail\")", "Fail"),
    ("Grade: 160+ A, 120+ B, 80+ C, बाक़ी D (row 8)", "=IF(G8>=160,\"A\",IF(G8>=120,\"B\",IF(G8>=80,\"C\",\"D\")))", "C"),
    ("कितनी लड़कियाँ (F) हैं", "=COUNTIF(C2:C9,\"F\")", "4"),
    ("Jaipur के students का कुल Total", "=SUMIF(D2:D9,\"Jaipur\",G2:G9)", "485"),
    ("Hindi में 80 या ज़्यादा वाले students", "=COUNTIF(E2:E9,\">=80\")", "3"),
    ("Total में दूसरा सबसे बड़ा", "=LARGE(G2:G9,2)", "176"),
    ("Row 9 (Pooja) का Total के हिसाब से rank", "=RANK(G9,$G$2:$G$9)", "3"),
    ("Roll No 107 का City", "=VLOOKUP(107,$A$2:$H$9,4,FALSE)", "Kota"),
    ("Roll No 120 खोजो; न मिले तो Not Found", "=IFERROR(VLOOKUP(120,$A$2:$H$9,2,FALSE),\"Not Found\")", "Not Found"),
    ("सबसे ज़्यादा Total वाले student का नाम", "=INDEX(B2:B9,MATCH(MAX(G2:G9),G2:G9,0))", "Suresh Bairwa"),
]

ERRORS = [
    ("#DIV/0!", "0 या खाली cell से भाग", "=IFERROR(A1/B1,0) या divisor check करें"),
    ("#N/A", "Lookup value नहीं मिली", "Spelling / extra space देखें; IFERROR लगाएँ"),
    ("#VALUE!", "Number की जगह text, या ranges की size अलग", "Data type और ranges जाँचें"),
    ("#REF!", "जिस cell को formula देख रहा था वह delete हो गया / col_index ज़्यादा", "Formula फिर से range के साथ लिखें"),
    ("#NAME?", "Function का नाम ग़लत, text बिना quotes, या पुराने Excel में नया function", "Spelling, \" \" और Excel version देखें"),
    ("#NUM!", "Number गलत (जैसे SQRT(-4))", "Input value ठीक करें"),
    ("#####", "Column छोटा है (error नहीं)", "Column चौड़ा करें (double-click border)"),
]

SHORTCUTS = [
    ("Alt + =", "AutoSum (SUM अपने-आप)"), ("F4", "Reference में $ लगाना / बदलना (A1 → $A$1 → A$1 → $A1)"),
    ("F2", "Cell का formula edit करना"), ("Ctrl + `", "सब cells के formulas दिखाना / छिपाना"),
    ("Ctrl + D / Ctrl + R", "ऊपर वाला formula नीचे / बाएँ वाला दाएँ copy"), ("Ctrl + Enter", "Select किए सब cells में एक साथ भरना"),
    ("Double-click fill handle", "Formula पूरे data तक नीचे भरना"), ("Shift + F3", "Insert Function window"),
    ("Ctrl + ;", "आज की date (fixed)"), ("Ctrl + Shift + %", "Percentage format"),
]

NOT2013 = "CONCAT, TEXTJOIN, IFS, SWITCH, MAXIFS, MINIFS, XLOOKUP, XMATCH, UNIQUE, FILTER, SORT"

# ---------- page ----------
css = open("style.css", encoding="utf-8").read()
out = [f'<!DOCTYPE html><html lang="hi"><head><meta charset="utf-8"><title>Excel Formula Sheet - Samradhi Classes</title><style>{css}</style></head><body>']

out.append(f'''<section class="cover">
<img src="logo.png" class="logo" alt="">
<div class="inst">SAMRADHI CLASSES</div><div class="tag">Typing · Stenography · Efficiency (Word &amp; Excel) · SCTyping App</div>
<h1>Excel Formula Sheet</h1><div class="sub">हिंदी में आसान समझ + Exam वाले examples<br>RSSB LDC / Junior Assistant · Efficiency Test · Computer Exams</div>
<div class="cv-boxes"><div><b>90+</b> formulas और combinations</div><div><b>1</b> sample sheet — हर result Excel में check करें</div><div><b>16</b> practice questions + answers</div></div>
<div class="legend"><span class="badge ok">✔ Excel 2013+</span> Excel 2013 और उसके बाद के सभी versions में चलता है — <b>LDC exam (Excel 2013) के लिए safe</b><br>
<span class="badge exam">★ Exam favourite</span> RSSB-pattern Excel tests में बार-बार आने वाले &nbsp; <span class="badge new">✗ 2013 में नहीं (2016+)</span> exam में इस्तेमाल न करें</div>
<div class="contact"><b>Samradhi Classes</b>, 26, Bairwa Colony, near Shri Ram Marriage Garden, near Sanganer Airport, Sanganer, Jaipur – 302029<br>
Call / WhatsApp: <b>70143 71324</b> &nbsp;·&nbsp; Online tests: <b>sctyping.com</b> &nbsp;·&nbsp; Offline practice: <b>SCTyping app</b> (Windows)</div>
</section>''')

out.append('<section class="page"><h2>विषय-सूची</h2><ol class="toc">'
           '<li>Formula की बुनियादी बातें, $ reference, Sample Sheet</li>'
           + "".join(f"<li>{E(t)}</li>" for _, t, _, _ in S) +
           '<li>Exam combos — मिलाकर लगाने वाले formulas</li><li>Errors और उनका इलाज</li><li>Shortcuts</li><li>Practice Questions + Answer Key</li></ol>'
           f'<div class="box warn"><b>Exam Tip — Excel version:</b> RSSB LDC exam में <b>Excel 2013</b> होता है। इस sheet के <b>✔ Excel 2013+</b> वाले सभी formulas वहाँ चलेंगे। ये functions Excel 2013 में नहीं चलते और <b>#NAME?</b> देंगे: <i>{NOT2013}</i>। इनकी जगह इस sheet में दिए 2013 वाले तरीके इस्तेमाल करें।</div></section>')

out.append('''<section class="page"><h2>0. Formula की बुनियादी बातें</h2>
<div class="grid2"><div class="box"><b>हर formula के नियम</b><ul>
<li>हमेशा <b>=</b> से शुरू करें: <code>=SUM(E2:E9)</code></li>
<li>Range = पहला cell <b>:</b> आख़िरी cell → <code>E2:E9</code></li>
<li>Arguments के बीच <b>comma (,)</b></li>
<li>Text हमेशा <code>"double quotes"</code> में; numbers बिना quotes</li>
<li>जितने ( खोले, उतने ) बंद करें</li>
<li>Formula लिखकर <b>Enter</b>; फिर fill handle से नीचे copy</li></ul></div>
<div class="box"><b>Cell reference — $ का खेल</b>
<table class="mini"><tr><th>लिखें</th><th>Copy करने पर</th></tr>
<tr><td><code>A1</code></td><td>Row और column दोनों बदलेंगे (relative)</td></tr>
<tr><td><code>$A$1</code></td><td>कुछ नहीं बदलेगा (absolute)</td></tr>
<tr><td><code>A$1</code></td><td>Row fixed, column बदलेगा</td></tr>
<tr><td><code>$A1</code></td><td>Column fixed, row बदलेगा</td></tr></table>
<p class="note">उदाहरण: J1 में Maximum marks 200 है → percentage <code>=G2/$J$1</code> लिखकर नीचे copy करें। <b>F4</b> दबाकर $ लगता है।</p></div></div>''' + VIS["$"] + '''
<div class="box"><b>हर formula card कैसे पढ़ें</b><ul>
<li><b>पहली line</b> = हिंदी में काम, <b>English</b> = वही बात English में, <b>कब use करें</b> = किस तरह के सवाल / काम में यह लगता है।</li>
<li><b>समझिए — ऐसा क्यों?</b> = formula का हर हिस्सा क्यों लिखा जाता है (जैसे cube root में 1/3 क्यों, ROUND में 1 / 2 / 0 / −1 का मतलब, VLOOKUP में FALSE क्यों)।</li>
<li>Example के आगे <span class="pq-tag">B·Q3</span> = यही सवाल sctyping.com की <b>Formula Practice</b> में Set B का Q3 है। Card के नीचे उस card के सब practice सवालों के numbers हैं।</li>
<li>Formula Practice में हर सवाल पर <b>📖 Description</b> दबाकर यही समझ वहाँ भी पढ़ सकते हैं, और वहाँ लिखा page number इस किताब का page है।</li></ul></div>
<h3>हमारी Sample Sheet (इस पूरी किताब के examples इसी पर हैं)</h3>
<p class="note">Excel में A1 से यही data टाइप करें (H column में dates dd-mm-yyyy)। B4 में जान-बूझकर फ़ालतू spaces हैं (TRIM के लिए), और B2 small letters में है (PROPER के लिए)।</p>'''
           + sample_table() +
           '<p class="note">G column = <code>=E2+F2</code> (Hindi + English)। Column I खाली है।</p></section>')

for sid, title, intro, cards in S:
    out.append(f'<section class="sec"><span class="mk">@@sec:{sid}@@</span><h2>{sid}. {E(title)}</h2>' + (f'<div class="intro">{intro}</div>' if intro else "") + '<div class="cards">' + "".join(cards) + "</div></section>")

COMBOS = [
    ("Pass / Fail + Division", "=IF(AND(E2>=40,F2>=40),IF(G2>=120,\"First\",\"Second\"),\"Fail\")", "Pass होने पर ही division"),
    ("Total का percentage (Max marks J1 में)", "=ROUND(G2/$J$1*100,2)", "68.5"),
    ("Student database में है या नहीं", "=IF(COUNTIF($A$2:$A$9,K2)>0,\"Found\",\"Not Found\")", "K2 में Roll No"),
    ("Duplicate entry पहचानना", "=IF(COUNTIF($A$2:$A$9,A2)>1,\"Duplicate\",\"\")", ""),
    ("Lookup + साफ़ message", "=IFERROR(VLOOKUP(K2,$A$2:$H$9,2,FALSE),\"Invalid Roll No\")", ""),
    ("नाम का first name", "=LEFT(TRIM(B2),FIND(\" \",TRIM(B2))-1)", "rahul"),
    ("Username बनाना (नाम के 4 अक्षर + roll)", "=LOWER(LEFT(B3,4))&A3", "priy102"),
    ("उम्र (पूरे साल)", "=DATEDIF(H2,TODAY(),\"Y\")", "आज के हिसाब से"),
    ("Rank के साथ topper का नाम", "=INDEX($B$2:$B$9,MATCH(LARGE($G$2:$G$9,1),$G$2:$G$9,0))", "Suresh Bairwa"),
    ("Jaipur की लड़कियों का औसत", "=AVERAGEIFS(G2:G9,C2:C9,\"F\",D2:D9,\"Jaipur\")", "127.5"),
]
out.append('<section class="sec"><span class="mk">@@sec:J@@</span><h2>J. Exam Combos — formulas मिलाकर</h2>'
           '<p class="note">इन combos की practice: sctyping.com → Formula Practice → <b>Set J</b> (Q1–Q8)। जिस formula के आगे tag है (जैसे <span class="pq-tag">J·Q1</span>) वही सवाल वहाँ उसी number पर है।</p>'
           '<table class="list"><tr><th>काम</th><th>Formula</th><th>Result / Note</th></tr>'
           + "".join(f'<tbody class="keep"><tr><td>{a}</td><td><code>{E(b)}</code></td><td>{c}{practice_tags(b)}</td></tr><tr class="pic"><td colspan="3"><span class="pl">चित्र:</span> {pic}</td></tr></tbody>'
                     for (a, b, c), pic in zip(COMBOS, VIS["combo"], strict=True)) + "</table>")
out.append('<h2>K. Errors और उनका इलाज</h2><table class="list"><tr><th>Error</th><th>कब आता है</th><th>क्या करें</th></tr>'
           + "".join(f'<tbody class="keep"><tr><td><code>{E(a)}</code></td><td>{b}</td><td>{c}</td></tr><tr class="pic"><td colspan="3"><span class="pl">उदाहरण:</span> {pic}</td></tr></tbody>'
                     for (a, b, c), pic in zip(ERRORS, VIS["errors"], strict=True)) + "</table>")
out.append('<h2>L. काम के Shortcuts</h2><table class="list"><tr><th>Keys</th><th>काम</th></tr>'
           + "".join(f"<tr><td><b>{E(a)}</b></td><td>{b}</td></tr>" for a, b in SHORTCUTS) + "</table></section>")

out.append('<section class="page"><span class="mk">@@sec:M@@</span><h2>M. Practice Questions (Sample Sheet पर)</h2><p class="note">पहले ख़ुद formula लिखें, फिर अगले page पर answer मिलाएँ। हर result Excel में check करें। ये 16 सवाल sctyping.com → Formula Practice → <b>Set M</b> में इन्हीं numbers (Q1–Q16) पर timer के साथ हैं।</p>'
           + sample_table(small=True) + '<ol class="pq">' + "".join(f"<li>{q}</li>" for q, _, _ in PRACTICE) + "</ol></section>")
out.append('<section class="page"><h2>Answer Key</h2><table class="list"><tr><th>#</th><th>Formula</th><th>Result</th></tr>'
           + "".join(f"<tr><td>{i}</td><td><code>{E(f)}</code></td><td>{r}</td></tr>" for i, (_, f, r) in enumerate(PRACTICE, 1)) + "</table>"
           '<div class="box end"><b>रोज़ practice करें — sctyping.com</b><br>RSSB-pattern Word &amp; Excel efficiency tests, typing tests और live exams — हर test की marking और “Why marks were cut” के साथ। '
           'Internet के बिना practice के लिए <b>SCTyping app</b> (Windows)। <br>Samradhi Classes · Call / WhatsApp <b>70143 71324</b></div></section>')

out.append("</body></html>")
missing = [g["card"] for g in GUIDE["guide"] if g["key"] not in used_cards]
assert not missing, f"guide entries with no card: {missing}"
unused = set(VIS) - used_vis - {"$", "combo", "errors"}
assert not unused, f"pictures with no card: {unused}"
open("excel-formula-sheet.html", "w", encoding="utf-8").write("\n".join(out))
print("ok")

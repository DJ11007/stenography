# "चित्र से समझें" pictures for the formula cards (owner, 8 Dec 2026: students could not follow many formulas from text).
# Every picture is drawn from the booklet's own sample sheet (HEAD / ROWS in build.py), in HTML / SVG, so it prints
# sharp and a cell value can never disagree with the sheet. build.py calls make(HEAD, ROWS) and puts VIS[name] under
# the card with that name.
import html, re

E = html.escape
COLS = "ABCDEFGHIJK"


def make(HEAD, ROWS):
    def raw(ref):
        col, row = ref[0], int(ref[1:])
        i = COLS.index(col)
        if i >= len(HEAD): return ""
        v = HEAD[i] if row == 1 else (ROWS[row - 2][i] if 2 <= row <= len(ROWS) + 1 else "")
        return html.unescape(str(v)) if isinstance(v, str) else v

    def cells(spec, cls):
        """'E2:E9' / 'A5' / 'A5:H5' -> {ref: cls}"""
        m = re.fullmatch(r"([A-K])(\d+)(?::([A-K])(\d+))?", spec)
        c1, r1, c2, r2 = m.group(1), int(m.group(2)), m.group(3) or m.group(1), int(m.group(4) or m.group(2))
        return {f"{c}{r}": cls for c in COLS[COLS.index(c1):COLS.index(c2) + 1] for r in range(r1, r2 + 1)}

    def marks(*pairs):
        out = {}
        for spec, cls in pairs:
            for ref, c in cells(spec, cls).items(): out[ref] = (out.get(ref, "") + " " + c).strip()
        return out

    # ---------- building blocks ----------
    def fx(ref, parts):
        if isinstance(parts, str): parts = [(parts, "")]
        body = "".join(f'<span class="{c}">{E(t)}</span>' if c else E(t) for t, c in parts)
        return f'<div class="fxbar"><span class="fxr">{ref}</span><span class="fxi">fx</span><code>{body}</code></div>'

    def xl(cols, rows, mk=None, extra=None, head=True):
        """A small Excel window: only the given columns / rows; a skipped column or row shows as …"""
        mk, extra = mk or {}, extra or {}
        hc, prev = [], None
        for c in cols:
            if prev and COLS.index(c) - COLS.index(prev) > 1: hc.append(None)
            hc.append(c); prev = c
        hr, prev = [], None
        for r in rows:
            if prev and r - prev > 1: hr.append(None)
            hr.append(r); prev = r
        h = '<table class="xl"><tr><th></th>' + "".join(f"<th>{c or '…'}</th>" for c in hc) + "</tr>"
        for r in hr:
            if r is None:
                h += '<tr class="gap"><td class="rn">…</td>' + "".join("<td></td>" for _ in hc) + "</tr>"; continue
            h += f'<tr><td class="rn">{r}</td>'
            for c in hc:
                if c is None: h += '<td class="gapc">…</td>'; continue
                ref = f"{c}{r}"
                v = extra.get(ref, raw(ref))
                show = E(str(v)).replace("  ", "&nbsp; ") if isinstance(v, str) else str(v)
                cls = mk.get(ref, "") + (" hd" if r == 1 and head and not extra.get(ref) else "") + (" num" if isinstance(v, (int, float)) else "")
                h += f'<td class="{cls.strip()}">{show}</td>'
            h += "</tr>"
        return h + "</table>"

    def steps(items, result=None):
        h = '<ol class="vsteps">' + "".join(f'<li><span class="sn {c}">{i}</span><span>{t}</span></li>' for i, (c, t) in enumerate(items, 1)) + "</ol>"
        if result: h += f'<div class="vres">Result: <b>{result}</b></div>'
        return f'<div class="vside">{h}</div>'

    def vis(*blocks, title="चित्र से समझें"):
        return f'<div class="vis"><div class="vt">{title}</div><div class="vrow">' + "".join(blocks) + "</div></div>"

    def col(*blocks):
        return '<div class="vcol">' + "".join(blocks) + "</div>"

    def box(t, cls=""):
        return f'<span class="vb {cls}">{t}</span>'

    def arrow(t=""):
        return f'<span class="va"><small>{t}</small>→</span>'

    def chain(*parts):
        return '<div class="chain">' + "".join(parts) + "</div>"

    def letters(text, mk=None, start=1, caption=""):
        """Text as letter boxes, position numbers below; spaces shown as ␣."""
        mk = mk or {}
        h = '<div class="lt">' + (f'<div class="ltc">{caption}</div>' if caption else "") + '<div class="ltr">'
        for i, ch in enumerate(text, start):
            sp = ch == " "
            h += f'<span class="lb {mk.get(i, "")}{" sp" if sp else ""}"><b>{"␣" if sp else E(ch)}</b><i>{i}</i></span>'
        return h + "</div></div>"

    def ladder(start, rows, final, taken):
        """IF / Nested IF as a ladder: each condition → हाँ → result, नहीं ↓ to the next one. taken = index of the result reached (len(rows) = the last 'else')."""
        h = f'<div class="ld"><div class="ldstart">{start}</div>'
        for i, (cond, res) in enumerate(rows):
            yes, passed = i == taken, i < taken
            h += (f'<div class="ldrow"><span class="ldq {"on" if i <= taken else "off"}">{cond} ?</span>'
                  f'<span class="ldy {"on" if yes else "off"}">हाँ (TRUE) →</span><span class="vb {"ans" if yes else "dim"}">{res}</span></div>'
                  f'<div class="ldn {"on" if passed or (taken == len(rows) and i == len(rows) - 1) else "off"}">↓ नहीं (FALSE)</div>')
        h += f'<div class="ldrow"><span class="vb {"ans" if taken == len(rows) else "dim"}">{final}</span></div></div>'
        return h

    def numline(lo, hi, ticks, points=(), arcs=(), width=430):
        """Number line (SVG). points: (value, label, colour). arcs: (from, to, label, colour, 'up'|'down')."""
        X = lambda v: 25 + (v - lo) / (hi - lo) * (width - 50)
        colours = {"g": "#16a34a", "r": "#dc2626", "b": "#2563eb", "a": "#d97706", "v": "#7c3aed"}
        # Every arc goes ABOVE the line, each one higher than the last, with its label over its top; the tick labels
        # and then the points' labels go below the line, so no two labels share a row.
        n = len(arcs)
        top_peak = 24 + 26 * (n - 1)
        Y = 26 + top_peak + 14 * (n - 1)
        height = Y + 48
        s = f'<svg class="nl" viewBox="0 0 {width} {height}" width="{width}" height="{height}" xmlns="http://www.w3.org/2000/svg"><defs>'
        s += "".join(f'<marker id="ah{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{v}"/></marker>' for k, v in colours.items())
        s += f'</defs><line x1="10" y1="{Y}" x2="{width - 10}" y2="{Y}" stroke="#475569" stroke-width="1.5"/>'
        for v, lab in ticks:
            s += f'<line x1="{X(v):.1f}" y1="{Y - 6}" x2="{X(v):.1f}" y2="{Y + 6}" stroke="#475569" stroke-width="1.5"/><text x="{X(v):.1f}" y="{Y + 20}" text-anchor="middle" font-size="11" fill="#334155" font-family="Consolas">{E(lab)}</text>'
        for i, (a, b, lab, c, _way) in enumerate(arcs):
            x1, x2 = X(a), X(b)
            peak = 24 + 26 * i  # height of the arc's top above the line
            mid = (x1 + x2) / 2
            s += f'<path d="M{x1:.1f},{Y - 6} Q{mid:.1f},{Y - 6 - 2 * peak} {x2:.1f},{Y - 6}" fill="none" stroke="{colours[c]}" stroke-width="1.8" marker-end="url(#ah{c})"/>'
            # labels sit in their own rows above the highest arc (the highest arc's label lowest), so an arc never crosses one
            s += f'<text x="{mid:.1f}" y="{Y - 10 - top_peak - 14 * (n - 1 - i):.1f}" text-anchor="middle" font-size="10.5" font-weight="700" fill="{colours[c]}" font-family="Segoe UI, Nirmala UI">{E(lab)}</text>'
        for v, lab, c in points:
            s += f'<circle cx="{X(v):.1f}" cy="{Y}" r="5" fill="{colours[c]}" stroke="#fff" stroke-width="1.5"/>'
            if lab: s += f'<text x="{X(v):.1f}" y="{Y + 38}" text-anchor="middle" font-size="10.5" font-weight="700" fill="{colours[c]}" font-family="Consolas">{E(lab)}</text>'
        return s + "</svg>"

    def table(headers, rows, mk=None, cls="vtab"):
        """A plain small table; mk: {(row_index, col_index): class} or {row_index: class}."""
        mk = mk or {}
        h = f'<table class="{cls}"><tr>' + "".join(f"<th>{x}</th>" for x in headers) + "</tr>"
        for i, r in enumerate(rows):
            h += f'<tr class="{mk.get(i, "")}">' + "".join(f'<td class="{mk.get((i, j), "")}">{x}</td>' for j, x in enumerate(r)) + "</tr>"
        return h + "</table>"

    B = lambda t: f"<b>{t}</b>"
    V = {}
    rows_all = list(range(1, 10))

    # ---------- A. Arithmetic ----------
    V["+  -  *  /  ^  %"] = vis(
        col(B("=10+20/2"), chain(box("10+<u>20/2</u>"), arrow("पहले /"), box("10+10"), arrow("फिर +"), box("20", "ans"))),
        col(B("=(10+20)/2"), chain(box("<u>(10+20)</u>/2"), arrow("पहले ( )"), box("30/2"), arrow("फिर /"), box("15", "ans"))),
        steps([("b", "क्रम: <b>( )</b> → <b>^</b> → <b>* /</b> → <b>+ −</b>"), ("a", "Bracket लगाने से जवाब बदल जाता है")]))
    V["MOD"] = vis(
        col(B("25 ÷ 4"), chain(box("25", "rng"), arrow("4-4 के गट्ठे"), box("4 × <b>6</b> = 24", "key"), arrow("बचा"), box("<b>1</b>", "ans"))),
        steps([("a", "<code>=QUOTIENT(25,4)</code> = <b>6</b> (कितने पूरे गट्ठे)"), ("g", "<code>=MOD(25,4)</code> = <b>1</b> (जो बचा = शेषफल)"), ("b", "जाँच: 4 × 6 + 1 = 25")]))

    # ---------- B. Rounding ----------
    V["ROUND"] = vis(
        col(letters("67.249", {1: "dim", 2: "dim", 3: "dim", 4: "sel", 5: "key", 6: "dim"}, caption="<code>=ROUND(67.249,1)</code>: 1 decimal रखना है → अगला अंक देखो"),
            letters("67.25", {4: "sel", 5: "key"}, caption="<code>=ROUND(67.25,1)</code>")),
        numline(67.2, 67.3, [(67.2, "67.2"), (67.25, "67.25"), (67.3, "67.3")], points=[(67.249, "67.249", "r"), (67.25, "", "g")],
                arcs=[(67.249, 67.2, "4 → नीचे", "r", "down"), (67.25, 67.3, "5 → ऊपर", "g", "up")], width=330),
        steps([("a", "पीला अंक = हटने वाला <b>पहला</b> अंक"), ("r", "4 या कम → नीचे: <b>67.2</b>"), ("g", "5 या ज़्यादा → ऊपर: <b>67.3</b>")]))
    V["ROUNDUP / ROUNDDOWN"] = vis(
        numline(67.2, 67.3, [(67.2, "67.2"), (67.25, "67.25"), (67.3, "67.3")], points=[(67.21, "67.21", "g"), (67.29, "67.29", "r")],
                arcs=[(67.21, 67.3, "ROUNDUP: हमेशा ऊपर", "g", "up"), (67.29, 67.2, "ROUNDDOWN: हमेशा नीचे", "r", "down")], width=360),
        steps([("g", "67.21 पास है 67.2 के, फिर भी ROUNDUP = <b>67.3</b>"), ("r", "67.29 पास है 67.3 के, फिर भी ROUNDDOWN = <b>67.2</b>"), ("b", "अगला अंक नहीं देखा जाता")]))
    V["INT / TRUNC"] = vis(
        numline(-13, -12, [(-13, "-13"), (-12.5, "-12.5"), (-12, "-12")], points=[(-12.9, "-12.9", "b")],
                arcs=[(-12.9, -13, "INT: नीचे (बाएँ)", "r", "up"), (-12.9, -12, "TRUNC: decimal काटो", "g", "down")], width=360),
        steps([("r", "<code>=INT(-12.9)</code> = <b>-13</b> — number line पर बाईं ओर (छोटा)"), ("g", "<code>=TRUNC(-12.9)</code> = <b>-12</b> — सिर्फ़ .9 काट दिया"), ("b", "Positive में दोनों एक जैसे: 12.9 → 12")]))
    V["CEILING / FLOOR"] = vis(
        numline(40, 50, [(40, "40"), (45, "45"), (50, "50")], points=[(43, "43", "b"), (47, "47", "v")],
                arcs=[(43, 50, "CEILING(43,10) → 50", "g", "up"), (47, 40, "FLOOR(47,10) → 40", "r", "down")], width=360),
        steps([("g", "CEILING = अगला 10 का multiple <b>ऊपर</b>"), ("r", "FLOOR = पिछला 10 का multiple <b>नीचे</b>"), ("b", "पास-दूर से फ़र्क नहीं पड़ता (43 भी 50 बनता है)")]))
    V["MROUND"] = vis(
        numline(20, 25, [(20, "20"), (22.5, "22.5"), (25, "25")], points=[(22, "22", "r"), (23, "23", "g")],
                arcs=[(23, 25, "23 → 25 (पास)", "g", "up"), (22, 20, "22 → 20 (पास)", "r", "down")], width=330),
        steps([("b", "5 के multiples: 20 और 25; बीच = 22.5"), ("g", "<code>=MROUND(23,5)</code> = <b>25</b>"), ("r", "<code>=MROUND(22,5)</code> = <b>20</b>")]))

    # ---------- C. Text ----------
    V["UPPER / LOWER / PROPER"] = vis(
        col(chain(box("rahul sharma", "rng"), arrow("PROPER"), box("<b>R</b>ahul <b>S</b>harma", "ans")),
            chain(box("Ajmer", "rng"), arrow("UPPER"), box("AJMER", "ans")),
            chain(box("Priya Meena", "rng"), arrow("LOWER"), box("priya meena", "ans"))),
        steps([("g", "PROPER: हर <b>शब्द</b> का पहला अक्षर capital, बाक़ी small"), ("b", "UPPER सब capital, LOWER सब small")]))
    V["TRIM"] = vis(
        col(letters(" amit  kumar ", {1: "del", 6: "del", 13: "del"}, caption="B4 (13 अक्षर) — लाल spaces फ़ालतू हैं"),
            letters("amit kumar", {5: "sel"}, caption="<code>=TRIM(B4)</code> → 10 अक्षर")),
        steps([("r", "शुरू और आख़िर के spaces हट गए"), ("g", "बीच के 2 spaces का <b>1</b> रह गया"), ("b", "<code>=LEN(TRIM(B4))</code> = 10")]))
    V["LEFT / RIGHT / MID"] = vis(
        col(letters("Priya Meena", {1: "key", 2: "key", 3: "key", 4: "key", 5: "key", 7: "sel", 8: "sel", 9: "sel", 10: "sel", 11: "sel"}, caption="B3 = Priya Meena")),
        steps([("a", "<code>=LEFT(B3,5)</code> = बाएँ से 5 → <b>Priya</b>"), ("g", "<code>=MID(B3,7,5)</code> = 7वें अक्षर से 5 → <b>Meena</b>"), ("b", "<code>=RIGHT(B3,5)</code> = दाएँ से 5 → <b>Meena</b>"), ("r", "Space (6) भी एक अक्षर गिना जाता है")]))
    V["LEN"] = vis(
        letters("Priya Meena", {6: "key"}, caption="<code>=LEN(B3)</code>: आख़िरी box का number = कुल अक्षर"),
        steps([("g", "Result = <b>11</b> (space सहित)"), ("a", "Space हटाकर 10 → 11 − 10 + 1 = <b>2 शब्द</b>")]))
    V["CONCATENATE  /  &"] = vis(
        chain(box("Priya Meena", "rng"), arrow("&amp;"), box('" ("', "key"), arrow("&amp;"), box("Ajmer", "rng"), arrow("&amp;"), box('")"', "key"), arrow("="), box("Priya Meena (Ajmer)", "ans")),
        steps([("b", "नीले = cells (B3, D3)"), ("a", "पीले = अपना text, quotes में — space भी इसी में")]))
    V["FIND / SEARCH"] = vis(
        col(letters("Priya Meena", {1: "sel", 2: "sel", 3: "sel", 4: "sel", 5: "sel", 6: "key", 7: "rng", 8: "rng", 9: "rng", 10: "rng", 11: "rng"}, caption="B3 = Priya Meena")),
        steps([("a", '<code>=FIND(" ",B3)</code> = space कहाँ है → <b>6</b>'), ("g", "First name = <code>LEFT(B3, 6−1)</code> → <b>Priya</b>"),
               ("b", "Surname = <code>RIGHT(B3, 11−6)</code> → <b>Meena</b>")]))
    V["SUBSTITUTE / REPLACE"] = vis(
        col(chain(box("Pooja <s>Sharma</s>", "rng"), arrow("SUBSTITUTE"), box("Pooja <b>Verma</b>", "ans")),
            chain(letters("2024BSC", {1: "del", 2: "del", 3: "del", 4: "del"}), arrow("REPLACE(…,1,4,\"2026\")"), box("<b>2026</b>BSC", "ans"))),
        steps([("g", "SUBSTITUTE: <b>शब्द</b> ढूँढ़कर बदलो"), ("r", "REPLACE: <b>position</b> 1 से 4 अक्षर हटाकर नया text")]))
    V["TEXT / FIXED / VALUE"] = vis(
        col(chain(box("15-08-2002", "rng"), arrow('"dd-mmm-yyyy"'), box("15-Aug-2002", "ans")),
            chain(box("15-08-2002", "rng"), arrow('"dddd"'), box("Thursday", "ans")),
            chain(box("1234.5", "rng"), arrow('"#,##0.00"'), box("1,234.50", "ans"))),
        steps([("b", "Value वही, <b>दिखने</b> का तरीका format_text तय करता है"), ("a", "Result text बन जाता है (बाईं ओर aligned)")]))

    # ---------- D. Logical ----------
    V["IF"] = vis(
        ladder("G2 = <b>137</b>", [("137 &gt;= 100", '"Pass"')], '"Fail"', 0),
        steps([("b", "Condition जाँचो: 137 ≥ 100 → TRUE"), ("g", "TRUE → दूसरा argument: <b>Pass</b>"), ("r", "FALSE होता तो तीसरा: Fail")]))
    V["Nested IF"] = vis(
        ladder("G2 = <b>137</b>", [("137 &gt;= 160", '"A"'), ("137 &gt;= 120", '"B"'), ("137 &gt;= 80", '"C"')], '"D"', 1),
        steps([("r", "पहली condition FALSE → अगले IF पर"), ("g", "दूसरी TRUE → <b>B</b>, आगे की conditions देखी ही नहीं जातीं"), ("b", "इसीलिए बड़ी condition (160) पहले लिखें")]))
    V["AND / OR / NOT / XOR"] = vis(
        table(["Condition (row 2)", "जाँच", ""], [["E2 &gt;= 40", "72 ≥ 40", "TRUE"], ["F2 &gt;= 40", "65 ≥ 40", "TRUE"]], {(0, 2): "ok", (1, 2): "ok"}),
        col(chain(box("AND(TRUE, TRUE)"), arrow(), box("TRUE", "ans")), chain(box("AND(TRUE, <s>FALSE</s>)"), arrow(), box("FALSE", "dim")),
            chain(box("OR(FALSE, TRUE)"), arrow(), box("TRUE", "ans"))),
        steps([("g", "AND: <b>सब</b> TRUE हों तभी TRUE"), ("b", "OR: <b>कोई एक</b> TRUE काफ़ी")]))
    V["IFERROR / IFNA / ISERROR"] = vis(
        chain(box("VLOOKUP(110, …)", "rng"), arrow("110 नहीं मिला"), box("#N/A", "del"), arrow("IFERROR"), box('"Not Found"', "ans")),
        steps([("r", "Error आया तो Excel #N/A दिखाता"), ("g", "IFERROR उसकी जगह अपना message दिखाता है"), ("b", "Error न हो तो असली result ही दिखता है")]))

    # ---------- E. Date ----------
    V["TODAY / NOW"] = vis(
        chain(box("15-08-2002<br><small>H2</small>", "rng"), arrow("140 दिन"), box("02-01-2003<br><small>H3</small>", "rng")),
        steps([("b", "Date असल में number है (दिन गिनती)"), ("g", "<code>=H3-H2</code> या <code>=DAYS(H3,H2)</code> = <b>140</b>"), ("a", "<code>=H2+30</code> = 30 दिन बाद की date")]))
    V["DAY / MONTH / YEAR / DATE"] = vis(
        col(chain(box("<b>15</b>", "key"), box("<b>08</b>", "rng"), box("<b>2002</b>", "ans")), '<div class="note">H2 = 15-08-2002</div>'),
        steps([("a", "<code>=DAY(H2)</code> = 15"), ("b", "<code>=MONTH(H2)</code> = 8"), ("g", "<code>=YEAR(H2)</code> = 2002"), ("v", "<code>=DATE(2002,8,15)</code> तीनों जोड़कर वापस date")]))
    V["DATEDIF (उम्र)"] = vis(
        chain(box("15-08-2002", "rng"), arrow("<b>23</b> साल (\"Y\")"), box("15-08-2025"), arrow("<b>4</b> महीने (\"YM\")"), box("15-12-2025"), arrow("<b>17</b> दिन (\"MD\")"), box("01-01-2026", "rng")),
        steps([("b", "पहले पूरे साल, फिर बचे महीने, फिर बचे दिन"), ("g", "उम्र = <b>23 साल 4 महीने 17 दिन</b>")]))
    V["WEEKDAY / WEEKNUM"] = vis(
        table(["", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], [["WEEKDAY(H2)", 1, 2, 3, 4, "<b>5</b>", 6, 7], ["WEEKDAY(H2,<b>2</b>)", 7, 1, 2, 3, "<b>4</b>", 5, 6]],
              {(0, 5): "ans", (1, 5): "ans"}),
        steps([("g", "15-08-2002 = Thursday"), ("b", "बिना return_type: Sunday = 1"), ("a", "return_type 2: Monday = 1 → Sat 6, Sun 7")]))
    V["EDATE / EOMONTH"] = vis(
        col(chain(box("15-08-2002", "rng"), arrow("EDATE(H2,6)"), box("15-02-2003", "ans")),
            chain(box("15-08-2002", "rng"), arrow("EOMONTH(H2,0)"), box("31-08-2002", "ans")),
            chain(box("15-08-2002", "rng"), arrow("EOMONTH(H2,-1)+1"), box("01-08-2002", "ans"))),
        steps([("g", "EDATE: उतने <b>महीने</b> आगे, तारीख़ वही"), ("b", "EOMONTH: महीने का <b>आख़िरी</b> दिन (0 = यही महीना, −1 = पिछला)")]))

    # ---------- F. Statistical ----------
    V["COUNT / COUNTA / COUNTBLANK"] = vis(
        xl("AE", rows_all, marks(("A1", "key"), ("A2:A9", "rng"), ("E2:E9", "rng"))),
        steps([("b", "<code>=COUNT(E2:E9)</code> = <b>8</b> (सब numbers)"), ("a", "<code>=COUNTA(A1:A9)</code> = <b>9</b> — heading “Roll No” (text) भी गिना"), ("r", "<code>=COUNT(A1:A9)</code> = 8 — text नहीं गिना")]))
    V["AVERAGE / MEDIAN"] = vis(
        col('<div class="ltc">Hindi (E2:E9), छोटे से बड़े क्रम में:</div>',
            chain(*[box(f"<b>{v}</b>" if v in (64, 72) else str(v), "key" if v in (64, 72) else "") for v in (38, 47, 55, 64, 72, 80, 85, 91)])),
        steps([("b", "AVERAGE = 532 ÷ 8 = <b>66.5</b>"), ("a", "MEDIAN = बीच वाले दो (64, 72) का औसत = <b>68</b>")]))
    V["LARGE / SMALL"] = vis(
        table(["k", "1", "2", "3", "4", "5", "6", "7", "8"], [["बड़े से छोटा", 91, "<b>85</b>", 80, 72, 64, 55, 47, 38], ["छोटे से बड़ा", 38, "<b>47</b>", 55, 64, 72, 80, 85, 91]],
              {(0, 2): "ans", (1, 2): "ans"}),
        steps([("g", "<code>=LARGE(E2:E9,2)</code> = दूसरा सबसे बड़ा = <b>85</b>"), ("b", "<code>=SMALL(E2:E9,2)</code> = दूसरा सबसे छोटा = <b>47</b>")]))
    V["RANK"] = vis(
        table(["Rank", "Total (G)", "Name"], [[1, 179, "Suresh Bairwa"], [2, 176, "Priya Meena"], [3, 164, "Pooja Sharma"], ["<b>4</b>", "<b>137</b>", "<b>rahul sharma</b> (G2)"], [5, 119, "Manoj Yadav"], ["…", "…", "…"]], {3: "ansrow"}),
        steps([("b", "Excel पूरी list को बड़े से छोटे क्रम में देखता है"), ("g", "<code>=RANK(G2,$G$2:$G$9)</code> = <b>4</b>"), ("a", "$ ताकि नीचे copy करने पर list न खिसके")]))

    # ---------- G. Criteria ----------
    V["COUNTIF"] = vis(
        xl("BC", rows_all, marks(("C2:C9", "rng"), ("C3", "ok"), ("C5", "ok"), ("C7", "ok"), ("C9", "ok"))),
        steps([("b", 'Range C2:C9 की हर cell को "F" से मिलाओ'), ("g", "✔ वाली cells गिनो"), ("a", "4 cells मिलीं")], result="4"))
    V["COUNTIFS"] = vis(
        xl("BCD", rows_all, marks(("C2:C9", "rng"), ("D2:D9", "rng"), ("C3", "half"), ("C5", "half"), ("D2", "half"), ("D4", "half"), ("C7", "ok"), ("D7", "ok"), ("C9", "ok"), ("D9", "ok"))),
        steps([("b", 'C में "F" <b>और</b> D में "Jaipur"'), ("a", "पीले = सिर्फ़ एक condition पूरी (नहीं गिने)"), ("g", "दोनों ✔ वाली rows: 7 और 9")], result="2"))
    V["SUMIF"] = vis(
        xl("BDG", rows_all, marks(("D2:D9", "rng"), ("D2", "ok"), ("D4", "ok"), ("D7", "ok"), ("D9", "ok"), ("G2", "ans"), ("G4", "ans"), ("G7", "ans"), ("G9", "ans"))),
        steps([("b", 'D2:D9 में "Jaipur" ढूँढ़ो (range)'), ("g", "उन्हीं rows का G जोड़ो (sum_range)"), ("a", "137 + 93 + 91 + 164")], result="485"))
    V["SUMIFS"] = vis(
        xl("CDG", rows_all, marks(("C2:C9", "rng"), ("D2:D9", "rng"), ("C8", "ok"), ("D8", "ok"), ("G8", "ans"))),
        steps([("g", "पहले sum_range (G), फिर range–criteria के जोड़े"), ("b", 'C = "M" <b>और</b> D = "Kota" → सिर्फ़ row 8')], result="119"))
    V["AVERAGEIF / AVERAGEIFS"] = vis(
        xl("BCG", rows_all, marks(("C2:C9", "rng"), ("C3", "ok"), ("C5", "ok"), ("C7", "ok"), ("C9", "ok"), ("G3", "ans"), ("G5", "ans"), ("G7", "ans"), ("G9", "ans"))),
        steps([("b", 'C = "F" वाली rows'), ("g", "उनका G: 176 + 111 + 91 + 164 = 542"), ("a", "542 ÷ 4")], result="135.5"))

    # ---------- H. Maths ----------
    V["SUMPRODUCT"] = vis(
        table(["array1", "×", "array2", "=", ""], [[2, "×", 10, "=", 20], [3, "×", 20, "=", 60], [5, "×", 30, "=", 150], ["", "", "", "जोड़", "<b>230</b>"]], {(3, 4): "ans"}),
        steps([("b", "हर row में गुणा"), ("g", "फिर सबका जोड़ — Quantity × Rate का कुल बिक्री")]))

    # ---------- I. Lookup ----------
    V["VLOOKUP"] = vis(
        col(fx("J2", [("=VLOOKUP(", ""), ("104", "fb"), (",", ""), ("A2:H9", "fa"), (",", ""), ("2", "fg"), (",FALSE)", "")]),
            xl("ABCD", [1, 2, 3, 4, 5, 6, 9], marks(("A2:A9", "rng"), ("A5:D5", "key"), ("B5", "ans")))),
        steps([("b", "Table की <b>पहली column</b> (A) में 104 खोजो"), ("a", "104 row 5 में मिला"), ("g", "उसी row की <b>2nd</b> column (B) लाओ")], result="Neha Gupta"))
    V["HLOOKUP"] = vis(
        col(fx("J2", [("=HLOOKUP(", ""), ('"City"', "fb"), (",", ""), ("A1:H9", "fa"), (",", ""), ("3", "fg"), (",FALSE)", "")]),
            xl("ABCD", [1, 2, 3, 4], marks(("A1:H1", "rng"), ("D1:D3", "key"), ("D3", "ans")))),
        steps([("b", "Table की <b>पहली row</b> (headings) में City खोजो → column D"), ("a", "उसी column में नीचे जाओ: heading = 1, फिर 2, 3"), ("g", "3rd row = D3")], result="Ajmer"))
    V["INDEX + MATCH"] = vis(
        xl("BG", rows_all, marks(("G2:G9", "rng"), ("G6", "key"), ("B2:B9", "rng2"), ("B6", "ans"))),
        steps([("b", "<code>MATCH(179,G2:G9,0)</code>: 179 list में <b>5वें</b> नंबर पर (G6)"), ("g", "<code>INDEX(B2:B9, 5)</code>: B list का 5वाँ = B6"), ("a", "B, G के बाईं ओर है — VLOOKUP यह नहीं कर सकता")], result="Suresh Bairwa"))

    # ---------- page 0: the $ reference ----------
    V["$"] = vis(
        xl("GJ", [1, 2, 3, 4], marks(("J1", "key"), ("G2:G4", "rng")), extra={"J1": 200, "J2": "=G2/$J$1", "J3": "=G3/$J$1", "J4": "=G4/$J$1"}),
        steps([("b", "J2 का formula नीचे copy किया: <b>G2 → G3 → G4</b> बदलता गया (relative)"), ("a", "<b>$J$1</b> हर row में वही रहा (absolute) — सबको 200 से भाग"),
               ("r", "$ न लगाते तो J3 में G3/J2, J4 में G4/J3 — ग़लत!")]), title="चित्र से समझें — copy करने पर क्या बदलता है")
    return V

// Formula guide (owner, 8 Dec 2026): for every card of the Samradhi Classes "Excel Formula Sheet" booklet, an easy
// meaning in English and Hindi, when to use it, and a "समझिए — ऐसा क्यों?" explanation of every part of the formula
// (why ^(1/3) is a cube root, what ROUND's 1 / 2 / 0 / -1 mean, why VLOOKUP ends with FALSE ...).
// One source for both places: the booklet (docs/excel-booklet/build.py reads it through export-guide.mjs) and the
// 📖 Description panel of Formula Practice. No answers of the practice questions live here, so client code may import it.
import { FORMULA_BOOKLET_PAGES } from "./formula-booklet-pages.ts";

export type GuideEntry = {
  key: string; // stable id: page markers in the booklet, links from the practice questions
  card: string; // the booklet card's title, exactly as build.py prints it
  section: string; // booklet section A … I
  fns: string[]; // functions / operators the card teaches ("ROOT" = a root written as ^(1/n))
  syntax: string;
  en: string; // easy meaning, English
  hi: string; // easy meaning, Hindi
  use: string; // when / where to use it (Hindi + English words, as students speak)
  why: string[]; // every part of the formula explained, step by step
};

export const FORMULA_GUIDE: GuideEntry[] = [
  // ---------------- A. Arithmetic ----------------
  {
    key: "operators", card: "+  -  *  /  ^  %", section: "A", fns: ["+", "-", "*", "/", "^", "%"],
    syntax: "=E2+F2   =G2/2   =E2^2   =G2*10%",
    en: "The basic maths signs: + add, - subtract, * multiply, / divide, ^ power, % percent. Every formula starts with =.",
    hi: "Basic गणित के चिह्न: + जोड़, - घटाना, * गुणा, / भाग, ^ घात (power), % प्रतिशत। हर formula = से शुरू होता है।",
    use: "जब दो-चार cells का सीधा हिसाब करना हो — Total, आधा, square, 10% bonus, अंतर। बड़ी range जोड़नी हो तो SUM बेहतर है।",
    why: [
      "Computer में गुणा का चिह्न × नहीं, <b>*</b> (star) है, और भाग का ÷ नहीं, <b>/</b> (slash) है — keyboard पर × और ÷ नहीं होते।",
      "<b>^</b> (caret, Shift + 6) = घात। <code>=E2^2</code> मतलब E2 × E2 (square), <code>=E2^3</code> = E2 × E2 × E2 (cube)। घात का number बताता है कि number को ख़ुद से कितनी बार गुणा करना है।",
      "<b>%</b> का मतलब है ÷ 100। इसलिए <code>=G2*10%</code> = G2 × 10 ÷ 100 = G2 का 10%। <code>=G2*0.1</code> भी यही है।",
      "<b>BODMAS / क्रम:</b> Excel पहले ( ) हल करता है, फिर ^, फिर * और /, आख़िर में + और -। <code>=10+20/2</code> = 10 + 10 = 20, पर <code>=(10+20)/2</code> = 15। जहाँ पहले जोड़ना हो, वहाँ bracket लगाएँ।",
      "<b>= क्यों?</b> = देखकर Excel समझता है कि यह हिसाब है, text नहीं। = के बिना E2+F2 सिर्फ़ text की तरह लिखा रह जाएगा।",
    ],
  },
  {
    key: "sum", card: "SUM", section: "A", fns: ["SUM"],
    syntax: "=SUM(number1, [number2], ...)",
    en: "Adds numbers, cells or whole ranges together.",
    hi: "Numbers, cells या पूरी range का जोड़ करता है।",
    use: "Total marks, कुल salary, किसी column का जोड़ — जब कई cells जोड़ने हों। Shortcut: Alt + =।",
    why: [
      "<b>Range E2:E9</b> का मतलब है E2 से E9 तक के सारे cells (E2, E3 … E9)। <b>:</b> (colon) = “से … तक”।",
      "<b>Comma (,)</b> अलग-अलग चीज़ें जोड़ता है: <code>=SUM(E2:E9,F2:F9)</code> = पहली range + दूसरी range।",
      "<code>=E2+E3+…+E9</code> लिखने से SUM छोटा और सुरक्षित है — बीच में row जोड़ने पर भी range बढ़ जाती है।",
      "Range में कोई text हो तो SUM उसे छोड़ देता है (0 मान लेता है), error नहीं देता। पर <code>=E2+B2</code> (B2 में text) #VALUE! देगा।",
    ],
  },
  {
    key: "product", card: "PRODUCT", section: "A", fns: ["PRODUCT"],
    syntax: "=PRODUCT(number1, [number2], ...)",
    en: "Multiplies all the given numbers together.",
    hi: "दिए गए सब numbers का आपस में गुणा करता है।",
    use: "जब कई numbers या पूरी range का गुणा चाहिए — जैसे length × width × height, या किसी value को दो-तीन rates से गुणा करना।",
    why: [
      "<code>=PRODUCT(2,3,4)</code> = 2 × 3 × 4 = 24 — यह <code>=2*3*4</code> जैसा ही है, बस लंबी list में आसान है।",
      "खाली cell को PRODUCT छोड़ देता है (उसे 0 नहीं मानता, वरना जवाब 0 हो जाता)। पर <code>=E2*K2</code> में खाली K2 = 0 बनकर जवाब 0 देगा।",
      "<b>SUMPRODUCT</b> अलग है: वह दो ranges को row-by-row गुणा करके फिर जोड़ता है (Section H)।",
    ],
  },
  {
    key: "abs", card: "ABS", section: "A", fns: ["ABS"],
    syntax: "=ABS(number)",
    en: "Gives the absolute value: the number without its minus sign.",
    hi: "Number का minus (−) हटाकर उसकी positive value देता है।",
    use: "दो numbers का अंतर (difference) चाहिए और यह फ़र्क नहीं पड़ता कि कौन बड़ा है — जैसे दो students के marks का अंतर।",
    why: [
      "Absolute value = 0 से दूरी। −50 भी 0 से 50 दूर है, इसलिए <code>=ABS(-50)</code> = 50।",
      "<code>=E2-E4</code> = 72 − 38 = 34, पर <code>=E4-E2</code> = −34। <code>=ABS(E4-E2)</code> दोनों हालत में 34 देता है।",
    ],
  },
  {
    key: "mod", card: "MOD", section: "A", fns: ["MOD"],
    syntax: "=MOD(number, divisor)",
    en: "Gives the remainder left after dividing one number by another.",
    hi: "भाग देने के बाद बचा शेषफल (remainder) देता है।",
    use: "Even / Odd पहचानना, कोई number किसी से पूरा कटता है या नहीं, हर n-वीं row चुनना, decimal हिस्सा निकालना।",
    why: [
      "<b>number</b> = भाज्य (जिसे बाँटना है), <b>divisor</b> = भाजक (जिससे बाँटना है)। <code>=MOD(10,3)</code>: 10 ÷ 3 = 3, बचा 1 → जवाब 1।",
      "<b>Even / Odd:</b> हर even number 2 से पूरा कटता है (शेषफल 0), हर odd का शेषफल 1 बचता है। इसलिए <code>=IF(MOD(A2,2)=0,\"Even\",\"Odd\")</code>।",
      "<b>पूरा कटता है?</b> MOD(x,n) = 0 मतलब x, n का multiple है। <code>=MOD(51,3)</code> = 0 क्योंकि 51 = 3 × 17।",
      "<b>भाज्य = भाजक × भागफल + शेषफल</b> (25 = 4 × 6 + 1)। इसी से भाजक = (भाज्य − शेषफल) ÷ भागफल = (25 − 1) ÷ 6 = 4।",
      "<b>Decimal हिस्सा:</b> किसी number को 1 से भाग दें तो शेषफल उसका decimal हिस्सा होता है: <code>=MOD(12.75,1)</code> = 0.75।",
    ],
  },
  {
    key: "quotient", card: "QUOTIENT", section: "A", fns: ["QUOTIENT"],
    syntax: "=QUOTIENT(numerator, denominator)",
    en: "Divides and keeps only the whole-number part of the answer.",
    hi: "भाग देकर जवाब का सिर्फ़ पूरा (integer) हिस्सा रखता है, decimal हटा देता है।",
    use: "कितने पूरे packets / boxes / teams बनेंगे — जैसे 25 students, 4-4 की team → कितनी पूरी teams।",
    why: [
      "<b>numerator</b> = ऊपर वाला number (भाज्य), <b>denominator</b> = नीचे वाला (भाजक)। <code>=QUOTIENT(25,4)</code>: 25 ÷ 4 = 6.25 → पूरा हिस्सा 6।",
      "<code>=25/4</code> पूरा जवाब (6.25) देता है; QUOTIENT सिर्फ़ 6। दोनों का अंतर = decimal हिस्सा: <code>=25/4-QUOTIENT(25,4)</code> = 0.25।",
      "QUOTIENT = भागफल, MOD = शेषफल — दोनों मिलकर पूरा भाग बताते हैं: 25 = 4 × 6 + 1।",
    ],
  },
  {
    key: "power-root", card: "POWER / SQRT / मूल (root)", section: "A", fns: ["POWER", "SQRT", "ROOT"],
    syntax: "=POWER(number, power)   =SQRT(number)   =number^(1/n)",
    en: "POWER raises a number to a power; SQRT gives the square root. Any root (cube root, 4th root) is the power 1/n.",
    hi: "POWER = घात लगाना; SQRT = वर्गमूल। कोई भी मूल (घनमूल, चौथा मूल) = घात 1/n।",
    use: "Area / volume के सवाल, square root या cube root निकालना, compound interest जैसे घात वाले हिसाब।",
    why: [
      "<code>=POWER(10,3)</code> और <code>=10^3</code> एक ही हैं = 10 × 10 × 10 = 1000। POWER = ^ का function वाला रूप।",
      "<b>Square root</b> उल्टा काम है: वह number जिसका square दिया गया number हो। 12 × 12 = 144, इसलिए <code>=SQRT(144)</code> = 12।",
      "<b>Cube root के लिए 1/3 क्यों?</b> घात का नियम है: (a<sup>m</sup>)<sup>n</sup> = a<sup>m×n</sup>। अगर हम 27<sup>1/3</sup> लें और उसका cube करें तो (27<sup>1/3</sup>)<sup>3</sup> = 27<sup>(1/3)×3</sup> = 27<sup>1</sup> = 27। यानी 27<sup>1/3</sup> वह number है जिसका cube 27 है — वही cube root (3)। इसी तरह square root = घात 1/2 (<code>=144^(1/2)</code> = 12) और 4th root = घात 1/4।",
      "<b>Bracket ज़रूरी क्यों?</b> Excel पहले ^ करता है, फिर /। <code>=27^1/3</code> को वह (27^1)/3 = 9 समझेगा — ग़लत। <code>=27^(1/3)</code> में पहले 1/3 बनता है, फिर घात → 3।",
      "Excel में CUBEROOT जैसा कोई function नहीं है, इसलिए <code>^(1/3)</code> या <code>=POWER(456,1/3)</code> ही तरीका है।",
      "SQRT में negative number देने पर #NUM! आता है — किसी number का square कभी negative नहीं होता।",
    ],
  },
  // ---------------- B. Rounding ----------------
  {
    key: "round", card: "ROUND", section: "B", fns: ["ROUND"],
    syntax: "=ROUND(number, num_digits)",
    en: "Rounds a number to the number of decimal places you ask for, by the normal rule (5 or more goes up).",
    hi: "Number को बताए गए decimal places तक सामान्य नियम से round करता है (5 या ज़्यादा → ऊपर)।",
    use: "Percentage या average को 1 / 2 decimal तक करना, पैसे को पूरे रुपये तक, बड़ी रकम को सैकड़े / हज़ार तक।",
    why: [
      "<b>num_digits = decimal के बाद कितने अंक रखने हैं।</b> 1 → एक अंक (67.25 → 67.3), 2 → दो अंक (68.456 → 68.46), 0 → कोई decimal नहीं, पूरा number (67.5 → 68)।",
      "<b>Negative num_digits</b> decimal के बाईं तरफ़ round करता है: −1 → दहाई तक (1234 → 1230), −2 → सैकड़े तक (1234 → 1200), −3 → हज़ार तक (1234 → 1000)।",
      "<b>Place value से समझें:</b> 1234.567 में 5 = दसवाँ (1), 6 = सौवाँ (2), 7 = हज़ारवाँ (3); बाईं ओर 3 = दहाई (−1), 2 = सैकड़ा (−2), 1 = हज़ार (−3)। num_digits बताता है कि आख़िरी रखा जाने वाला अंक कहाँ है।",
      "<b>5 का नियम:</b> जो पहला अंक हट रहा है, सिर्फ़ उसे देखें — 5, 6, 7, 8, 9 → रखा अंक 1 बढ़ेगा; 0 से 4 → वैसा ही। 67.249 को 1 decimal तक: हटने वाला 4 → 67.2 (उसके बाद का 9 नहीं देखा जाता)।",
      "Negative number में भी 0.5 शून्य से दूर जाता है: <code>=ROUND(-2.5,0)</code> = −3।",
      "<b>Format vs ROUND:</b> Decrease Decimal button सिर्फ़ दिखावट बदलता है, असली value वही रहती है। Exam में “round करें” लिखा हो तो ROUND function लगाएँ।",
    ],
  },
  {
    key: "roundup-down", card: "ROUNDUP / ROUNDDOWN", section: "B", fns: ["ROUNDUP", "ROUNDDOWN"],
    syntax: "=ROUNDUP(number, num_digits)   =ROUNDDOWN(number, num_digits)",
    en: "ROUNDUP always rounds away from zero; ROUNDDOWN always rounds towards zero — whatever the next digit is.",
    hi: "ROUNDUP हमेशा ऊपर (0 से दूर), ROUNDDOWN हमेशा नीचे (0 की ओर) — अगला अंक कुछ भी हो।",
    use: "जब कम पड़ना नहीं चाहिए (बसें, कमरे, packets → ROUNDUP), या ज़्यादा देना नहीं है (पूरे किए काम के पैसे → ROUNDDOWN)।",
    why: [
      "num_digits वही है जो ROUND में: 1 = एक decimal, 0 = पूरा number, −1 = दहाई।",
      "<code>=ROUNDUP(67.21,1)</code> = 67.3 — हटने वाला 1 छोटा है, फिर भी ऊपर। <code>=ROUNDDOWN(67.29,1)</code> = 67.2 — 9 बड़ा है, फिर भी नीचे।",
      "<b>उदाहरण:</b> 137 students, एक बस में 50 → 137 ÷ 50 = 2.74 बसें; 2 बसें कम पड़ेंगी, इसलिए <code>=ROUNDUP(137/50,0)</code> = 3।",
      "Negative में ROUNDUP 0 से दूर जाता है: −12.1 → −13; ROUNDDOWN 0 की ओर: −12.9 → −12।",
    ],
  },
  {
    key: "int-trunc", card: "INT / TRUNC", section: "B", fns: ["INT", "TRUNC"],
    syntax: "=INT(number)   =TRUNC(number, [num_digits])",
    en: "INT gives the whole number at or below the value; TRUNC simply cuts off the decimal part.",
    hi: "INT = उस value से नीचे (या बराबर) वाला पूरा number; TRUNC = बस decimal काट देता है।",
    use: "सिर्फ़ पूरा हिस्सा चाहिए — पूरे साल, पूरे घंटे, पूरी units। Negative numbers में INT और TRUNC का फ़र्क exam में पूछा जाता है।",
    why: [
      "<b>Number line से समझें:</b> INT हमेशा बाईं ओर (छोटे number की तरफ़) जाता है। 12.9 के बाईं ओर 12 है, −12.9 के बाईं ओर −13 है।",
      "TRUNC सिर्फ़ decimal हटाता है, दिशा नहीं देखता: −12.9 → −12, 12.9 → 12।",
      "इसलिए positive में INT = TRUNC, पर negative में अलग: <code>=INT(-12.9)</code> = −13, <code>=TRUNC(-12.9)</code> = −12। ROUNDDOWN(…,0) भी TRUNC जैसा है।",
    ],
  },
  {
    key: "ceiling-floor", card: "CEILING / FLOOR", section: "B", fns: ["CEILING", "FLOOR"],
    syntax: "=CEILING(number, significance)   =FLOOR(number, significance)",
    en: "CEILING rounds up to the next multiple you choose; FLOOR rounds down to the previous multiple.",
    hi: "CEILING = चुने गए multiple तक ऊपर; FLOOR = चुने गए multiple तक नीचे।",
    use: "Price को ₹5 / ₹10 के multiple में करना, 10-10 के packets, समय को 15 मिनट के slot में करना।",
    why: [
      "<b>significance</b> = किसका multiple चाहिए। <code>=CEILING(43,10)</code> → 10 के multiples 40, 50 … 43 के ऊपर वाला 50।",
      "<code>=FLOOR(47,10)</code> → 47 के नीचे वाला 10 का multiple 40।",
      "Ceiling = छत (ऊपर), Floor = फ़र्श (नीचे) — नाम से याद रखें।",
      "Negative number के साथ significance भी negative दें (<code>=CEILING(-43,-10)</code> = −50); positive number और negative significance = #NUM!।",
    ],
  },
  {
    key: "mround", card: "MROUND", section: "B", fns: ["MROUND"],
    syntax: "=MROUND(number, multiple)",
    en: "Rounds to the nearest multiple — up or down, whichever is closer.",
    hi: "सबसे पास वाले multiple तक round करता है — ऊपर या नीचे, जो पास हो।",
    use: "जब न हमेशा ऊपर, न हमेशा नीचे, बल्कि सबसे पास वाला multiple चाहिए — जैसे ₹5 के सिक्कों में भुगतान।",
    why: [
      "<code>=MROUND(23,5)</code>: 5 के multiples 20 और 25; 23, 25 के ज़्यादा पास → 25। <code>=MROUND(22,5)</code> → 20 पास है → 20।",
      "ठीक बीच में हो (जैसे 25 और 10 का multiple) तो ऊपर वाला: <code>=MROUND(25,10)</code> = 30।",
      "CEILING हमेशा ऊपर, FLOOR हमेशा नीचे, MROUND पास वाला — तीनों में यही फ़र्क है।",
      "Number और multiple का sign एक जैसा हो, वरना #NUM!।",
    ],
  },
  {
    key: "even-odd", card: "EVEN / ODD", section: "B", fns: ["EVEN", "ODD"],
    syntax: "=EVEN(number)   =ODD(number)",
    en: "Rounds up (away from zero) to the next even or odd whole number.",
    hi: "अगले Even (सम) या Odd (विषम) पूरे number तक ऊपर (0 से दूर) ले जाता है।",
    use: "जोड़ियाँ बनानी हों (seats, pages दोनों तरफ़ छपाई) तो EVEN; एक बीच वाला चाहिए तो ODD।",
    why: [
      "<code>=EVEN(3)</code> = 4, <code>=ODD(4)</code> = 5 — हमेशा 0 से दूर: <code>=ODD(-2)</code> = −3।",
      "पहले से even / odd हो तो वही रहता है: <code>=ODD(137)</code> = 137।",
      "EVEN / ODD number <b>बदलते</b> हैं; number even है या odd यह <b>जाँचना</b> हो तो MOD(x,2) लगाएँ (Section A)।",
    ],
  },
  // ---------------- C. Text ----------------
  {
    key: "case", card: "UPPER / LOWER / PROPER", section: "C", fns: ["UPPER", "LOWER", "PROPER"],
    syntax: "=UPPER(text)   =LOWER(text)   =PROPER(text)",
    en: "Change the letter case: all CAPITAL, all small, or Each Word Capitalised.",
    hi: "अक्षरों का case बदलना: सब CAPITAL, सब small, या हर शब्द का पहला अक्षर Capital।",
    use: "नाम ठीक करना (PROPER), city / code को capital में (UPPER), email / username small में (LOWER)।",
    why: [
      "PROPER हर शब्द का पहला अक्षर capital और बाक़ी small करता है: “rahul sharma” → “Rahul Sharma”।",
      "सिर्फ़ <b>पहले</b> शब्द का पहला अक्षर capital चाहिए तो PROPER नहीं चलेगा: <code>=UPPER(LEFT(B2,1))&MID(B2,2,LEN(B2))</code> — पहला अक्षर UPPER, बाक़ी जैसा है वैसा।",
      "ये functions सिर्फ़ अक्षर बदलते हैं, spaces नहीं — फ़ालतू spaces के लिए साथ में TRIM लगाएँ।",
    ],
  },
  {
    key: "trim", card: "TRIM", section: "C", fns: ["TRIM"],
    syntax: "=TRIM(text)",
    en: "Removes extra spaces: all at the start and end, and leaves single spaces between words.",
    hi: "फ़ालतू spaces हटाता है: शुरू और अंत के सब, और शब्दों के बीच सिर्फ़ एक space छोड़ता है।",
    use: "Copy-paste या typing से आए डेटा में फ़ालतू spaces हों — नाम, city। TRIM के बिना VLOOKUP / COUNTIF match नहीं करते।",
    why: [
      "“ amit   kumar ” → “amit kumar”। Computer के लिए space भी एक character है, इसलिए “Jaipur” और “Jaipur ” अलग हैं।",
      "Exam में <code>=PROPER(TRIM(B4))</code> बहुत आता है: अंदर वाला TRIM पहले चलता है, फिर PROPER — बाहर वाला function आख़िर में।",
      "<b>सारे</b> spaces (बीच वाले भी) हटाने हों तो TRIM नहीं, <code>=SUBSTITUTE(B4,\" \",\"\")</code>।",
    ],
  },
  {
    key: "left-right-mid", card: "LEFT / RIGHT / MID", section: "C", fns: ["LEFT", "RIGHT", "MID"],
    syntax: "=LEFT(text, [num_chars])   =RIGHT(text, [num_chars])   =MID(text, start_num, num_chars)",
    en: "Take some characters from the left, from the right, or from the middle of a text.",
    hi: "Text के बाएँ से, दाएँ से या बीच से कुछ अक्षर निकालना।",
    use: "Code / roll no. के हिस्से, नाम के पहले अक्षर, PIN / mobile के आख़िरी अंक, date-text में से साल।",
    why: [
      "<b>Characters 1 से गिने जाते हैं</b> और space भी एक character है। “Priya Meena”: P=1 … a=5, space=6, M=7।",
      "<code>=LEFT(B5,4)</code> = बाएँ से 4 अक्षर; <code>=RIGHT(A2,2)</code> = दाएँ से 2 अक्षर (101 → “01”)।",
      "<code>=MID(B3,7,5)</code>: <b>start_num</b> 7 = 7वें अक्षर से शुरू, <b>num_chars</b> 5 = 5 अक्षर लो → “Meena”।",
      "num_chars न दें तो LEFT / RIGHT 1 अक्षर देते हैं। Result हमेशा text होता है (“01” number 1 नहीं)।",
    ],
  },
  {
    key: "len", card: "LEN", section: "C", fns: ["LEN"],
    syntax: "=LEN(text)",
    en: "Counts how many characters a text has, spaces included.",
    hi: "Text में कुल कितने characters हैं, spaces सहित, गिनता है।",
    use: "Mobile number 10 अंक का है या नहीं, नाम की लंबाई, MID / RIGHT में “बाक़ी सब अक्षर” निकालने के लिए।",
    why: [
      "<code>=LEN(\"Jaipur\")</code> = 6; “Priya Meena” = 11 (बीच का space भी गिना)।",
      "<b>शब्द गिनने का trick:</b> <code>=LEN(B3)-LEN(SUBSTITUTE(B3,\" \",\"\"))+1</code>। पहला LEN = कुल अक्षर, दूसरा = spaces हटाकर अक्षर; अंतर = spaces की गिनती। 2 शब्दों के बीच 1 space होता है, इसलिए शब्द = spaces + 1।",
      "<code>=LEN(K2)=10</code> TRUE / FALSE देता है — mobile number check।",
    ],
  },
  {
    key: "concat", card: "CONCATENATE  /  &", section: "C", fns: ["CONCATENATE", "&"],
    syntax: "=CONCATENATE(text1, [text2], ...)   =text1&text2",
    en: "Joins texts together into one. The & sign does the same job.",
    hi: "कई text को जोड़कर एक बनाता है। & चिह्न भी यही काम करता है।",
    use: "Full name बनाना, “Name - City”, username / ID बनाना, sentence में number जोड़ना।",
    why: [
      "Excel अपने-आप space नहीं डालता: <code>=B3&D3</code> → “Priya MeenaAjmer”। बीच में space या dash चाहिए तो उसे भी जोड़ें: <code>=B3&\" - \"&D3</code>।",
      "Text हमेशा <b>double quotes</b> में: <code>\" - \"</code>। Quotes के बिना Excel उसे function / cell का नाम समझता है (#NAME?)।",
      "& वाला तरीका छोटा है और Excel 2013 में चलता है। CONCAT / TEXTJOIN 2013 में नहीं हैं।",
    ],
  },
  {
    key: "concat-new", card: "CONCAT / TEXTJOIN", section: "C", fns: ["CONCAT", "TEXTJOIN"],
    syntax: "=TEXTJOIN(delimiter, ignore_empty, text1, ...)",
    en: "Newer joining functions (Excel 2016+). TEXTJOIN puts a separator between the pieces.",
    hi: "Text जोड़ने के नए functions (Excel 2016+)। TEXTJOIN बीच में separator लगाता है।",
    use: "RSSB LDC exam (Excel 2013) में <b>इस्तेमाल न करें</b> — वहाँ CONCATENATE या & लगाएँ।",
    why: [
      "<b>delimiter</b> = बीच में क्या लगे (“, ”), <b>ignore_empty</b> TRUE = खाली cells छोड़ दो।",
      "Excel 2013 में ये functions हैं ही नहीं, इसलिए #NAME? error आएगा।",
    ],
  },
  {
    key: "find-search", card: "FIND / SEARCH", section: "C", fns: ["FIND", "SEARCH"],
    syntax: "=FIND(find_text, within_text, [start_num])   =SEARCH(find_text, within_text)",
    en: "Tells the position (character number) where a letter or word is found in a text.",
    hi: "बताता है कि कोई अक्षर / शब्द text में किस position (कौन-सा अक्षर) पर है।",
    use: "First name / surname / initials निकालना (space कहाँ है), किसी शब्द के होने की जाँच।",
    why: [
      "<code>=FIND(\" \",B3)</code> = 6 — “Priya Meena” में space 6वें स्थान पर है।",
      "<b>First name में −1 क्यों?</b> space 6 पर है, तो नाम 1 से 5 तक है: <code>=LEFT(B3,FIND(\" \",B3)-1)</code> = LEFT(B3,5) = “Priya”। −1 न लगाएँ तो space भी साथ आएगा।",
      "<b>Surname:</b> कुल अक्षर − space की position = space के बाद के अक्षर: <code>=RIGHT(B3,LEN(B3)-FIND(\" \",B3))</code> = RIGHT(B3, 11−6) = “Meena”।",
      "<b>Initials:</b> पहला अक्षर + space के ठीक बाद वाला (+1): <code>=LEFT(B3,1)&MID(B3,FIND(\" \",B3)+1,1)</code> = “PM”।",
      "<b>FIND vs SEARCH:</b> FIND capital / small का फ़र्क देखता है (case-sensitive), SEARCH नहीं देखता और * ? wildcards भी मानता है। न मिलने पर दोनों #VALUE! देते हैं।",
      "<b>start_num</b> = कहाँ से खोज शुरू करें: <code>=FIND(\"a\",B2,3)</code> तीसरे अक्षर से खोजता है, इसलिए दूसरा “a” मिलता है।",
    ],
  },
  {
    key: "isnumber-exact", card: "ISNUMBER + SEARCH / EXACT", section: "C", fns: ["ISNUMBER", "ISTEXT", "ISBLANK", "EXACT"],
    syntax: "=ISNUMBER(SEARCH(find_text, within_text))   =EXACT(text1, text2)",
    en: "Check something and get TRUE or FALSE: is a word inside a text, is a cell a number / text / blank, are two texts exactly the same.",
    hi: "जाँच करके TRUE / FALSE देना: कोई शब्द text में है या नहीं, cell number / text / खाली है या नहीं, दो text बिल्कुल एक जैसे हैं या नहीं।",
    use: "“नाम में Sharma है?” जैसे सवाल, data की जाँच, capital-small सहित password / code मिलाना।",
    why: [
      "SEARCH शब्द मिलने पर उसकी position (एक number) देता है, न मिलने पर #VALUE! error। ISNUMBER पूछता है “क्या यह number है?” → मिला तो TRUE, error आया तो FALSE। इसलिए यह जोड़ी “है / नहीं है” बताती है।",
      "<code>=IF(ISNUMBER(SEARCH(\"Sharma\",B2)),\"Yes\",\"No\")</code> — IF में डालकर अपना जवाब लिखें।",
      "<b>= vs EXACT:</b> <code>=D2=\"jaipur\"</code> TRUE देता है (= capital-small नहीं देखता); <code>=EXACT(D2,\"jaipur\")</code> FALSE देता है (J और j अलग)।",
      "ISTEXT, ISBLANK, ISERROR भी इसी तरह सिर्फ़ TRUE / FALSE देते हैं — “IS” = “क्या यह … है?”।",
    ],
  },
  {
    key: "substitute-replace", card: "SUBSTITUTE / REPLACE", section: "C", fns: ["SUBSTITUTE", "REPLACE"],
    syntax: "=SUBSTITUTE(text, old_text, new_text, [instance_num])   =REPLACE(old_text, start_num, num_chars, new_text)",
    en: "SUBSTITUTE swaps a word for another word; REPLACE swaps the characters at a given position.",
    hi: "SUBSTITUTE = एक शब्द की जगह दूसरा शब्द; REPLACE = किसी position के अक्षरों की जगह नए अक्षर।",
    use: "Surname बदलना, “-” को “/” करना, सारे spaces हटाना (SUBSTITUTE); code का साल / हिस्सा बदलना (REPLACE)।",
    why: [
      "SUBSTITUTE में <b>क्या</b> बदलना है (शब्द) बताते हैं; REPLACE में <b>कहाँ</b> बदलना है (position + कितने अक्षर)।",
      "<b>instance_num</b>: न दें तो हर match बदलेगा; 2 दें तो सिर्फ़ दूसरा। <code>=SUBSTITUTE(\"2024-25-26\",\"-\",\"/\",2)</code> = “2024-25/26”।",
      "<code>=REPLACE(\"2024BSC\",1,4,\"2026\")</code>: 1ले अक्षर से 4 अक्षर (2024) हटाकर “2026” → “2026BSC”।",
    ],
  },
  {
    key: "text-fixed-value", card: "TEXT / FIXED / VALUE", section: "C", fns: ["TEXT", "FIXED", "VALUE", "NUMBERVALUE"],
    syntax: "=TEXT(value, format_text)   =FIXED(number, [decimals])   =VALUE(text)",
    en: "TEXT shows a number or date in the format you want (as text); FIXED rounds and adds commas; VALUE turns a text number into a real number.",
    hi: "TEXT = number / date को चाहे गए format में text बनाना; FIXED = round + comma; VALUE = text वाले number को असली number बनाना।",
    use: "Date से दिन / महीने का नाम, sentence में सुंदर number (1,234.50), import हुए text numbers को जोड़ने लायक बनाना।",
    why: [
      "<b>Format codes:</b> d / dd = दिन (5 / 05), ddd / dddd = दिन का नाम (Thu / Thursday), m / mm = महीना number, mmm / mmmm = महीने का नाम (Aug / August), yy / yyyy = साल।",
      "<b>Number codes:</b> 0 = अंक ज़रूर दिखाओ, # = ज़रूरत हो तो, comma = हज़ार पर comma, .00 = दो decimal → <code>\"#,##0.00\"</code> से 1234.5 → “1,234.50”।",
      "TEXT और FIXED का result <b>text</b> होता है — उस पर आगे हिसाब न करें। VALUE उल्टा करता है: “0150” → 150।",
    ],
  },
  {
    key: "rept-char-code", card: "REPT / CHAR / CODE", section: "C", fns: ["REPT", "CHAR", "CODE", "CLEAN", "T"],
    syntax: "=REPT(text, number_times)   =CHAR(number)   =CODE(text)",
    en: "REPT repeats a text; CHAR gives the character for a code number; CODE gives the code number of a character.",
    hi: "REPT = text को दोहराना; CHAR = code number से अक्षर; CODE = अक्षर का code number।",
    use: "Star rating / bar बनाना (REPT), line break डालना CHAR(10), किसी अक्षर का code जानना।",
    why: [
      "Computer हर अक्षर को एक number से याद रखता है (ASCII code): A = 65, B = 66 … a = 97। <code>=CHAR(65)</code> = “A”, <code>=CODE(\"A\")</code> = 65।",
      "<code>=REPT(\"*\",5)</code> = “*****”। Marks के हिसाब से bar: <code>=REPT(\"|\",E2/10)</code>।",
      "CHAR(10) = नई line (cell में Wrap Text on करें)। CLEAN न छपने वाले अक्षर हटाता है।",
    ],
  },
  // ---------------- D. Logical ----------------
  {
    key: "if", card: "IF", section: "D", fns: ["IF"],
    syntax: "=IF(logical_test, value_if_true, value_if_false)",
    en: "Checks a condition: if it is TRUE gives one result, if FALSE gives another.",
    hi: "एक शर्त (condition) जाँचता है: सही (TRUE) हो तो एक result, ग़लत (FALSE) हो तो दूसरा।",
    use: "Pass / Fail, Male / Female, bonus मिलेगा या नहीं, “हाँ / नहीं” वाला कोई भी फ़ैसला।",
    why: [
      "<b>3 हिस्से:</b> ① <b>logical_test</b> = सवाल (G2>=100?) ② <b>value_if_true</b> = हाँ हो तो क्या ③ <b>value_if_false</b> = नहीं हो तो क्या। हिंदी में: “अगर … तो … वरना …”।",
      "<b>Comparison operators:</b> = बराबर, &lt;&gt; बराबर नहीं, &gt; बड़ा, &lt; छोटा, &gt;= बड़ा या बराबर, &lt;= छोटा या बराबर। 40 या ज़्यादा पर pass → <code>&gt;=40</code> (सिर्फ़ &gt; लिखेंगे तो 40 वाला fail हो जाएगा)।",
      "Text result हमेशा quotes में (“Pass”); number / formula बिना quotes (<code>G2*10%</code>)। <code>\"\"</code> = खाली दिखाओ।",
      "value_if_false छोड़ दें तो शर्त ग़लत होने पर FALSE लिखा आता है।",
    ],
  },
  {
    key: "nested-if", card: "Nested IF", section: "D", fns: ["NESTEDIF", "IFS"],
    syntax: "=IF(cond1, r1, IF(cond2, r2, r3))",
    en: "An IF inside another IF, for more than two results (grades, slabs).",
    hi: "एक IF के अंदर दूसरा IF — दो से ज़्यादा results के लिए (grade, slab)।",
    use: "Grade A / B / C / D, बिजली के slab, commission के स्तर — जहाँ कई सीमाएँ हों।",
    why: [
      "Excel बाएँ से दाएँ जाँचता है और पहली सही शर्त पर रुक जाता है। इसलिए <b>सबसे बड़ी सीमा पहले</b>: 160 → 120 → 80। उल्टा लिखें (>=80 पहले) तो 170 वाले को भी C मिल जाएगा, क्योंकि 170 >= 80 पहले ही सही हो गया।",
      "आख़िरी IF का value_if_false = “बाक़ी सब” (D)। 4 results के लिए 3 IF चाहिए — results से एक कम।",
      "<b>Brackets:</b> जितने IF खोले, अंत में उतने ) बंद करें — <code>\"D\")))</code>।",
      "IFS function Excel 2016+ का है, Excel 2013 में #NAME? देगा — exam में Nested IF ही लिखें।",
    ],
  },
  {
    key: "and-or", card: "AND / OR / NOT / XOR", section: "D", fns: ["AND", "OR", "NOT", "XOR"],
    syntax: "=AND(logical1, [logical2], ...)   =OR(...)   =NOT(logical)   =XOR(...)",
    en: "Combine conditions: AND = all must be true, OR = at least one true, NOT = the opposite, XOR = exactly one true.",
    hi: "कई शर्तें जोड़ना: AND = सब सही, OR = कम से कम एक सही, NOT = उल्टा, XOR = सिर्फ़ एक सही।",
    use: "दोनों subjects में pass (AND), किसी एक में merit (OR), एक range के बीच (100 से 149 → AND), “F नहीं है” (NOT)।",
    why: [
      "<b>AND</b>: Hindi ≥ 40 <u>और</u> English ≥ 40 — दोनों सही तभी TRUE। एक भी ग़लत → FALSE।",
      "<b>OR</b>: कोई एक भी सही → TRUE; सब ग़लत हों तभी FALSE।",
      "<b>XOR</b>: ठीक एक सही → TRUE; दोनों सही या दोनों ग़लत → FALSE।",
      "<b>Range के बीच:</b> 100 से 149 का मतलब दो शर्तें — ≥100 और <150 → <code>AND(G2>=100,G2<150)</code>। Excel में <code>100<=G2<150</code> जैसा नहीं लिखते।",
      "अकेले AND / OR सिर्फ़ TRUE / FALSE देते हैं; “Pass / Fail” जैसा text चाहिए तो उन्हें IF के अंदर रखें।",
    ],
  },
  {
    key: "iferror", card: "IFERROR / IFNA / ISERROR", section: "D", fns: ["IFERROR", "IFNA", "ISERROR", "ISERR", "ISNA"],
    syntax: "=IFERROR(value, value_if_error)   =IFNA(value, value_if_na)",
    en: "If the formula gives an error, show your own message or value instead.",
    hi: "Formula में error आए तो उसकी जगह अपना message / value दिखाओ।",
    use: "VLOOKUP में ID न मिले (“Not Found”), 0 से भाग (#DIV/0!) की जगह 0, report को साफ़-सुथरा रखना।",
    why: [
      "<b>value</b> = असली formula; अगर वह ठीक चला तो उसी का जवाब दिखेगा। Error आया तो <b>value_if_error</b> दिखेगा।",
      "<b>IFERROR</b> हर error पकड़ता है (#N/A, #DIV/0!, #VALUE! …); <b>IFNA</b> सिर्फ़ #N/A (lookup न मिला) — बाक़ी गलतियाँ दिखती रहती हैं।",
      "ISERROR सिर्फ़ TRUE / FALSE बताता है कि error है या नहीं — उसे IF के अंदर इस्तेमाल करते हैं।",
    ],
  },
  // ---------------- E. Date & Time ----------------
  {
    key: "today-now", card: "TODAY / NOW", section: "E", fns: ["TODAY", "NOW", "DAYS"],
    syntax: "=TODAY()   =NOW()   =DAYS(end_date, start_date)",
    en: "TODAY gives today's date, NOW the date and time; both update by themselves.",
    hi: "TODAY = आज की date, NOW = date + समय; दोनों अपने-आप बदलते रहते हैं।",
    use: "आज तक की उम्र, कितने दिन बाक़ी / बीते, report पर आज की date।",
    why: [
      "<b>Date असल में number है:</b> Excel 1-1-1900 को 1 मानकर हर दिन गिनता है (1-1-2026 = 46023)। इसलिए दो dates घटाने पर दिनों का अंतर मिलता है और date + 30 = 30 दिन बाद।",
      "TODAY() के brackets खाली रहते हैं — उसे कोई input नहीं चाहिए, पर () लिखना ज़रूरी है।",
      "File फिर खुलने पर TODAY बदल जाता है। Fixed date चाहिए तो Ctrl + ; दबाएँ।",
      "<code>=DAYS(H3,H2)</code> = H3 − H2 — पहले <b>end</b> (बाद वाली) date, फिर start।",
    ],
  },
  {
    key: "day-month-year", card: "DAY / MONTH / YEAR / DATE", section: "E", fns: ["DAY", "MONTH", "YEAR", "DATE", "DATEVALUE"],
    syntax: "=YEAR(serial_number)   =DATE(year, month, day)",
    en: "DAY, MONTH, YEAR take one part out of a date; DATE builds a date from year, month and day.",
    hi: "DAY / MONTH / YEAR date में से एक हिस्सा निकालते हैं; DATE साल, महीना, दिन से date बनाता है।",
    use: "जन्म का साल / महीना, किसी साल की 31 दिसंबर, अगले महीने की पहली date।",
    why: [
      "<b>serial_number</b> = date (Excel के लिए date एक number है, इसलिए यह नाम)।",
      "DATE का क्रम <b>साल, महीना, दिन</b> है (Indian dd-mm-yyyy का उल्टा): <code>=DATE(2026,12,29)</code> = 29-12-2026।",
      "DATE ज़्यादा महीने / दिन ख़ुद ठीक कर लेता है: <code>=DATE(2002,8+1,1)</code> = 01-09-2002; महीना 13 = अगले साल की जनवरी।",
      "DATEVALUE text में लिखी date को असली date (number) बनाता है।",
    ],
  },
  {
    key: "datedif", card: "DATEDIF (उम्र)", section: "E", fns: ["DATEDIF", "YEARFRAC"],
    syntax: "=DATEDIF(start_date, end_date, unit)",
    en: "Counts the complete years, months or days between two dates — the usual way to find age.",
    hi: "दो dates के बीच पूरे साल, महीने या दिन गिनता है — उम्र निकालने का तरीका।",
    use: "उम्र, नौकरी का अनुभव (experience), दो dates के बीच पूरे महीने।",
    why: [
      "<b>start_date पहले</b> (पुरानी date, जैसे DOB), फिर end_date (बाद वाली)। उल्टा देंगे तो #NUM!।",
      "<b>unit</b> quotes में: \"Y\" = पूरे साल, \"M\" = पूरे महीने, \"D\" = दिन, \"YM\" = साल गिनने के बाद बचे महीने, \"MD\" = महीने गिनने के बाद बचे दिन।",
      "“पूरे” का मतलब: जन्मदिन अभी न आया हो तो वह साल नहीं गिना जाता — उम्र वैसे ही गिनते हैं।",
      "DATEDIF Insert Function की list में नहीं दिखता (पुराना छिपा function), पर Excel 2013 में पूरा चलता है — खुद type करें।",
    ],
  },
  {
    key: "weekday", card: "WEEKDAY / WEEKNUM", section: "E", fns: ["WEEKDAY", "WEEKNUM", "ISOWEEKNUM"],
    syntax: "=WEEKDAY(serial_number, [return_type])   =WEEKNUM(serial_number)",
    en: "WEEKDAY gives the day of the week as a number; WEEKNUM gives the week number of the year.",
    hi: "WEEKDAY = हफ़्ते का दिन number में; WEEKNUM = साल का कौन-सा हफ़्ता।",
    use: "Weekend है या नहीं, किस दिन की छुट्टी, हफ़्ते के हिसाब से report।",
    why: [
      "<b>return_type</b> बताता है कि गिनती किस दिन से शुरू हो: न दें (या 1) → Sunday = 1 … Saturday = 7; <b>2</b> → Monday = 1 … Sunday = 7।",
      "return_type 2 में Saturday = 6 और Sunday = 7, इसलिए weekend = <code>WEEKDAY(H2,2)>5</code> — एक ही शर्त से दोनों दिन।",
      "दिन का नाम चाहिए तो number नहीं, <code>=TEXT(H2,\"dddd\")</code>।",
    ],
  },
  {
    key: "edate", card: "EDATE / EOMONTH", section: "E", fns: ["EDATE", "EOMONTH"],
    syntax: "=EDATE(start_date, months)   =EOMONTH(start_date, months)",
    en: "EDATE gives the same date some months later (or earlier); EOMONTH gives the last day of a month.",
    hi: "EDATE = कुछ महीने बाद (या पहले) की वही date; EOMONTH = किसी महीने की आख़िरी date।",
    use: "Retirement date, EMI / किस्त की date, warranty ख़त्म होने की date, महीने के कुल दिन।",
    why: [
      "<b>months</b>: positive = आगे, negative = पीछे। 60 साल = 60 × 12 = 720 महीने → <code>=EDATE(H2,60*12)</code>।",
      "<code>=EOMONTH(H2,0)</code>: 0 = इसी महीने का आख़िरी दिन; 1 = अगले महीने का; −1 = पिछले महीने का।",
      "<b>महीने की पहली date:</b> पिछले महीने का आख़िरी दिन + 1 → <code>=EOMONTH(H2,-1)+1</code>।",
      "<b>महीने में कितने दिन:</b> आख़िरी date का DAY → <code>=DAY(EOMONTH(H2,0))</code> = 31।",
      "Result number (जैसे 37667) दिखे तो cell को Date format दें — Excel में date number ही है।",
    ],
  },
  {
    key: "networkdays", card: "NETWORKDAYS / WORKDAY", section: "E", fns: ["NETWORKDAYS", "WORKDAY", "DAYS360"],
    syntax: "=NETWORKDAYS(start_date, end_date, [holidays])   =WORKDAY(start_date, days, [holidays])",
    en: "NETWORKDAYS counts working days (Monday–Friday) between two dates; WORKDAY finds the date a number of working days later.",
    hi: "NETWORKDAYS = दो dates के बीच working days (Mon–Fri) गिनता है; WORKDAY = n working days बाद की date।",
    use: "Office के काम के दिन, delivery / file निपटाने की आख़िरी date, छुट्टियाँ छोड़कर गिनती।",
    why: [
      "Saturday और Sunday अपने-आप छूट जाते हैं। <b>holidays</b> में छुट्टियों की dates वाली range दें तो वे भी छूटेंगी।",
      "NETWORKDAYS में start और end <b>दोनों</b> dates गिनी जाती हैं (अगर working day हों)।",
      "WORKDAY में start date नहीं गिनी जाती: <code>=WORKDAY(H2,10)</code> = अगले 10 working days के बाद की date।",
    ],
  },
  {
    key: "time", card: "TIME / HOUR / MINUTE / SECOND", section: "E", fns: ["TIME", "HOUR", "MINUTE", "SECOND", "TIMEVALUE"],
    syntax: "=TIME(hour, minute, second)   =HOUR(serial_number)",
    en: "TIME builds a time; HOUR, MINUTE, SECOND take one part out of a time.",
    hi: "TIME = समय बनाना; HOUR / MINUTE / SECOND समय में से एक हिस्सा निकालते हैं।",
    use: "Duty के घंटे, in-time / out-time का अंतर, देरी (late) के मिनट।",
    why: [
      "<b>Time = दिन का हिस्सा:</b> Excel में 1 = पूरा दिन (24 घंटे), इसलिए 12:00 = 0.5, 6:00 = 0.25।",
      "<b>×24 क्यों?</b> दो times घटाने पर दिन का हिस्सा मिलता है: 17:00 − 9:30 = 7.5 घंटे = 7.5/24 दिन = 0.3125। घंटे चाहिए तो × 24 → 7.5। मिनट चाहिए तो × 24 × 60।",
      "TIME का क्रम: घंटा, मिनट, सेकंड — 24 घंटे की घड़ी (शाम 5 बजे = 17)।",
    ],
  },
  // ---------------- F. Statistical ----------------
  {
    key: "count", card: "COUNT / COUNTA / COUNTBLANK", section: "F", fns: ["COUNT", "COUNTA", "COUNTBLANK"],
    syntax: "=COUNT(value1, ...)   =COUNTA(value1, ...)   =COUNTBLANK(range)",
    en: "COUNT counts cells with numbers, COUNTA counts all filled cells, COUNTBLANK counts empty cells.",
    hi: "COUNT = number वाले cells, COUNTA = सब भरे cells, COUNTBLANK = खाली cells गिनता है।",
    use: "कितने students (नाम पर COUNTA), कितनों के marks भरे (COUNT), कितने absent / खाली (COUNTBLANK)।",
    why: [
      "COUNT सिर्फ़ numbers (और dates) गिनता है — नाम वाली column पर COUNT = 0 आएगा। इसलिए students गिनने हों तो COUNTA।",
      "COUNTA में A = “All” (सब भरे cells — text, number, सब)।",
      "COUNTBLANK पूरी तरह खाली cells गिनता है। Condition के साथ गिनना हो तो COUNTIF (Section G)।",
    ],
  },
  {
    key: "average", card: "AVERAGE / MEDIAN", section: "F", fns: ["AVERAGE", "MEDIAN", "MODE"],
    syntax: "=AVERAGE(number1, ...)   =MEDIAN(number1, ...)",
    en: "AVERAGE is the sum divided by the count; MEDIAN is the middle value when the numbers are in order.",
    hi: "AVERAGE = जोड़ ÷ गिनती; MEDIAN = numbers को क्रम में रखने पर बीच वाली value।",
    use: "Class का औसत marks, औसत salary; जब कुछ बहुत बड़े / छोटे numbers औसत बिगाड़ दें तो MEDIAN।",
    why: [
      "<code>=AVERAGE(E2:E9)</code> = SUM(E2:E9) ÷ COUNT(E2:E9) = 532 ÷ 8 = 66.5।",
      "AVERAGE खाली cells छोड़ देता है, पर 0 वाले cells गिनता है — absent को 0 लिखेंगे तो औसत गिर जाएगा।",
      "MEDIAN: 8 numbers हों तो बीच के दो (4था और 5वाँ) का औसत। Decimal ठीक करना हो तो बाहर ROUND लगाएँ।",
    ],
  },
  {
    key: "max-min", card: "MAX / MIN", section: "F", fns: ["MAX", "MIN"],
    syntax: "=MAX(number1, ...)   =MIN(number1, ...)",
    en: "MAX gives the biggest value, MIN the smallest.",
    hi: "MAX = सबसे बड़ी value, MIN = सबसे छोटी value।",
    use: "Highest / lowest marks, सबसे ज़्यादा salary, topper के नाम के लिए INDEX + MATCH के साथ।",
    why: [
      "Range में text और खाली cells छूट जाते हैं।",
      "दूसरा / तीसरा सबसे बड़ा चाहिए तो LARGE। सबसे बड़े वाले का <b>नाम</b> चाहिए तो <code>=INDEX(B2:B9,MATCH(MAX(G2:G9),G2:G9,0))</code>।",
    ],
  },
  {
    key: "large-small", card: "LARGE / SMALL", section: "F", fns: ["LARGE", "SMALL"],
    syntax: "=LARGE(array, k)   =SMALL(array, k)",
    en: "LARGE gives the k-th biggest value; SMALL the k-th smallest.",
    hi: "LARGE = k-वाँ सबसे बड़ा; SMALL = k-वाँ सबसे छोटा।",
    use: "दूसरा / तीसरा topper के marks, top 3 का जोड़, दूसरा सबसे कम।",
    why: [
      "<b>k</b> = कौन-सा स्थान: 1 = सबसे बड़ा (= MAX), 2 = दूसरा, 3 = तीसरा।",
      "<code>=LARGE(G2:G9,3)</code>: Totals को बड़े से छोटे क्रम में रखें — 179, 176, <b>164</b> → तीसरा 164।",
    ],
  },
  {
    key: "rank", card: "RANK", section: "F", fns: ["RANK", "RANK.EQ"],
    syntax: "=RANK(number, ref, [order])",
    en: "Gives the position (rank) of a value in a list.",
    hi: "List में किसी value का स्थान (rank) बताता है।",
    use: "Class में merit / position, salary rank, sales में स्थान।",
    why: [
      "<b>number</b> = जिसका rank चाहिए, <b>ref</b> = पूरी list, <b>order</b>: 0 या न दें = बड़ा पहले (marks के लिए), 1 = छोटा पहले (समय / खर्च के लिए)।",
      "<b>$ क्यों?</b> formula नीचे copy करने पर G2 → G3 बदलना चाहिए, पर list हमेशा G2:G9 ही रहनी चाहिए। $G$2:$G$9 (F4 दबाकर) list को बाँध देता है; $ न लगाएँ तो नीचे जाते-जाते list खिसककर G3:G10, G4:G11 … हो जाएगी और rank ग़लत आएँगे।",
      "दो बराबर values को एक ही rank मिलता है और अगला rank छूट जाता है (1, 2, 2, 4)।",
    ],
  },
  // ---------------- G. Criteria ----------------
  {
    key: "countif", card: "COUNTIF", section: "G", fns: ["COUNTIF"],
    syntax: "=COUNTIF(range, criteria)",
    en: "Counts the cells that meet one condition.",
    hi: "एक शर्त पूरी करने वाले cells गिनता है।",
    use: "कितनी लड़कियाँ, कितने Jaipur के, कितने 80+ marks वाले, कोई ID list में है या नहीं (>0)।",
    why: [
      "<b>range</b> = कहाँ देखना है (Gender column), <b>criteria</b> = क्या गिनना है (\"F\")।",
      "<b>Criteria quotes में क्यों?</b> \">=80\" एक text की तरह function को दिया जाता है; Excel उसे पढ़कर शर्त बनाता है। सिर्फ़ number हो तो quotes ज़रूरी नहीं (<code>COUNTIF(A2:A9,105)</code>)।",
      "Cell से शर्त: <code>\">=\"&J1</code> — operator quotes में, फिर & से cell जोड़ें।",
      "<b>Wildcards:</b> * = कितने भी अक्षर, ? = एक अक्षर। \"*sharma\" = आख़िर में sharma; \"P*\" = P से शुरू। Capital / small का फ़र्क नहीं पड़ता।",
    ],
  },
  {
    key: "countifs", card: "COUNTIFS", section: "G", fns: ["COUNTIFS"],
    syntax: "=COUNTIFS(range1, criteria1, range2, criteria2, ...)",
    en: "Counts rows that meet several conditions at the same time.",
    hi: "एक साथ कई शर्तें पूरी करने वाली rows गिनता है।",
    use: "Jaipur की लड़कियाँ, दोनों subjects में 40+ वाले, एक city और एक gender वाले।",
    why: [
      "हर शर्त एक जोड़ी है: (range, criteria)। सब जोड़ियाँ सही हों तभी row गिनी जाती है (AND की तरह)।",
      "हर range की size बराबर हो (C2:C9 और D2:D9 — दोनों 8 rows), वरना #VALUE!।",
    ],
  },
  {
    key: "sumif", card: "SUMIF", section: "G", fns: ["SUMIF"],
    syntax: "=SUMIF(range, criteria, [sum_range])",
    en: "Adds only the rows that meet a condition.",
    hi: "शर्त पूरी करने वाली rows का ही जोड़ करता है।",
    use: "Jaipur के students का कुल, लड़कों के marks का जोड़, 150 से ज़्यादा वाले totals का जोड़।",
    why: [
      "<b>3 हिस्से:</b> range = कहाँ शर्त देखनी है (City), criteria = शर्त (\"Jaipur\"), sum_range = क्या जोड़ना है (Total)।",
      "जिस row में D = Jaipur है, उसी row का G जुड़ता है — इसलिए range और sum_range की rows बराबर हों।",
      "sum_range न दें तो उसी range के numbers जुड़ते हैं: <code>=SUMIF(G2:G9,\">150\")</code>।",
    ],
  },
  {
    key: "sumifs", card: "SUMIFS", section: "G", fns: ["SUMIFS"],
    syntax: "=SUMIFS(sum_range, range1, criteria1, range2, criteria2, ...)",
    en: "Adds the rows that meet several conditions. Here the sum range comes first.",
    hi: "कई शर्तें पूरी करने वाली rows का जोड़। ध्यान: यहाँ sum_range पहले आता है।",
    use: "Kota के लड़कों का कुल, किसी महीने और किसी product की बिक्री।",
    why: [
      "<b>sum_range पहले क्यों?</b> शर्तें कितनी भी हो सकती हैं (1, 2, 5 …), इसलिए जो एक चीज़ तय है (क्या जोड़ना है) उसे पहले रखा गया; बाद में जितनी चाहें (range, criteria) जोड़ियाँ।",
      "Exam trap: SUMIF में sum_range आख़िर में, SUMIFS में सबसे पहले।",
    ],
  },
  {
    key: "averageif", card: "AVERAGEIF / AVERAGEIFS", section: "G", fns: ["AVERAGEIF", "AVERAGEIFS"],
    syntax: "=AVERAGEIF(range, criteria, [average_range])   =AVERAGEIFS(average_range, range1, criteria1, ...)",
    en: "The average of only the rows that meet the condition(s).",
    hi: "शर्त पूरी करने वाली rows का ही औसत।",
    use: "लड़कियों का औसत total, Jaipur के लड़कों का औसत Hindi marks।",
    why: [
      "AVERAGEIF का क्रम SUMIF जैसा (average_range आख़िर में); AVERAGEIFS का क्रम SUMIFS जैसा (average_range पहले)।",
      "औसत = शर्त वाली rows का जोड़ ÷ शर्त वाली rows की गिनती = SUMIF ÷ COUNTIF।",
    ],
  },
  {
    key: "maxifs", card: "MAXIFS / MINIFS", section: "G", fns: ["MAXIFS", "MINIFS"],
    syntax: "=MAXIFS(max_range, range1, criteria1, ...)",
    en: "Biggest / smallest value among the rows that meet conditions (Excel 2016+ only).",
    hi: "शर्त वाली rows में सबसे बड़ा / छोटा (सिर्फ़ Excel 2016+)।",
    use: "Excel 2013 (LDC exam) में नहीं है — वहाँ LARGE / MAX को IF के साथ या filter से हल करें।",
    why: ["Excel 2013 में यह function नहीं है, इसलिए #NAME? आएगा।"],
  },
  // ---------------- H. Maths ----------------
  {
    key: "sumproduct", card: "SUMPRODUCT", section: "H", fns: ["SUMPRODUCT"],
    syntax: "=SUMPRODUCT(array1, [array2], ...)",
    en: "Multiplies ranges row by row and then adds all the results.",
    hi: "Ranges को row-by-row गुणा करके सब नतीजों का जोड़ करता है।",
    use: "Quantity × Rate का कुल bill, marks × weightage, एक helper column के बिना कुल रकम।",
    why: [
      "<code>=SUMPRODUCT({2,3,5},{10,20,30})</code> = 2×10 + 3×20 + 5×30 = 20 + 60 + 150 = 230।",
      "यानी हर row में Qty × Rate का column बनाकर उसका SUM — एक ही formula में।",
      "दोनों ranges की size बराबर हो, वरना #VALUE!।",
    ],
  },
  {
    key: "gcd-lcm", card: "GCD / LCM", section: "H", fns: ["GCD", "LCM"],
    syntax: "=GCD(number1, [number2], ...)   =LCM(number1, [number2], ...)",
    en: "GCD (HCF) is the biggest number that divides all; LCM is the smallest number all divide into.",
    hi: "GCD (HCF / महत्तम समापवर्तक) = सबको पूरा काटने वाला सबसे बड़ा number; LCM (लघुत्तम समापवर्त्य) = सबसे छोटा number जिसे सब पूरा काटें।",
    use: "गणित के HCF / LCM सवाल, बराबर groups बनाना (GCD), घंटियाँ / bus एक साथ कब (LCM)।",
    why: [
      "24 और 36 दोनों को पूरा काटने वाले: 1, 2, 3, 4, 6, <b>12</b> → सबसे बड़ा 12 = GCD।",
      "4 और 6 के multiples: 4, 8, <b>12</b> … / 6, <b>12</b> … → पहला common 12 = LCM।",
    ],
  },
  {
    key: "fact", card: "FACT", section: "H", fns: ["FACT"],
    syntax: "=FACT(number)",
    en: "Factorial: multiplies all whole numbers from 1 up to the number (5! = 5×4×3×2×1).",
    hi: "Factorial: 1 से उस number तक के सब पूरे numbers का गुणा (5! = 5×4×3×2×1)।",
    use: "Permutation / arrangement के सवाल — 5 चीज़ें कितने तरीक़ों से लगाई जा सकती हैं।",
    why: [
      "<code>=FACT(5)</code> = 120।",
      "<b>0! = 1 क्यों?</b> हर factorial पिछले से जुड़ा है: n! = n × (n−1)!। 1! = 1 × 0! और 1! = 1 है, तो 0! = 1 ही होना चाहिए। (0 चीज़ों को लगाने का भी 1 ही तरीका है — कुछ न करना।)",
    ],
  },
  {
    key: "rand", card: "RAND / RANDBETWEEN", section: "H", fns: ["RAND", "RANDBETWEEN"],
    syntax: "=RAND()   =RANDBETWEEN(bottom, top)",
    en: "Random numbers: RAND between 0 and 1, RANDBETWEEN a whole number in your range. They change on every recalculation.",
    hi: "Random number: RAND 0 और 1 के बीच, RANDBETWEEN आपकी range में पूरा number। हर बार बदल जाते हैं।",
    use: "Lucky draw, random roll numbers, practice के लिए नकली data।",
    why: ["हर बार sheet बदलने या F9 दबाने पर नया number आता है। Fixed करना हो तो Copy → Paste Special → Values।"],
  },
  // ---------------- I. Lookup ----------------
  {
    key: "vlookup", card: "VLOOKUP", section: "I", fns: ["VLOOKUP"],
    syntax: "=VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])",
    en: "Looks for a value in the first column of a table and returns the value from another column of the same row.",
    hi: "Table की पहली column में value खोजता है और उसी row की किसी दूसरी column की value लौटाता है।",
    use: "Roll No से नाम / city / marks, Employee ID से salary, Code से price — ID से पूरी जानकारी लाना।",
    why: [
      "<b>lookup_value</b> = क्या खोजना है (104)। <b>table_array</b> = पूरी table (A2:H9) — खोज हमेशा इसकी <b>पहली column</b> में होती है।",
      "<b>col_index_num</b> = table की कौन-सी column लौटानी है, table की पहली column को 1 गिनकर: A=1, B=2 … G=7। (Sheet का column letter नहीं, table के अंदर गिनती।)",
      "<b>FALSE (या 0) क्यों?</b> FALSE = exact match — ठीक 104 ही चाहिए। TRUE / छोड़ दें तो Excel “सबसे पास वाला छोटा” ढूँढता है और list sorted न हो तो ग़लत नाम दे सकता है। ID / नाम खोजने में हमेशा FALSE।",
      "<b>$ क्यों?</b> नीचे copy करने पर table खिसकनी नहीं चाहिए → $A$2:$H$9।",
      "न मिले तो #N/A — उसके लिए IFERROR। VLOOKUP बाईं ओर नहीं देख सकता (खोज वाली column के बाएँ की value नहीं ला सकता) — उसके लिए INDEX + MATCH।",
    ],
  },
  {
    key: "hlookup", card: "HLOOKUP", section: "I", fns: ["HLOOKUP"],
    syntax: "=HLOOKUP(lookup_value, table_array, row_index_num, [range_lookup])",
    en: "Like VLOOKUP but sideways: searches the first row and returns a value from a row below.",
    hi: "VLOOKUP जैसा, पर आड़ा (horizontal): पहली row में खोजता है और नीचे की किसी row से value लाता है।",
    use: "जब headings ऊपर एक row में हों और data नीचे — जैसे महीने columns में।",
    why: [
      "V = Vertical (खड़ी column में खोज), H = Horizontal (आड़ी row में खोज)।",
      "<b>row_index_num</b> में heading वाली row भी 1 गिनी जाती है: \"City\" heading = row 1, पहला data = 2, तीसरी row = दूसरा data।",
      "आख़िर में FALSE = exact match, VLOOKUP की तरह।",
    ],
  },
  {
    key: "index-match", card: "INDEX + MATCH", section: "I", fns: ["INDEX", "MATCH"],
    syntax: "=INDEX(return_range, MATCH(lookup_value, lookup_range, 0))",
    en: "MATCH finds the position of a value; INDEX returns the value at that position from another range.",
    hi: "MATCH किसी value की position बताता है; INDEX दूसरी range में उसी position की value लाता है।",
    use: "जब खोज वाली column बाईं ओर न हो, topper का नाम (MAX / LARGE के साथ), VLOOKUP से ज़्यादा flexible lookup।",
    why: [
      "<code>=MATCH(179,G2:G9,0)</code> = 5 → 179 list में 5वें स्थान पर है। <b>0</b> = exact match (VLOOKUP के FALSE जैसा)।",
      "<code>=INDEX(B2:B9,5)</code> = B2:B9 का 5वाँ नाम → “Suresh Bairwa”।",
      "दोनों जोड़कर: MATCH जगह ढूँढता है, INDEX उस जगह से नाम लाता है। दोनों ranges एक ही rows की हों (2 से 9)।",
      "VLOOKUP सिर्फ़ दाईं ओर देख सकता है; INDEX + MATCH किसी भी दिशा में।",
    ],
  },
  {
    key: "lookup", card: "LOOKUP", section: "I", fns: ["LOOKUP"],
    syntax: "=LOOKUP(lookup_value, lookup_vector, result_vector)",
    en: "Finds a value in one range and returns the matching item from another range of the same size.",
    hi: "एक range में value खोजकर उसी स्थान वाली दूसरी range की value लौटाता है।",
    use: "छोटी sorted list में सीधी खोज — Roll No से नाम।",
    why: [
      "lookup_vector <b>छोटे से बड़े क्रम (sorted)</b> में होनी चाहिए, क्योंकि LOOKUP हमेशा “सबसे पास वाला छोटा” match लेता है।",
      "Exact match की गारंटी नहीं — exam में VLOOKUP(…,FALSE) या INDEX + MATCH ज़्यादा सुरक्षित हैं।",
    ],
  },
  {
    key: "xlookup", card: "XLOOKUP", section: "I", fns: ["XLOOKUP", "XMATCH"],
    syntax: "=XLOOKUP(lookup_value, lookup_array, return_array)",
    en: "The newest lookup function (Excel 2021 / 365 only).",
    hi: "सबसे नया lookup function (सिर्फ़ Excel 2021 / 365)।",
    use: "Excel 2013 (LDC exam) में नहीं है — वहाँ VLOOKUP या INDEX + MATCH।",
    why: ["Excel 2013 में यह function नहीं है, इसलिए #NAME? आएगा।"],
  },
];

const SECTION_FALLBACK: Record<string, string> = { E: "today-now" };
const BY_TOKEN = new Map<string, GuideEntry>();
for (const entry of FORMULA_GUIDE) for (const fn of entry.fns) if (!BY_TOKEN.has(fn)) BY_TOKEN.set(fn, entry);

const FUNCTION_CALL = /([A-Z][A-Z0-9.]*)\s*\(/g;
const stripQuoted = (formula: string) => formula.replace(/"(?:[^"]|"")*"/g, '""');

/** The guide cards a formula needs, the most important first (the outer function first; a root written as ^(1/n)
 *  goes to the root card). `section`, when given, puts the card of that booklet section first. */
export function guideFor(answer: string, opts: { uses?: string[]; mustContain?: string[]; section?: string } = {}): GuideEntry[] {
  const plain = stripQuoted(answer).toUpperCase();
  const tokens: string[] = [];
  if (/\^\s*\(\s*1\s*\//.test(plain) || /POWER\([^,]+,\s*1\s*\//.test(plain)) tokens.push("ROOT");
  const calls = [...plain.matchAll(FUNCTION_CALL)].map((m) => m[1]);
  if (calls.filter((name) => name === "IF").length >= 2) tokens.push("NESTEDIF");
  tokens.push(...calls, ...(opts.uses ?? []));
  for (const op of opts.mustContain ?? []) tokens.push(op);
  // A formula of operators only (=E2+F2, =B3&" - "&D3): the operator card.
  const body = plain.replace(/\$?[A-Z]{1,3}\$?[0-9]+/g, "").replace(FUNCTION_CALL, "");
  for (const op of ["&", "^", "%", "*", "/", "+", "-"]) if (body.includes(op)) tokens.push(op);
  const out: GuideEntry[] = [];
  for (const token of tokens) { const entry = BY_TOKEN.get(token); if (entry && !out.includes(entry)) out.push(entry); }
  if (opts.section) {
    const own = out.findIndex((entry) => entry.section === opts.section);
    if (own > 0) out.unshift(...out.splice(own, 1));
    // Date sums (=H3-H2, =H2+30) are taught on the TODAY / NOW card (a date is a number of days).
    const fallbackKey = own < 0 ? SECTION_FALLBACK[opts.section] : undefined;
    const fallback = fallbackKey ? FORMULA_GUIDE.find((entry) => entry.key === fallbackKey) : undefined;
    if (fallback) out.unshift(fallback);
  }
  return out;
}

/** The booklet page of a guide card (from the last booklet build). */
export const guidePage = (entry: GuideEntry): number | undefined => FORMULA_BOOKLET_PAGES.cards[entry.key];
export const sectionPage = (section: string): number | undefined => FORMULA_BOOKLET_PAGES.sections[section];

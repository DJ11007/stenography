// Formula Practice sets for the full Excel screen (owner, 6 Dec 2026: "proper excel sheet ... like our questions in
// the excel test"). Two kinds:
// - booklet: the booklet's sections A-J and M, on the booklet's sample sheet; each question has its own answer cell
//   in column K (column J names the question), so all of a section's answers sit on one sheet. Ids unchanged, so
//   progress saved before stays.
// - exam: new sets worded like the Excel Efficiency test questions -- a 40-row sheet, a formula filled down a whole
//   column, checked row by row like the test, plus a few single-cell summary questions.
// New sets take unused single letters (the progress table allows ids ^[A-Z][0-9]{1,2}$).
// Kept out of client components: the page passes a set's questions only to students who have access.
import type { ExcelDocument, SheetCell, SheetSettings } from "./excel-document.ts";
import { DEFAULT_SHEET_SETTINGS } from "./excel-document.ts";
import type { SheetCells } from "./excel-formula.ts";
import { PRACTICE_QUESTIONS, PRACTICE_SECTIONS, SAMPLE_COLUMNS, SAMPLE_HEAD, SAMPLE_ROWS, serial } from "./formula-practice.ts";
import type { PracticeSetKind, PracticeSetSummary, SetQuestion } from "./formula-practice-set-check.ts";

export type PracticeSet = PracticeSetSummary & { questions: SetQuestion[]; document: ExcelDocument };

const BLANK: SheetCell = { value: null, formula: null, bold: false, italic: false, underline: false, fontColor: null, fillColor: null, border: null, numberFormat: "General", align: null };
const HEAD_FILL = "DDEBF7", ANSWER_FILL = "FFF2CC", LABEL_FILL = "E2EFDA";

type Builder = { cells: Record<string, SheetCell>; widths: Record<string, number> };
const put = (b: Builder, ref: string, value: string | number, extra: Partial<SheetCell> = {}) => { b.cells[ref] = { ...BLANK, value, ...extra }; };
const head = (b: Builder, ref: string, text: string, fill = HEAD_FILL) => put(b, ref, text, { bold: true, fillColor: fill, align: "center" });

function toDocument(b: Builder, rows: number, cols: number, name: string): ExcelDocument {
  // Widths are written in pixels here; the sheet keeps Excel's unit (characters, about 7 px each).
  const colWidths = Object.fromEntries(Object.entries(b.widths).map(([col, px]) => [col, Math.round(px / 7)]));
  const sheet: SheetSettings = { ...DEFAULT_SHEET_SETTINGS, name, freeze: "A2", colWidths };
  return { schemaVersion: "3", rows: Math.max(rows, 60), cols: Math.max(cols, 20), cells: b.cells, merges: [], sheet, operations: [], savedAt: "2026-12-06T00:00:00.000Z" };
}

// ---------- deterministic data (the same sheet for every student, on the server and in the browser) ----------
function random(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const FIRST = ["Rahul", "Priya", "Amit", "Neha", "Suresh", "Kavita", "Manoj", "Pooja", "Vikram", "Sunita", "Deepak", "Anita", "Rakesh", "Meena", "Sanjay", "Rekha", "Ajay", "Seema", "Mukesh", "Geeta", "Rohit", "Komal", "Naresh", "Pinki", "Dinesh", "Mamta", "Lokesh", "Sapna", "Hemant", "Jyoti", "Kamal", "Nisha", "Pawan", "Ritu", "Gopal", "Shalu", "Arjun", "Payal", "Mahesh", "Divya"];
const LAST = ["Sharma", "Meena", "Gupta", "Bairwa", "Saini", "Yadav", "Jat", "Verma", "Choudhary", "Jain", "Gurjar", "Singh", "Kumawat", "Agarwal", "Mali", "Rathore"];
const CITIES = ["Jaipur", "Ajmer", "Kota", "Jodhpur", "Udaipur", "Bikaner", "Alwar", "Sikar"];
const ROWS = 40, LAST_ROW = ROWS + 1;
// A new sheet (seed > 0) also mixes the first names, so the rows look new; the first sheet (seed 0) stays as it was.
const names = (base: number, seed: number) => {
  const rnd = random(base + seed * 7919), first = [...FIRST];
  if (seed > 0) for (let i = first.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [first[i], first[j]] = [first[j], first[i]]; }
  return first.map((f) => `${f} ${LAST[Math.floor(rnd() * LAST.length)]}`);
};

// ---------- N: Marksheet ----------
function marksheet(seed: number): PracticeSet {
  const b: Builder = { cells: {}, widths: { B: 130, J: 90, K: 70, O: 190, P: 110 } };
  const rnd = random(11 + seed * 7919), list = names(11, seed);
  ["Roll No", "Name", "Gender", "City", "Hindi", "English", "Maths", "Science"].forEach((h, i) => head(b, `${"ABCDEFGH"[i]}1`, h));
  ["Total", "Percentage", "Result", "Grade", "Rank"].forEach((h, i) => head(b, `${"IJKLM"[i]}1`, h, ANSWER_FILL));
  // New sheets spread marks over 20-92 (the first sheet keeps its marks, capped at 92 below).
  const mark = () => (seed ? 20 + Math.floor(rnd() * 73) : 20 + Math.floor(rnd() * 81));
  for (let i = 0; i < ROWS; i++) {
    const r = i + 2;
    put(b, `A${r}`, 1001 + i); put(b, `B${r}`, list[i]); put(b, `C${r}`, i % 2 ? "F" : "M"); put(b, `D${r}`, CITIES[Math.floor(rnd() * CITIES.length)]);
    // Student 5 is the clear topper, so "the name of the topper" has one answer.
    for (const c of "EFGH") put(b, `${c}${r}`, i === 4 ? 96 - "EFGH".indexOf(c) : Math.min(mark(), 92));
  }
  head(b, "O1", "Summary", LABEL_FILL); head(b, "P1", "Answer", ANSWER_FILL);
  ["Highest Total", "Students passed", "Average Maths marks", "Name of the topper"].forEach((t, i) => put(b, `O${i + 2}`, t, { bold: true }));
  const questions: SetQuestion[] = [
    { id: "N1", prompt: "In column I (Total) find the Total marks of Hindi, English, Maths and Science for every student using the SUM function.", hint: "I2 में =SUM(E2:H2) लिखें, फिर I2 का formula नीचे I41 तक fill करें (fill handle पर double-click या Ctrl+D)।", range: `I2:I${LAST_ROW}`, answer: "=SUM(E2:H2)", uses: ["SUM"] },
    { id: "N2", prompt: "In column J (Percentage) find the percentage of every student (maximum marks 400), rounded to 2 decimal places using the ROUND function.", hint: "Percentage = Total / 400 * 100। ROUND(…, 2) से 2 decimal।", range: `J2:J${LAST_ROW}`, answer: "=ROUND(I2/400*100,2)", uses: ["ROUND"] },
    { id: "N3", prompt: "In column K (Result) show \"Pass\" if the student has got 33 or more marks in every subject, otherwise \"Fail\", using the IF and AND functions.", hint: "AND में चारों subjects की शर्त: E2>=33, F2>=33, G2>=33, H2>=33।", range: `K2:K${LAST_ROW}`, answer: "=IF(AND(E2>=33,F2>=33,G2>=33,H2>=33),\"Pass\",\"Fail\")", uses: ["IF", "AND"] },
    { id: "N4", prompt: "In column L (Grade) give Grade \"A\" for a Percentage of 75 or more, \"B\" for 60 or more, \"C\" for 45 or more and \"D\" for the rest, using nested IF.", hint: "बड़ी शर्त पहले: =IF(J2>=75,\"A\",IF(J2>=60,\"B\",…))", range: `L2:L${LAST_ROW}`, answer: "=IF(J2>=75,\"A\",IF(J2>=60,\"B\",IF(J2>=45,\"C\",\"D\")))", uses: ["IF"] },
    { id: "N5", prompt: "In column M (Rank) find the rank of every student by Total (highest Total = rank 1) using the RANK function.", hint: "Range को $ से lock करें: =RANK(I2,$I$2:$I$41) — वरना नीचे fill करने पर range खिसक जाएगी।", range: `M2:M${LAST_ROW}`, answer: `=RANK(I2,$I$2:$I$${LAST_ROW})`, uses: ["RANK"] },
    { id: "N6", prompt: "In cell P2 find the highest Total using the MAX function.", range: "P2", answer: `=MAX(I2:I${LAST_ROW})`, uses: ["MAX"] },
    { id: "N7", prompt: "In cell P3 count the students who have passed using the COUNTIF function.", hint: "Result column (K) में \"Pass\" गिनें।", range: "P3", answer: `=COUNTIF(K2:K${LAST_ROW},"Pass")`, uses: ["COUNTIF"] },
    { id: "N8", prompt: "In cell P4 find the average marks of Maths, rounded to 1 decimal place.", range: "P4", answer: `=ROUND(AVERAGE(G2:G${LAST_ROW}),1)`, uses: ["ROUND", "AVERAGE"] },
    { id: "N9", prompt: "In cell P5 find the name of the student who has the highest Total using the INDEX and MATCH functions.", hint: "=INDEX(नाम वाली range, MATCH(सबसे बड़ा Total, Total वाली range, 0))", range: "P5", answer: `=INDEX(B2:B${LAST_ROW},MATCH(MAX(I2:I${LAST_ROW}),I2:I${LAST_ROW},0))`, uses: ["INDEX", "MATCH"] },
  ];
  return { id: "N", title: "Marksheet — Total, %, Result, Grade, Rank", kind: "exam", intro: "40 students की marksheet। हर column का formula पूरे column (row 2 से 41) में भरें — test की तरह हर row जाँची जाएगी।", questionIds: questions.map((q) => q.id), questions, document: toDocument(b, LAST_ROW, 16, "Marksheet") };
}

// ---------- P: Salary sheet ----------
function salary(seed: number): PracticeSet {
  const b: Builder = { cells: {}, widths: { B: 130, C: 90, F: 95, I: 95, K: 95, N: 230, O: 110 } };
  const rnd = random(23 + seed * 7919), list = names(23, seed);
  ["Emp ID", "Name", "Department", "Post", "Basic Pay", "Joining Date"].forEach((h, i) => head(b, `${"ABCDEF"[i]}1`, h));
  ["DA", "HRA", "Gross Salary", "PF", "Net Salary", "Experience"].forEach((h, i) => head(b, `${"GHIJKL"[i]}1`, h, ANSWER_FILL));
  const depts = ["Accounts", "Sales", "HR", "IT"], posts = ["Clerk", "Officer", "Manager"];
  for (let i = 0; i < ROWS; i++) {
    // Row 2 is always a Sales Officer (so the AVERAGEIFS question always has someone to average); every 7th is a Manager.
    const r = i + 2, post = i === 0 ? "Officer" : posts[i % 7 === 0 ? 2 : Math.floor(rnd() * 2)];
    const basic = (post === "Manager" ? 45000 : post === "Officer" ? 28000 : 16000) + Math.floor(rnd() * 20) * 500;
    put(b, `A${r}`, `E${1001 + i}`); put(b, `B${r}`, list[i]); put(b, `C${r}`, i === 0 ? "Sales" : depts[Math.floor(rnd() * depts.length)]); put(b, `D${r}`, post);
    put(b, `E${r}`, basic);
    put(b, `F${r}`, serial(1 + Math.floor(rnd() * 28), 1 + Math.floor(rnd() * 12), 2008 + Math.floor(rnd() * 17)), { numberFormat: "ShortDate" });
  }
  head(b, "N1", "Summary", LABEL_FILL); head(b, "O1", "Answer", ANSWER_FILL);
  ["Total Net Salary of Accounts", "Number of Managers", "Average Basic Pay of Sales Officers", "Name of employee E1025"].forEach((t, i) => put(b, `N${i + 2}`, t, { bold: true }));
  const questions: SetQuestion[] = [
    { id: "P1", prompt: "In column G (DA) find the Dearness Allowance of every employee, which is 42% of the Basic Pay.", hint: "=E2*42% — फिर पूरे column में fill करें।", range: `G2:G${LAST_ROW}`, answer: "=E2*42%", uses: [] },
    { id: "P2", prompt: "In column H (HRA) find the HRA: 20% of the Basic Pay for a Manager and 10% for everyone else, using the IF function.", hint: "Text की शर्त quotes में: D2=\"Manager\"", range: `H2:H${LAST_ROW}`, answer: "=IF(D2=\"Manager\",E2*20%,E2*10%)", uses: ["IF"] },
    { id: "P3", prompt: "In column I (Gross Salary) find Basic Pay + DA + HRA for every employee.", range: `I2:I${LAST_ROW}`, answer: "=E2+G2+H2", uses: [] },
    { id: "P4", prompt: "In column J (PF) find the Provident Fund, which is 12% of the Basic Pay rounded to the nearest rupee, using the ROUND function.", hint: "ROUND(…, 0) = पूरा रुपया।", range: `J2:J${LAST_ROW}`, answer: "=ROUND(E2*12%,0)", uses: ["ROUND"] },
    { id: "P5", prompt: "In column K (Net Salary) find Gross Salary minus PF for every employee.", range: `K2:K${LAST_ROW}`, answer: "=I2-J2", uses: [] },
    { id: "P6", prompt: "In column L (Experience) find the completed years of service from the Joining Date to 31-03-2026 using the DATEDIF function.", hint: "=DATEDIF(F2,DATE(2026,3,31),\"Y\") — DATEDIF Excel की list में नहीं दिखता, पूरा लिखना पड़ता है।", range: `L2:L${LAST_ROW}`, answer: "=DATEDIF(F2,DATE(2026,3,31),\"Y\")", uses: ["DATEDIF"] },
    { id: "P7", prompt: "In cell O2 find the total Net Salary of the Accounts department using the SUMIF function.", range: "O2", answer: `=SUMIF(C2:C${LAST_ROW},"Accounts",K2:K${LAST_ROW})`, uses: ["SUMIF"] },
    { id: "P8", prompt: "In cell O3 count the Managers using the COUNTIF function.", range: "O3", answer: `=COUNTIF(D2:D${LAST_ROW},"Manager")`, uses: ["COUNTIF"] },
    { id: "P9", prompt: "In cell O4 find the average Basic Pay of the Officers of the Sales department, rounded to 2 decimal places, using the AVERAGEIFS and ROUND functions.", hint: "=ROUND(AVERAGEIFS(Basic Pay, Department, \"Sales\", Post, \"Officer\"),2)", range: "O4", answer: `=ROUND(AVERAGEIFS(E2:E${LAST_ROW},C2:C${LAST_ROW},"Sales",D2:D${LAST_ROW},"Officer"),2)`, uses: ["ROUND", "AVERAGEIFS"] },
    { id: "P10", prompt: "In cell O5 find the name of the employee whose Emp ID is E1025 using the VLOOKUP function.", hint: "=VLOOKUP(\"E1025\", A2:B41, 2, FALSE)", range: "O5", answer: `=VLOOKUP("E1025",A2:B${LAST_ROW},2,FALSE)`, uses: ["VLOOKUP"] },
  ];
  return { id: "P", title: "Salary Sheet — DA, HRA, Gross, PF, Net", kind: "exam", intro: "40 employees की salary sheet। % से DA/HRA/PF, IF से HRA, DATEDIF से experience, और SUMIF / COUNTIF / AVERAGEIFS / VLOOKUP वाले summary सवाल।", questionIds: questions.map((q) => q.id), questions, document: toDocument(b, LAST_ROW, 15, "Salary") };
}

// ---------- Q: Electricity bill ----------
function electricity(seed: number): PracticeSet {
  const b: Builder = { cells: {}, widths: { B: 130, D: 110, E: 105, G: 105, H: 95, I: 85, K: 100, M: 210, N: 110 } };
  const rnd = random(37 + seed * 7919), list = names(37, seed);
  ["Consumer No", "Name", "Area", "Previous Reading", "Current Reading"].forEach((h, i) => head(b, `${"ABCDE"[i]}1`, h));
  ["Units", "Energy Charge", "Fixed Charge", "Total Bill", "Status", "Late Payment"].forEach((h, i) => head(b, `${"FGHIJK"[i]}1`, h, ANSWER_FILL));
  for (let i = 0; i < ROWS; i++) {
    const r = i + 2, previous = 1000 + Math.floor(rnd() * 8000);
    put(b, `A${r}`, 50101 + i); put(b, `B${r}`, list[i]); put(b, `C${r}`, rnd() < 0.6 ? "Urban" : "Rural");
    put(b, `D${r}`, previous); put(b, `E${r}`, previous + 40 + Math.floor(rnd() * 420));
  }
  head(b, "M1", "Summary", LABEL_FILL); head(b, "N1", "Answer", ANSWER_FILL);
  ["Highest units used", "Consumers with High use", "Total bill of Urban area", "Average bill"].forEach((t, i) => put(b, `M${i + 2}`, t, { bold: true }));
  const questions: SetQuestion[] = [
    { id: "Q1", prompt: "In column F (Units) find the units used by every consumer (Current Reading − Previous Reading).", range: `F2:F${LAST_ROW}`, answer: "=E2-D2", uses: [] },
    { id: "Q2", prompt: "In column G (Energy Charge) charge ₹5 per unit for the first 100 units and ₹7 per unit for every unit above 100, using the IF function.", hint: "100 तक: Units*5। 100 से ऊपर: 500 + (Units-100)*7।", range: `G2:G${LAST_ROW}`, answer: "=IF(F2<=100,F2*5,500+(F2-100)*7)", uses: ["IF"] },
    { id: "Q3", prompt: "In column H (Fixed Charge) put ₹150 for the Urban area and ₹100 for the Rural area using the IF function.", range: `H2:H${LAST_ROW}`, answer: "=IF(C2=\"Urban\",150,100)", uses: ["IF"] },
    { id: "Q4", prompt: "In column I (Total Bill) find Energy Charge + Fixed Charge using the SUM function.", range: `I2:I${LAST_ROW}`, answer: "=SUM(G2:H2)", uses: ["SUM"] },
    { id: "Q5", prompt: "In column J (Status) show \"High\" if the units are more than 300, otherwise \"Normal\".", range: `J2:J${LAST_ROW}`, answer: "=IF(F2>300,\"High\",\"Normal\")", uses: ["IF"] },
    { id: "Q6", prompt: "In column K (Late Payment) find the bill with a 5% late fee added, rounded to the nearest rupee, using the ROUND function.", hint: "=ROUND(I2*105%,0) या =ROUND(I2+I2*5%,0)", range: `K2:K${LAST_ROW}`, answer: "=ROUND(I2*105%,0)", uses: ["ROUND"] },
    { id: "Q7", prompt: "In cell N2 find the highest units used using the MAX function.", range: "N2", answer: `=MAX(F2:F${LAST_ROW})`, uses: ["MAX"] },
    { id: "Q8", prompt: "In cell N3 count the consumers whose Status is \"High\" using the COUNTIF function.", range: "N3", answer: `=COUNTIF(J2:J${LAST_ROW},"High")`, uses: ["COUNTIF"] },
    { id: "Q9", prompt: "In cell N4 find the total bill of the Urban area using the SUMIF function.", range: "N4", answer: `=SUMIF(C2:C${LAST_ROW},"Urban",I2:I${LAST_ROW})`, uses: ["SUMIF"] },
    { id: "Q10", prompt: "In cell N5 find the average Total Bill, rounded to 2 decimal places.", range: "N5", answer: `=ROUND(AVERAGE(I2:I${LAST_ROW}),2)`, uses: ["ROUND", "AVERAGE"] },
  ];
  return { id: "Q", title: "Electricity Bill — Units, slab charge, IF", kind: "exam", intro: "40 consumers का बिजली बिल। Units, slab वाला IF, fixed charge, 5% late fee और summary।", questionIds: questions.map((q) => q.id), questions, document: toDocument(b, LAST_ROW, 14, "Bill") };
}

// ---------- R: Admission register (text and date) ----------
function admission(seed: number): PracticeSet {
  const b: Builder = { cells: {}, widths: { B: 160, C: 95, G: 140, H: 95, I: 95, K: 80, M: 100, O: 230, P: 120 } };
  const rnd = random(53 + seed * 7919), list = names(53, seed);
  ["Form No", "Student Name", "DOB", "City"].forEach((h, i) => head(b, `${"ABCD"[i]}1`, h));
  ["Proper Name", "First Name", "Name Length", "Birth Year", "Age", "City Code", "User ID"].forEach((h, i) => head(b, `${"GHIJKLM"[i]}1`, h, ANSWER_FILL));
  const messy = (name: string, i: number) => {
    const [f, l] = name.split(" ");
    const shapes = [`${f.toLowerCase()} ${l.toLowerCase()}`, `${f.toUpperCase()} ${l.toUpperCase()}`, ` ${f}  ${l} `, `${f.toLowerCase()}   ${l}`, name];
    return shapes[i % shapes.length];
  };
  for (let i = 0; i < ROWS; i++) {
    const r = i + 2;
    put(b, `A${r}`, 2401 + i); put(b, `B${r}`, messy(list[i], i));
    // Student 13 is the youngest, so "the youngest student" has one answer.
    put(b, `C${r}`, i === 12 ? serial(14, 11, 2008) : serial(1 + Math.floor(rnd() * 28), 1 + Math.floor(rnd() * 12), 1998 + Math.floor(rnd() * 10)), { numberFormat: "ShortDate" });
    put(b, `D${r}`, CITIES[Math.floor(rnd() * CITIES.length)]);
  }
  head(b, "O1", "Summary", LABEL_FILL); head(b, "P1", "Answer", ANSWER_FILL);
  ["Students born before 2005", "Students from Jaipur", "Name of the youngest student"].forEach((t, i) => put(b, `O${i + 2}`, t, { bold: true }));
  const questions: SetQuestion[] = [
    { id: "R1", prompt: "In column G (Proper Name) write every Student Name in proper case without extra spaces using the PROPER and TRIM functions.", hint: "=PROPER(TRIM(B2)) — TRIM फ़ालतू spaces हटाता है, PROPER हर शब्द का पहला अक्षर बड़ा करता है।", range: `G2:G${LAST_ROW}`, answer: "=PROPER(TRIM(B2))", uses: ["PROPER", "TRIM"] },
    { id: "R2", prompt: "In column H (First Name) take the first name from the Proper Name (column G) using the LEFT and FIND functions.", hint: "पहले space तक: =LEFT(G2,FIND(\" \",G2)-1)", range: `H2:H${LAST_ROW}`, answer: "=LEFT(G2,FIND(\" \",G2)-1)", uses: ["LEFT", "FIND"] },
    { id: "R3", prompt: "In column I (Name Length) count the characters of the Student Name without the extra spaces using the LEN and TRIM functions.", range: `I2:I${LAST_ROW}`, answer: "=LEN(TRIM(B2))", uses: ["LEN", "TRIM"] },
    { id: "R4", prompt: "In column J (Birth Year) find the year of birth from the DOB using the YEAR function.", range: `J2:J${LAST_ROW}`, answer: "=YEAR(C2)", uses: ["YEAR"] },
    { id: "R5", prompt: "In column K (Age) find the age in completed years on 01-01-2026 using the DATEDIF function.", hint: "=DATEDIF(C2,DATE(2026,1,1),\"Y\")", range: `K2:K${LAST_ROW}`, answer: "=DATEDIF(C2,DATE(2026,1,1),\"Y\")", uses: ["DATEDIF"] },
    { id: "R6", prompt: "In column L (City Code) write the first 3 letters of the City in capital letters using the UPPER and LEFT functions.", range: `L2:L${LAST_ROW}`, answer: "=UPPER(LEFT(D2,3))", uses: ["UPPER", "LEFT"] },
    { id: "R7", prompt: "In column M (User ID) join the first 3 letters of the First Name in small letters with the Form No (for example rah2401) using LOWER, LEFT and &.", hint: "=LOWER(LEFT(H2,3))&A2", range: `M2:M${LAST_ROW}`, answer: "=LOWER(LEFT(H2,3))&A2", uses: ["LOWER", "LEFT"], mustContain: ["&"] },
    { id: "R8", prompt: "In cell P2 count the students born before the year 2005 using the COUNTIF function on the Birth Year column.", range: "P2", answer: `=COUNTIF(J2:J${LAST_ROW},"<2005")`, uses: ["COUNTIF"] },
    { id: "R9", prompt: "In cell P3 count the students from Jaipur using the COUNTIF function.", range: "P3", answer: `=COUNTIF(D2:D${LAST_ROW},"Jaipur")`, uses: ["COUNTIF"] },
    { id: "R10", prompt: "In cell P4 find the Proper Name of the youngest student (latest DOB) using the INDEX, MATCH and MAX functions.", range: "P4", answer: `=INDEX(G2:G${LAST_ROW},MATCH(MAX(C2:C${LAST_ROW}),C2:C${LAST_ROW},0))`, uses: ["INDEX", "MATCH", "MAX"] },
  ];
  return { id: "R", title: "Admission Register — Text & Date formulas", kind: "exam", intro: "40 forms का register: नाम ठीक करना (PROPER, TRIM), first name (LEFT, FIND), DOB से साल और उम्र (YEAR, DATEDIF), User ID (&)।", questionIds: questions.map((q) => q.id), questions, document: toDocument(b, LAST_ROW, 16, "Admission") };
}

// ---------- booklet sections on the full Excel screen ----------
function bookletSet(sectionId: string): PracticeSet {
  const section = PRACTICE_SECTIONS.find((s) => s.id === sectionId)!;
  const list = PRACTICE_QUESTIONS.filter((q) => q.section === sectionId);
  const b: Builder = { cells: {}, widths: { B: 120, H: 90, K: 150 } };
  SAMPLE_HEAD.forEach((h, i) => head(b, `${SAMPLE_COLUMNS[i]}1`, h));
  SAMPLE_ROWS.forEach((row, r) => row.forEach((value, c) => put(b, `${SAMPLE_COLUMNS[c]}${r + 2}`, value, SAMPLE_COLUMNS[c] === "H" ? { numberFormat: "ShortDate" } : {})));
  head(b, "J1", "Question", LABEL_FILL); head(b, "K1", "Answer", ANSWER_FILL);
  const questions: SetQuestion[] = list.map((q, i) => {
    put(b, `J${i + 2}`, `Q${i + 1}`, { bold: true, align: "center" });
    return { id: q.id, prompt: q.prompt, hint: q.hint ?? `Booklet page ${q.page} पर इसी function का example देखें।`, range: `K${i + 2}`, answer: q.answer, uses: q.uses, mustContain: q.mustContain, label: `Q${i + 1}`, page: q.page, card: q.card };
  });
  const intro = section.intro ?? `Booklet के "${section.title}" वाले सवाल, उसी sample sheet पर, असली Excel screen में। हर सवाल का answer column K में उसकी row पर लिखें (Q1 → K2, Q2 → K3 …)।`;
  return { id: section.id, title: section.title, kind: "booklet", intro, timed: section.timed, page: section.page, questionIds: questions.map((q) => q.id), questions, document: toDocument(b, Math.max(9, list.length + 1), 11, "Sample") };
}

const EXAM_BUILDERS: Record<string, (seed: number) => PracticeSet> = { N: marksheet, P: salary, Q: electricity, R: admission };
let cache: PracticeSet[] | null = null;
/** Every set: the booklet sections first (their old order), then the exam-style sets (their first sheet, seed 0). */
export function practiceSets(): PracticeSet[] {
  cache ??= [...PRACTICE_SECTIONS.map((s) => bookletSet(s.id)), ...Object.values(EXAM_BUILDERS).map((build) => build(0))];
  return cache;
}
/** A set; for an exam-style set, seed > 0 gives a fresh sheet (new names and numbers, same questions). The booklet
 *  sets keep the booklet's sample sheet. */
export function practiceSet(id: string, seed = 0): PracticeSet | undefined {
  const build = EXAM_BUILDERS[id];
  if (build && Number.isInteger(seed) && seed > 0 && seed <= 999_999) return build(seed);
  return practiceSets().find((s) => s.id === id);
}
/** Test mode (exam-style sets): minutes allowed and marks, as in the RSSB LDC Excel paper (25 marks). */
export const TEST_MARKS = 25;
export const testMinutes = (set: PracticeSet) => Math.max(10, Math.round(set.questions.length * 2));
export const PRACTICE_SET_KINDS: Record<PracticeSetKind, string> = { exam: "Exam-style sheets (like the Excel test)", booklet: "Formula booklet" };
/** The starting sheet's values, for the checker. */
export const originalCells = (set: PracticeSet): SheetCells => Object.fromEntries(Object.entries(set.document.cells).map(([ref, c]) => [ref, { value: c.value, formula: c.formula }]));
/** Every question id there is, for progress counts. */
export const allPracticeQuestionIds = () => practiceSets().flatMap((s) => s.questionIds);

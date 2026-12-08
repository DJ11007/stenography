import assert from "node:assert/strict";
import test from "node:test";
import { PRACTICE_QUESTIONS, PRACTICE_SECTIONS, checkPracticeAnswer, sampleCells } from "../lib/formula-practice.ts";
import { evaluateFormula } from "../lib/excel-formula.ts";

// Every question's booklet formula must give the booklet's printed result on the sample sheet, and pass its own check.
test("every booklet answer gives the booklet result and passes the checker", () => {
  for (const q of PRACTICE_QUESTIONS) {
    const result = checkPracticeAnswer(q, q.answer);
    assert.ok(result.ok, `${q.id} ${q.answer} → ${JSON.stringify(result)} (expected ${q.expected})`);
  }
});

test("ids are unique, every question has a known section and an answer cell in column J", () => {
  const ids = new Set(PRACTICE_QUESTIONS.map((q) => q.id));
  assert.equal(ids.size, PRACTICE_QUESTIONS.length);
  for (const q of PRACTICE_QUESTIONS) {
    assert.ok(PRACTICE_SECTIONS.some((s) => s.id === q.section), q.id);
    assert.match(q.cell, /^J[2-9]$/, q.id);
    assert.match(q.id, /^[A-Z][0-9]{1,2}$/);
  }
});

test("the checker refuses typed answers, missing functions and missing operators", () => {
  const sum = PRACTICE_QUESTIONS.find((q) => q.answer === "=SUM(E2:E9)");
  assert.equal(checkPracticeAnswer(sum, "532").reason, "not-formula");
  assert.equal(checkPracticeAnswer(sum, "=532").reason, "missing-function");
  assert.equal(checkPracticeAnswer(sum, "=E2+E3+E4+E5+E6+E7+E8+E9").reason, "missing-function");
  assert.equal(checkPracticeAnswer(sum, "=SUM(532)").reason, "no-reference");
  assert.ok(checkPracticeAnswer(sum, "=sum(e2:e9)").ok, "lower case is fine, as in Excel");
  assert.equal(checkPracticeAnswer(sum, "=SUM(E2:E8)").reason, "wrong");
  const pct = PRACTICE_QUESTIONS.find((q) => q.answer === "=G2*10%");
  assert.equal(checkPracticeAnswer(pct, "=G2*0.1").reason, "missing-operator");
  const proper = PRACTICE_QUESTIONS.find((q) => q.answer === "=PROPER(TRIM(B4))");
  assert.equal(checkPracticeAnswer(proper, "=PROPER(B4)").reason, "missing-function");
  assert.equal(checkPracticeAnswer(proper, "=TRIM(PROPER(B4))").ok, true, "either order gives Amit Kumar");
  const vlookup = PRACTICE_QUESTIONS.find((q) => q.answer === "=VLOOKUP(104,A2:H9,2,FALSE)");
  assert.equal(checkPracticeAnswer(vlookup, "=VLOOKUP(104,$A$2:$H$9,2,0)").ok, true);
  assert.equal(checkPracticeAnswer(vlookup, "=VLOOKUP(104,A2:H9,3,FALSE)").reason, "wrong");
});

test("the new Excel 2013 functions", () => {
  const cells = sampleCells();
  const e = (f) => evaluateFormula(f, cells);
  assert.equal(e('=TEXT(1234.5,"#,##0.00")'), "1,234.50");
  assert.equal(e('=TEXT(0.256,"0%")'), "26%");
  assert.equal(e('=TEXT(H2,"dd/mm/yyyy")'), "15/08/2002");
  assert.equal(e('=TEXT(TIME(18,5,0),"hh:mm AM/PM")'), "06:05 PM");
  assert.equal(e('=DATEDIF(H2,DATE(2026,1,1),"YM")'), 4);
  assert.equal(e("=EDATE(DATE(2026,1,31),1)"), e("=DATE(2026,2,28)"));
  assert.equal(e("=CEILING(4.2,0.5)"), 4.5);
  assert.equal(e("=QUOTIENT(-7,2)"), -3);
  assert.equal(e('=SEARCH("s?resh",B6)'), 1);
  assert.equal(e('=SECOND("10:20:30")'), 30);
  assert.equal(e("=LCM(4,6,10)"), 60);
  assert.equal(e("=WEEKDAY(H2,3)"), 3);
  assert.equal(e('=VALUE("12%")'), 0.12);
  assert.equal(e("=FACT(-1)"), "#NUM!");
});

// Progress is saved by question id, and first-edition questions get their id from their position. Inserting new
// questions must never change what an old id means (new ones carry an explicit id instead).
test("first-edition question ids keep their questions", () => {
  const answers = new Map(PRACTICE_QUESTIONS.map((q) => [q.id, q.answer]));
  const fixed = {
    A3: "=E2^2", A12: "=IF(MOD(A2,2)=0,\"Even\",\"Odd\")", A16: "=SQRT(144)",
    B1: "=ROUND(67.25,1)", B8: "=INT(-12.9)", B12: "=CEILING(23,5)",
    C5: "=PROPER(TRIM(B4))", C13: "=FIND(\" \",B3)", C20: "=VALUE(\"0150\")",
    D2: "=IF(E4<40,\"Re-exam\",\"\")", D7: "=IF(OR(E3>=90,F3>=90),\"Merit\",\"-\")", D10: "=IFERROR(G2/0,0)",
    E8: "=DATEDIF(H3,DATE(2026,1,1),\"M\")", E9: "=WEEKDAY(H2)", E10: "=WEEKDAY(H2,2)", E11: "=EDATE(H2,6)", E12: "=EOMONTH(H2,0)", E15: "=MINUTE(\"18:45\")",
  };
  for (const [id, answer] of Object.entries(fixed)) assert.equal(answers.get(id), answer, id);
});

// Formula guide (8 Dec 2026): every A–I question points to a booklet card of its own section, with the card's page;
// every guide card is printed in the booklet (pages.py fails otherwise) and has its meaning in both languages.
test("every booklet question links to its booklet card and page", async () => {
  const { FORMULA_GUIDE, guidePage, guideFor } = await import("../lib/formula-guide.ts");
  const keys = new Set();
  for (const entry of FORMULA_GUIDE) {
    assert.ok(!keys.has(entry.key), `duplicate key ${entry.key}`); keys.add(entry.key);
    assert.ok(entry.en && entry.hi && entry.use && entry.why.length, `${entry.key} needs en, hi, use and why`);
    assert.ok(guidePage(entry), `${entry.key} has no booklet page: run docs/excel-booklet/pages.py`);
  }
  for (const q of PRACTICE_QUESTIONS.filter((item) => !"JM".includes(item.section))) {
    const card = FORMULA_GUIDE.find((entry) => entry.key === q.card);
    assert.ok(card && card.section === q.section, `${q.id} ${q.answer} has no card in section ${q.section}`);
    assert.equal(q.page, guidePage(card), `${q.id} page`);
  }
  assert.equal(guideFor("=27^(1/3)")[0].key, "power-root");
  assert.equal(guideFor("=IF(G2>=160,\"A\",IF(G2>=120,\"B\",\"C\"))")[0].key, "nested-if");
  assert.equal(PRACTICE_SECTIONS.find((s) => s.id === "M").intro.includes(`page ${PRACTICE_SECTIONS.find((s) => s.id === "M").page}`), true);
});

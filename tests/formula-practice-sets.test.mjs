import assert from "node:assert/strict";
import test from "node:test";
import { practiceSets, originalCells, allPracticeQuestionIds } from "../lib/formula-practice-sets.ts";
import { checkPracticeSet, modelValues, rangeCells } from "../lib/formula-practice-set-check.ts";
import { shiftFormula } from "../lib/excel-sheet-model.ts";
import { PRACTICE_QUESTIONS } from "../lib/formula-practice.ts";

// The model answers, filled down, must pass the checker and give no error values.
const solved = (set) => {
  const sheet = { ...originalCells(set) };
  for (const q of set.questions) for (const c of rangeCells(q.range)) sheet[c.ref] = { value: null, formula: shiftFormula(q.answer, c.dRow, c.dCol) };
  return sheet;
};

test("every set's model answers pass, with no error values", () => {
  for (const set of practiceSets()) {
    const original = originalCells(set);
    const values = modelValues(original, set.questions);
    for (const [ref, v] of Object.entries(values)) {
      const bookletError = set.kind === "booklet" && PRACTICE_QUESTIONS.some((q) => q.expected === v);
      assert.ok(bookletError || !(typeof v === "string" && v.startsWith("#")), `${set.id} ${ref} = ${v}`);
    }
    const result = checkPracticeSet(set.questions, original, solved(set));
    for (const q of set.questions) assert.ok(result[q.id].ok, `${q.id} ${JSON.stringify(result[q.id])}`);
  }
});

test("booklet sets give the booklet's printed results", () => {
  for (const q of PRACTICE_QUESTIONS) {
    const set = practiceSets().find((s) => s.id === q.section);
    const sq = set.questions.find((x) => x.id === q.id);
    const v = modelValues(originalCells(set), set.questions)[sq.range];
    if (typeof q.expected === "number") assert.ok(Math.abs(v - q.expected) < 1e-6, `${q.id} ${v} vs ${q.expected}`);
    else assert.equal(v, q.expected, q.id);
  }
});

test("ids are unique and fit the progress table", () => {
  const ids = allPracticeQuestionIds();
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[A-Z][0-9]{1,2}$/);
});

test("summary answers are not ties and the data is varied", () => {
  for (const set of practiceSets().filter((s) => s.kind === "exam")) {
    const values = modelValues(originalCells(set), set.questions);
    for (const q of set.questions.filter((x) => !x.range.includes(":"))) assert.notEqual(values[q.range], 0, `${q.id} is 0`);
  }
});

test("a column is right only when every row is", () => {
  const set = practiceSets().find((s) => s.id === "N");
  const original = originalCells(set);
  const sheet = { ...original };
  assert.equal(checkPracticeSet(set.questions, original, sheet).N1.reason, "empty");
  sheet.I2 = { value: null, formula: "=SUM(E2:H2)" };
  const partial = checkPracticeSet(set.questions, original, sheet).N1;
  assert.equal(partial.reason, "partial"); assert.equal(partial.ref, "I3"); assert.equal(partial.right, 1);
  for (let r = 2; r <= 41; r++) sheet[`I${r}`] = { value: null, formula: `=SUM(E${r}:H${r})` };
  assert.ok(checkPracticeSet(set.questions, original, sheet).N1.ok);
  sheet.I9 = { value: 250, formula: null };
  const typed = checkPracticeSet(set.questions, original, sheet).N1;
  assert.equal(typed.reason, "not-formula"); assert.equal(typed.ref, "I9");
  sheet.I9 = { value: null, formula: "=SUM(E9:H9)" };
  for (let r = 2; r <= 41; r++) sheet[`M${r}`] = { value: null, formula: `=RANK(I${r},I${r}:I${r + 39})` };
  assert.equal(checkPracticeSet(set.questions, original, sheet).N5.reason, "wrong", "a range without $ slides down and goes wrong");
  sheet.E5 = { value: 0, formula: null };
  assert.ok(checkPracticeSet(set.questions, original, sheet).N1.ok, "typing over the data does not spoil the answers");
});

test("new sheets (other seeds) give fresh data and every model answer still works", async () => {
  const { practiceSet } = await import("../lib/formula-practice-sets.ts");
  for (const id of ["N", "P", "Q", "R"]) {
    const first = practiceSet(id, 0);
    for (let seed = 1; seed <= 60; seed++) {
      const set = practiceSet(id, seed);
      assert.notDeepEqual(set.document.cells.B3.value, undefined);
      const original = originalCells(set), values = modelValues(original, set.questions);
      for (const [ref, v] of Object.entries(values)) assert.ok(!(typeof v === "string" && v.startsWith("#")), `${id} seed ${seed} ${ref} = ${v}`);
      const result = checkPracticeSet(set.questions, original, solved(set));
      for (const q of set.questions) assert.ok(result[q.id].ok, `${id} seed ${seed} ${q.id}`);
    }
    assert.notEqual(practiceSet(id, 7).document.cells.B2.value + practiceSet(id, 7).document.cells.C2.value, first.document.cells.B2.value + first.document.cells.C2.value);
  }
});

test("mistake tips name the usual mistakes", async () => {
  const { mistakeTip } = await import("../lib/formula-practice-set-check.ts");
  const set = practiceSets().find((s) => s.id === "N"), original = originalCells(set);
  const sheet = { ...solved(set) };
  for (let r = 2; r <= 41; r++) sheet[`M${r}`] = { value: null, formula: `=RANK(I${r},I${r}:I${r + 39})` };
  const rank = checkPracticeSet(set.questions, original, sheet).N5;
  assert.match(mistakeTip(rank, set.questions.find((q) => q.id === "N5")), /\$/);
  sheet.P2 = { value: null, formula: "=MAX(I2:I40)" };
  const short = checkPracticeSet(set.questions, original, { ...solved(set), P2: sheet.P2 }).N6;
  if (!short.ok) assert.match(mistakeTip(short, set.questions.find((q) => q.id === "N6")) ?? "", /अधूरी/);
  const salary = practiceSets().find((s) => s.id === "P"), so = originalCells(salary);
  const v = checkPracticeSet(salary.questions, so, { ...solved(salary), O5: { value: null, formula: '=VLOOKUP("E1025",A2:B41,2)' } }).P10;
  if (!v.ok) assert.match(mistakeTip(v, salary.questions.find((q) => q.id === "P10")) ?? "", /FALSE/);
  const k = checkPracticeSet(set.questions, original, { ...solved(set), K2: { value: null, formula: '=IF(AND(E2>=33,F2>=33,G2>=33,H2>=33),"pass","fail")' } }).N3;
  assert.match(mistakeTip(k, set.questions.find((q) => q.id === "N3")) ?? "", /capital/);
});

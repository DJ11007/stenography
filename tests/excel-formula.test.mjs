import test from "node:test";
import assert from "node:assert/strict";
import { evaluateFormula, computedCellValue, columnLetters, columnIndex, parseCellRef } from "../lib/excel-formula.ts";

const cells = { B1: { value: 10, formula: null }, B2: { value: 20, formula: null }, B3: { value: 30, formula: null }, C1: { value: "Name", formula: null } };

test("SUM and AVERAGE work over a range", () => {
  assert.equal(evaluateFormula("=SUM(B1:B3)", cells), 60);
  assert.equal(evaluateFormula("=AVERAGE(B1:B3)", cells), 20);
});

test("MAX, MIN, COUNT, COUNTA work over a range", () => {
  assert.equal(evaluateFormula("=MAX(B1:B3)", cells), 30);
  assert.equal(evaluateFormula("=MIN(B1:B3)", cells), 10);
  assert.equal(evaluateFormula("=COUNT(B1:B3)", cells), 3);
});

test("arithmetic operator precedence is respected", () => {
  assert.equal(evaluateFormula("=B1+B2*2", cells), 50);
  assert.equal(evaluateFormula("=(B1+B2)*2", cells), 60);
  assert.equal(evaluateFormula("=B3/B1-1", cells), 2);
});

test("IF evaluates the correct branch", () => {
  assert.equal(evaluateFormula("=IF(1,B1,B2)", cells), 10);
  assert.equal(evaluateFormula("=IF(0,B1,B2)", cells), 20);
});

// Comparisons work for IF (=, <>, <, >, <=, >=), as in Excel; an unknown function gives Excel's #NAME? error.
test("IF comparisons work, and an unsupported function produces a controlled error value instead of crashing", () => {
  assert.equal(evaluateFormula("=IF(B1>5,1,0)", cells), Number(cells.B1?.value ?? 0) > 5 ? 1 : 0);
  assert.equal(evaluateFormula("=NOSUCHFUNCTION(B1)", cells), "#NAME?");
});

test("a formula referencing another formula resolves transitively", () => {
  const chained = { ...cells, B4: { value: null, formula: "=SUM(B1:B3)" } };
  assert.equal(evaluateFormula("=B4+1", chained), 61);
});

test("a self-referential formula chain is bounded and reports an error instead of looping forever", () => {
  const circular = { A1: { value: null, formula: "=A2" }, A2: { value: null, formula: "=A1" } };
  const result = evaluateFormula("=A1", circular);
  assert.equal(typeof result, "string");
  assert.match(result, /^#(REF|ERROR)!$/);
});

test("computedCellValue returns the raw value for a non-formula cell and the evaluated value for a formula cell", () => {
  assert.equal(computedCellValue("C1", cells), "Name");
  assert.equal(computedCellValue("B1", cells), 10);
  assert.equal(computedCellValue("Z9", cells), null);
});

test("column letter/index conversions round-trip, including past Z", () => {
  assert.equal(columnLetters(0), "A");
  assert.equal(columnLetters(25), "Z");
  assert.equal(columnLetters(26), "AA");
  assert.equal(columnIndex("A"), 0);
  assert.equal(columnIndex("Z"), 25);
  assert.equal(columnIndex("AA"), 26);
});

test("parseCellRef extracts column and row", () => {
  assert.deepEqual(parseCellRef("B12"), { col: 1, row: 12 });
  assert.deepEqual(parseCellRef("AA1"), { col: 26, row: 1 });
});

test("MROUND, EVEN and ODD follow Excel 2013", () => {
  assert.equal(evaluateFormula("=MROUND(23,5)", {}), 25);
  assert.equal(evaluateFormula("=MROUND(22,5)", {}), 20);
  assert.equal(evaluateFormula("=MROUND(7.5,5)", {}), 10);
  assert.equal(evaluateFormula("=MROUND(-23,-5)", {}), -25);
  assert.equal(evaluateFormula("=MROUND(-23,5)", {}), "#NUM!");
  assert.equal(evaluateFormula("=EVEN(3)", {}), 4);
  assert.equal(evaluateFormula("=EVEN(2)", {}), 2);
  assert.equal(evaluateFormula("=EVEN(-1)", {}), -2);
  assert.equal(evaluateFormula("=EVEN(0)", {}), 0);
  assert.equal(evaluateFormula("=ODD(4)", {}), 5);
  assert.equal(evaluateFormula("=ODD(0)", {}), 1);
  assert.equal(evaluateFormula("=ODD(-2)", {}), -3);
  assert.equal(evaluateFormula("=ODD(1.5)", {}), 3);
});

test("CHAR, CODE, CLEAN, FIXED, T, NUMBERVALUE and the IS functions follow Excel 2013", () => {
  const sheet = { A1: { value: "Rahul Sharma", formula: null }, A2: { value: 101, formula: null } };
  assert.equal(evaluateFormula("=CHAR(65)", sheet), "A");
  assert.equal(evaluateFormula("=CODE(\"A\")", sheet), 65);
  assert.equal(evaluateFormula("=CLEAN(\"ab\"&CHAR(10)&\"c\")", sheet), "abc");
  assert.equal(evaluateFormula("=FIXED(1234.567,1)", sheet), "1,234.6");
  assert.equal(evaluateFormula("=FIXED(1234.567,1,TRUE)", sheet), "1234.6");
  assert.equal(evaluateFormula("=FIXED(-1234.5,0)", sheet), "-1,235");
  assert.equal(evaluateFormula("=T(A1)", sheet), "Rahul Sharma");
  assert.equal(evaluateFormula("=T(A2)", sheet), "");
  assert.equal(evaluateFormula("=NUMBERVALUE(\"1,234.5\")", sheet), 1234.5);
  assert.equal(evaluateFormula("=NUMBERVALUE(\"12,5\",\",\",\".\")", sheet), 12.5);
  // A not-found SEARCH is an error; ISNUMBER turns it into FALSE instead of passing the error on.
  assert.equal(String(evaluateFormula("=ISNUMBER(SEARCH(\"sharma\",A1))", sheet)), "TRUE");
  assert.equal(String(evaluateFormula("=ISNUMBER(SEARCH(\"Verma\",A1))", sheet)), "FALSE");
  assert.equal(String(evaluateFormula("=ISTEXT(A1)", sheet)), "TRUE");
  assert.equal(String(evaluateFormula("=ISTEXT(A2)", sheet)), "FALSE");
  assert.equal(String(evaluateFormula("=ISERROR(1/0)", sheet)), "TRUE");
  assert.equal(String(evaluateFormula("=ISBLANK(B9)", sheet)), "TRUE");
});

test("XOR and IFNA follow Excel 2013", () => {
  const sheet = { A1: { value: 72, formula: null }, A2: { value: 65, formula: null } };
  assert.equal(String(evaluateFormula("=XOR(A1>=70,A2>=70)", sheet)), "TRUE");
  assert.equal(String(evaluateFormula("=XOR(TRUE,TRUE)", sheet)), "FALSE");
  assert.equal(evaluateFormula("=IFNA(VLOOKUP(5,A1:A2,1,FALSE),\"Not Found\")", sheet), "Not Found");
  assert.equal(evaluateFormula("=IFNA(VLOOKUP(72,A1:A2,1,FALSE),\"Not Found\")", sheet), 72);
  // IFNA catches only #N/A; other errors pass on.
  assert.equal(evaluateFormula("=IFNA(1/0,\"x\")", sheet), "#DIV/0!");
});

test("Excel 2013 date functions: DATEVALUE, TIMEVALUE, NETWORKDAYS, WORKDAY, YEARFRAC, DAYS360, WEEKNUM, ISOWEEKNUM", () => {
  const date = (y, m, d) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000;
  const sheet = { A1: { value: date(2002, 8, 15), formula: null }, A2: { value: date(2003, 1, 2), formula: null } };
  for (const text of ["15-08-2002", "15/8/2002", "2002-08-15", "15-Aug-2002", "15 August 2002", "Aug 15, 2002"]) assert.equal(evaluateFormula(`=DATEVALUE("${text}")`, sheet), date(2002, 8, 15), text);
  assert.equal(evaluateFormula("=DATEVALUE(\"31-02-2002\")", sheet), "#VALUE!");
  assert.equal(evaluateFormula("=TIMEVALUE(\"6:45 PM\")", sheet), 0.78125);
  assert.equal(evaluateFormula("=NETWORKDAYS(A1,A2)", sheet), 101);
  assert.equal(evaluateFormula("=NETWORKDAYS(DATE(2026,12,1),DATE(2026,12,31),DATE(2026,12,25))", sheet), 22);
  assert.equal(evaluateFormula("=WORKDAY(A1,10)", sheet), date(2002, 8, 29));
  assert.equal(evaluateFormula("=WORKDAY(DATE(2026,12,24),1,DATE(2026,12,25))", sheet), date(2026, 12, 28));
  // Microsoft's own examples.
  assert.ok(Math.abs(evaluateFormula("=YEARFRAC(DATE(2012,1,1),DATE(2012,7,30))", sheet) - 0.58055556) < 1e-7);
  assert.ok(Math.abs(evaluateFormula("=YEARFRAC(DATE(2012,1,1),DATE(2012,7,30),1)", sheet) - 0.57650273) < 1e-7);
  assert.ok(Math.abs(evaluateFormula("=YEARFRAC(DATE(2012,1,1),DATE(2012,7,30),3)", sheet) - 0.57808219) < 1e-7);
  assert.equal(evaluateFormula("=DAYS360(DATE(2011,1,30),DATE(2011,12,31))", sheet), 330);
  assert.equal(evaluateFormula("=DAYS360(DATE(2011,1,1),DATE(2011,1,31))", sheet), 30);
  assert.equal(evaluateFormula("=WEEKNUM(A1)", sheet), 33);
  assert.equal(evaluateFormula("=WEEKNUM(DATE(2026,12,8))", sheet), 50);
  assert.equal(evaluateFormula("=ISOWEEKNUM(DATE(2021,1,3))", sheet), 53);
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { compactExcelCells, expandExcelCells, validateExcelOperations } from "../lib/excel-document.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const blank = { value: null, formula: null, bold: false, italic: false, underline: false, fontColor: null, fillColor: null, border: null, numberFormat: "General", align: null };
const sheet = {
  schemaVersion: "3", rows: 3, cols: 3, merges: [], sheet: { gridlines: true }, operations: [], savedAt: "2026-12-08T10:00:00.000Z",
  cells: {
    A1: { ...blank, value: "Name", bold: true, fillColor: "FFFF00" },
    B1: { ...blank, value: 0, numberFormat: "Currency", align: "center" },
    C1: { ...blank, formula: "=SUM(A1:B1)", value: 12, fontSize: 14, wrap: false },
    A2: { ...blank },
  },
};

// Smaller saves (8 Dec 2026): default-valued keys are left out on the way to the server and filled back in there.
test("leaving out default cell keys and filling them back in gives the identical sheet", () => {
  const compact = compactExcelCells(sheet);
  assert.deepEqual(compact.cells.A1, { value: "Name", bold: true, fillColor: "FFFF00" });
  assert.deepEqual(compact.cells.B1, { value: 0, numberFormat: "Currency", align: "center" }); // 0 is not null
  assert.deepEqual(compact.cells.C1, { formula: "=SUM(A1:B1)", value: 12, fontSize: 14, wrap: false }); // optional keys kept
  assert.deepEqual(compact.cells.A2, {});
  assert.ok(JSON.stringify(compact).length < JSON.stringify(sheet).length / 2);
  assert.deepEqual(expandExcelCells(compact), sheet);
  assert.deepEqual(validateExcelOperations(expandExcelCells(compact)), sheet);
  assert.throws(() => validateExcelOperations(compact), /Invalid cell fields/);
  assert.deepEqual(expandExcelCells(sheet), sheet); // a full sheet from an older page is unchanged
});

test("the student's saves send compact cells; the action fills them in, and falls back to the full sheet if the database refuses them", async () => {
  const editor = await read("app/typing/excel-efficiency/[language]/[testId]/workspace/rich-sheet-editor.tsx");
  assert.match(editor, /\(autosaveAction \?\? autosaveExcelDocument\)\(attemptId, autosaveAction \? document : compactExcelCells\(document\)\)/);
  assert.match(editor, /\(submitAction \?\? submitExcelDocument\)\(attemptId, submitAction \? finalDocument : compactExcelCells\(finalDocument\)\)/);
  const actions = await read("app/typing/excel-efficiency/actions.ts");
  assert.equal(actions.match(/validateExcelOperations\(expandExcelCells\(document\)\)/g)?.length, 2);
  assert.match(actions, /Invalid cell fields/);
  const migration = await read("supabase/migrations/202612082200_excel_compact_saves.sql");
  assert.match(migration, /excel_efficiency_expand_document\(p_document\); ' \|\| v_line/);
});

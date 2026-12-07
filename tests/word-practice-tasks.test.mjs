import test from "node:test";
import assert from "node:assert/strict";
import { WORD_PRACTICE_TASKS, checkWordPracticeTask, taskStartDocument, inches } from "../lib/word-practice-tasks.ts";

test("there are 50 tasks W01-W50", () => {
  assert.equal(WORD_PRACTICE_TASKS.length, 50);
  assert.deepEqual(WORD_PRACTICE_TASKS.map((t) => t.id), Array.from({ length: 50 }, (_, i) => `W${String(i + 1).padStart(2, "0")}`));
});

test("lengths in inches", () => {
  assert.equal(inches("12.7mm"), 0.5);
  assert.equal(inches("1.27cm"), 0.5);
  assert.equal(inches("36pt"), 0.5);
});

test("an untouched document fails every task", () => {
  const blank = { blocks: [], pageLayout: {} };
  for (const task of WORD_PRACTICE_TASKS) {
    taskStartDocument(task);
    assert.equal(checkWordPracticeTask(task, blank).ok, false, task.id);
  }
});

test("page layout formats the editor saves", () => {
  const doc = (pageLayout) => ({ blocks: [], pageLayout });
  const task = (n) => WORD_PRACTICE_TASKS[n - 1];
  assert.ok(checkWordPracticeTask(task(28), doc({ padding: "12.7mm 12.7mm 12.7mm 12.7mm" })).ok);
  assert.ok(checkWordPracticeTask(task(30), doc({ aspectRatio: "1.414 / 1" })).ok);
  assert.ok(checkWordPracticeTask(task(31), doc({ aspectRatio: "21 / 29.7" })).ok);
  assert.ok(checkWordPracticeTask(task(31), doc({ aspectRatio: "29.7 / 21" })).ok);
  assert.ok(!checkWordPracticeTask(task(31), doc({ aspectRatio: "21.59 / 27.94" })).ok);
  assert.ok(checkWordPracticeTask(task(32), doc({ columnCount: "2" })).ok);
  assert.ok(checkWordPracticeTask(task(27), doc({ border: "4px double rgb(0, 0, 0)" })).ok);
  assert.ok(checkWordPracticeTask(task(24), doc({ watermark: "CONFIDENTIAL", watermarkLayout: "horizontal" })).ok);
  assert.ok(checkWordPracticeTask(task(26), doc({ backgroundColor: "92D050" })).ok);
});

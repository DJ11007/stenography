import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

// Live Exam 26 (12 Dec 2026): "paragraph N" was found only by counting, so a student who split paragraph 1 into
// four lines had every later paragraph checked against the wrong instruction. The lined-up copy must put each of the
// student's paragraphs where the model answer has it, keep reading order, and do nothing when nothing is out of line.

const migration = new URL("../supabase/migrations/202612121900_word_paragraph_alignment.sql", import.meta.url);

const run = (text, extra = {}) => ({ text, ...extra });
const para = (id, text, extra = {}, type = "paragraph") => ({ id, type, alignment: "left", attrs: {}, runs: [run(text, extra)] });
const doc = (blocks) => ({ schemaVersion: "2", blocks, pageLayout: {}, operations: [] });

const P1 = "On the Insert tab, the galleries include items that are designed to coordinate";
const P2 = "Both the Themes gallery and the Quick Styles gallery provide reset commands";
const P3 = "To change the looks available in the Quick Style gallery use the command";
const P4 = "Most controls offer a choice of using the look from the current theme";
const model = doc([para("m1", P1), para("m2", P2.toUpperCase()), para("m3", P3), para("m4", P4, {}, "list-item"), para("m5", P1), para("m6", "You can also format text directly")]);

async function db() {
  const pg = new PGlite();
  const sql = await readFile(migration, "utf8");
  const functions = sql.slice(sql.indexOf("-- Words of a block"), sql.indexOf("-- The old scorer"));
  await pg.exec(`
    create function public.word_efficiency_block_has_content(block_value jsonb) returns boolean language sql immutable as $$
      select block_value is not null and jsonb_typeof(block_value)='object' and (
        coalesce(block_value->>'type','paragraph') not in('paragraph','list-item')
        or exists(select 1 from jsonb_array_elements(case when jsonb_typeof(block_value->'runs')='array' then block_value->'runs' else '[]'::jsonb end) as run_item where btrim(coalesce(run_item->>'text',''))<>''))
    $$;
    ${functions}`);
  return pg;
}

async function align(pg, studentDoc) {
  const { rows } = await pg.query("select public.word_efficiency_align_to_model($1::jsonb, $2::jsonb) as d", [JSON.stringify(studentDoc), JSON.stringify(model)]);
  return rows[0].d;
}
const texts = (d) => d.blocks.map((b) => b.runs?.map((r) => r.text).join("") ?? b.type);

test("nothing is done when the paragraphs already line up (blank lines do not matter)", async () => {
  const pg = await db();
  const student = doc([para("a", P1, { bold: true }), para("blank", ""), para("b", P2.toLowerCase()), para("c", P3), para("d", P4, {}, "list-item"), para("e", P1), para("f", "You can also format text directly")]);
  assert.equal(await align(pg, student), null);
});

test("a paragraph broken into pieces: the other paragraphs go back to their own places", async () => {
  const pg = await db();
  // Sudhanshu's case: paragraph 1 became four "document" lines; paragraphs 2–6 are still there, in order.
  const student = doc([para("x", ""), para("d1", "document"), para("d2", "document"), para("d3", "document"), para("d4", "document"),
    para("b", P2, { fontSize: 16 }), para("c", P3), para("d", P4, {}, "list-item"), para("e", P1, { fontFamily: "Arial Black" }), para("f", "You can also format text directly")]);
  const lined = await align(pg, student);
  assert.deepEqual(texts(lined).slice(0, 6), ["x", P2, P3, P4, P1, "You can also format text directly"]);
  assert.equal(lined.blocks[1].runs[0].fontSize, 16, "paragraph 2 keeps the student's own formatting");
  assert.equal(lined.blocks[4].runs[0].fontFamily, "Arial Black", "the pasted copy is model paragraph 5");
  // The leftover pieces are kept at the end, so a check over the whole document still sees them.
  assert.deepEqual(texts(lined).slice(6), ["document", "document", "document", "document"]);
});

test("a copy pasted in the wrong place is not moved into the right place", async () => {
  const pg = await db();
  // Lokendra's case: paragraph 1 pasted BEFORE paragraph 5 (the list) instead of after it.
  const student = doc([para("a", P1), para("b", P2), para("c", P3), para("e", P1), para("d", P4, {}, "list-item"), para("f", "You can also format text directly")]);
  const lined = await align(pg, student);
  // The list is model paragraph 4 (a unique paragraph wins over the copied one) and model paragraph 5 is missing.
  assert.equal(texts(lined)[3], P4);
  assert.equal(texts(lined)[4], "x");
  assert.equal(texts(lined)[5], "You can also format text directly");
});

test("headers and footers stay outside the paragraph count", async () => {
  const pg = await db();
  const student = doc([{ id: "h", type: "header", alignment: "center", attrs: {}, runs: [run("SAMRADHI CLASSES")] },
    para("extra", "My own extra line here"), para("a", P1), para("b", P2), para("c", P3), para("d", P4, {}, "list-item"), para("e", P1), para("f", "You can also format text directly")]);
  const lined = await align(pg, student);
  assert.equal(lined.blocks[0].type, "header");
  assert.deepEqual(texts(lined).slice(1, 7), [P1, P2, P3, P4, P1, "You can also format text directly"]);
  assert.equal(texts(lined)[7], "My own extra line here");
});

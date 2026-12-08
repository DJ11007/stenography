// Writes guide.json for build.py: the formula guide (lib/formula-guide.ts) and every Formula Practice booklet question
// with its set, its number in the set (Q1, Q2 … as the student sees it) and the card that teaches it.
// Run from the repo root: node docs/excel-booklet/export-guide.mjs
import { writeFileSync } from "node:fs";
import { FORMULA_GUIDE } from "../../lib/formula-guide.ts";
import { PRACTICE_QUESTIONS } from "../../lib/formula-practice.ts";

const position = {};
const questions = PRACTICE_QUESTIONS.map((q) => {
  position[q.section] = (position[q.section] ?? 0) + 1;
  return { id: q.id, set: q.section, n: position[q.section], answer: q.answer, card: q.card ?? null };
});
writeFileSync(new URL("./guide.json", import.meta.url), JSON.stringify({ guide: FORMULA_GUIDE, questions }, null, 1));
console.log(`guide.json: ${FORMULA_GUIDE.length} cards, ${questions.length} questions, ${questions.filter((q) => !q.card && !"JM".includes(q.set)).length} A-I questions without a card`);

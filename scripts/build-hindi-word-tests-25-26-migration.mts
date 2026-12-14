// Writes the migration that creates Hindi Word EFFICIENCY TESTS 25 and 26 (owner, 14 Dec 2026): two NEW papers of 15
// questions, only the Word 2013 options added on 13 Dec 2026 from the owner's screenshots (Format Text Effects, Tabs,
// Horizontal Line, Borders > Options From text, Page Border Options / Apply to, Shading patterns), colours from Theme
// Colors (docs/word-tests/hindi-word-test-25.md, -26.md). Papers and checks: tests/fixtures/hindi-word-tests-exam-style.json
// (build-hindi-word-tests-exam-style.mts); Model Answers solved in the real editor:
// tests/fixtures/hindi-word-test-25-exam-model.json, -26-exam-model.json. Settings copied from Hindi Test 24.
// Self-check per paper: published only when the starting document is valid, the Model Answer earns 25 and the untouched
// paper 0; otherwise the whole migration stops and nothing is added.
//   node scripts/build-hindi-word-tests-25-26-migration.mts
import { readFileSync, writeFileSync } from "node:fs";

type Paper = { title: string; topic: string; matter: { startDocument?: unknown }; questions: { instruction: string; criteria: unknown[]; solution: string }[] };
const spec = JSON.parse(readFileSync("tests/fixtures/hindi-word-tests-exam-style.json", "utf8")) as { tests: Paper[] };
const dollar = (text: string) => { let tag = "$q$"; for (let i = 0; text.includes(tag); i++) tag = `$q${i}$`; return `${tag}${text}${tag}`; };

const papers = [
  { n: 25, about: "Text Effects (gradient fill, outline, shadow, reflection, glow, 3-D bevel), Right/Decimal tab stops, default tab stops, Horizontal Line, border From text, page border Options + First page only, shading patterns" },
  { n: 26, about: "Text Effects (solid fill transparency, gradient line, shadow distance, reflection, glow, 3-D material/depth), Center/Right leader/Bar tab stops, Clear All, Horizontal Line, border From text, page border Options + All except first page, shading pattern" },
];

const blocks = papers.map(({ n, about }) => {
  const paper = spec.tests.find((test) => test.title === `EFFICIENCY TEST ${n}`);
  if (!paper || paper.questions.length !== 15 || paper.questions.some((question) => !question.criteria.length)) throw new Error(`Test ${n}: paper missing or a question without checks`);
  const model = JSON.parse(readFileSync(`tests/fixtures/hindi-word-test-${n}-exam-model.json`, "utf8"));
  // 15 questions for 25 marks: 1.66 each, the last 1.76.
  const each = Math.floor((25 / paper.questions.length) * 100) / 100;
  const marks = paper.questions.map((_, index, all) => (index === all.length - 1 ? Math.round((25 - each * (all.length - 1)) * 100) / 100 : each));
  if (Math.abs(marks.reduce((a, b) => a + b, 0) - 25) > 0.001) throw new Error("marks do not add up to 25");
  const questions = paper.questions.map((question, i) => ({ number: i + 1, instruction: question.instruction, marks: marks[i], criteria: question.criteria, solution: question.solution }));
  return `
-- ---------------------------------------------------------------- EFFICIENCY TEST ${n} (topic: ${paper.topic})
do $$
declare base record; test_id uuid; new_id uuid; q jsonb; question_id uuid; model_gets numeric; untouched_gets numeric;
  matter jsonb := ${dollar(JSON.stringify(paper.matter))}::jsonb;
  model jsonb := ${dollar(JSON.stringify(model))}::jsonb;
  qs jsonb := ${dollar(JSON.stringify(questions))}::jsonb;
begin
  if exists (select 1 from public.word_efficiency_tests where language = 'Hindi' and title = 'EFFICIENCY TEST ${n}') then return; end if;
  select t.created_by as test_created_by, v.* into base from public.word_efficiency_tests t join public.word_efficiency_versions v on v.id = t.current_version_id
   where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 24';
  if base.id is null then raise exception 'Hindi Word EFFICIENCY TEST 24 not found (its settings are copied)'; end if;
  perform public.assert_word_efficiency_working_matter(matter);
  perform public.assert_word_efficiency_document_schema(public.word_efficiency_initial_editor_document(matter), base.editor_capabilities);
  perform public.assert_word_efficiency_document_schema(model, base.editor_capabilities);

  insert into public.word_efficiency_tests (slug, title, status, is_live, language, sequence, created_by, auto_publish_results, question_paper_ready, results_delay_minutes, current_version_number)
  values ('hindi-efficiency-test-${n}', 'EFFICIENCY TEST ${n}', 'draft', false, 'Hindi', ${n}, base.test_created_by, true, true, 15, 1)
  returning id into test_id;
  insert into public.word_efficiency_versions (test_id, version_number, title, language, description, instructions_markdown, delivery_onscreen, delivery_pdf, delivery_realfile,
      student_question_toggle, question_count, maximum_marks, duration_options, passing_marks, created_by, working_matter_snapshot, editor_capabilities, model_answer_snapshot)
  values (test_id, 1, 'EFFICIENCY TEST ${n}', 'Hindi', ${dollar(`New paper: ${about}: ${paper.topic}`)},
      base.instructions_markdown, true, false, false, base.student_question_toggle, jsonb_array_length(qs), 25, base.duration_options, base.passing_marks, base.created_by,
      matter, base.editor_capabilities, model)
  returning id into new_id;

  for q in select value from jsonb_array_elements(qs) loop
    insert into public.word_efficiency_questions (version_id, question_number, instruction, marks, section, display_order, is_visible, solution)
    values (new_id, (q->>'number')::integer, q->>'instruction', (q->>'marks')::numeric, null, (q->>'number')::integer, true, q->>'solution')
    returning id into question_id;
    insert into public.word_efficiency_grading_rules (version_id, question_id, exact_target, expected_operation, expected_value, allocated_marks, partial_marks, additional_criteria, part_label)
    values (new_id, question_id, 'rule', 'model-answer-match-v2', 'null'::jsonb, (q->>'marks')::numeric, null, q->'criteria', null);
  end loop;
  update public.word_efficiency_tests set current_version_id = new_id where id = test_id;

  select sum((public.word_efficiency_score_question(model, new_id, wq.id, wq.marks, model)).awarded),
         sum((public.word_efficiency_score_question(public.word_efficiency_initial_editor_document(matter), new_id, wq.id, wq.marks, model)).awarded)
    into model_gets, untouched_gets
    from public.word_efficiency_questions wq where wq.version_id = new_id;
  if model_gets <> 25 or untouched_gets <> 0 then
    raise exception 'Hindi Word Test ${n} check failed: Model Answer gets %, untouched paper gets % (want 25 and 0)', model_gets, untouched_gets;
  end if;
  update public.word_efficiency_tests set status = 'published', published_at = now(), updated_at = now() where id = test_id;
end $$;
`;
});

const sql = `-- Hindi Word EFFICIENCY TESTS 25 and 26 (14 Dec 2026): two NEW papers, 15 questions each, 1.66 marks each and the last
-- 1.76. Only the Word 2013 options added on 13 Dec 2026 from the owner's screenshots: Format Text Effects, Tabs (Right,
-- Decimal, Center, Bar, leaders, default tab stops, Clear All), Horizontal Line + Format Horizontal Line, Borders >
-- Options (From text), Page Border Options (Measure from) and Apply to (First page only / All except first page), and
-- Shading patterns. Colours from Theme Colors. Settings copied from Hindi Test 24. Self-check: each paper is published
-- only when its Model Answer earns 25 and the untouched paper 0; otherwise nothing is added. Needs the editor deploy
-- with Text Effects, Tabs and Horizontal Line (commits 5fa1688, a257656, 812ef15, 8296004) and migrations
-- 202612132000, 202612132100, 202612132200. Safe to run again (a test that exists is skipped).
-- Generated by scripts/build-hindi-word-tests-25-26-migration.mts.
${blocks.join("")}
select t.title, t.status, t.sequence, t.current_version_number, (select count(*) from public.word_efficiency_questions q where q.version_id = t.current_version_id) as questions
  from public.word_efficiency_tests t where t.language = 'Hindi' and t.title in ('EFFICIENCY TEST 25', 'EFFICIENCY TEST 26') order by t.sequence;
`;
const file = "supabase/migrations/202612141000_hindi_word_tests_25_26_new_papers.sql";
writeFileSync(file, sql);
console.log(file, sql.length);

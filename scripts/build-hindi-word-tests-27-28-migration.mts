// Writes the migration that creates Hindi Word EFFICIENCY TESTS 27 and 28 (owner, 15 Dec 2026): two NEW exam-style
// papers of 15 questions on Word 2013 options no earlier paper asked (Change Case, character Scale / Expanded spacing,
// Format Painter, Sort, Hanging indent, Hidden, Wave underline colour, Multilevel List, Spacing Before/After, Multiple
// line spacing, symbols, Date & Time, e-mail hyperlink, page-number formats, custom watermark colour/layout, Shadow page
// border, Line Numbers, Section Break, Three columns, Hyphenation, table Merge / Delete Column / Insert Below / Sort
// Descending, Draft view, Gridlines and Ruler) -- docs/word-tests/hindi-word-test-27.md, -28.md. Papers and checks:
// tests/fixtures/hindi-word-tests-exam-style.json (build-hindi-word-tests-exam-style.mts); Model Answers solved in the
// real editor: tests/fixtures/hindi-word-test-27-exam-model.json, -28-exam-model.json. Settings copied from Hindi Test 24.
// Self-check per paper: published only when the starting document is valid, the Model Answer earns 25 and the untouched
// paper 0; otherwise the whole migration stops and nothing is added.
//   node scripts/build-hindi-word-tests-27-28-migration.mts
import { readFileSync, writeFileSync } from "node:fs";

type Paper = { title: string; topic: string; matter: { startDocument?: unknown }; questions: { instruction: string; criteria: unknown[]; solution: string }[] };
const spec = JSON.parse(readFileSync("tests/fixtures/hindi-word-tests-exam-style.json", "utf8")) as { tests: Paper[] };
const dollar = (text: string) => { let tag = "$q$"; for (let i = 0; text.includes(tag); i++) tag = `$q${i}$`; return `${tag}${text}${tag}`; };

const papers = [
  { n: 27, about: "Change Case (Capitalize Each Word), character Scale and Expanded spacing, Format Painter, Sort Descending, Hanging indent, degree symbol, Date & Time, page number i, ii, iii, custom watermark colour + Horizontal, Line Numbers, Section Break (Next Page), table Merge Cells + Delete Columns, Draft view" },
  { n: 28, about: "Change Case (Sentence case), Hidden text, Wave underline colour, Multilevel List, Spacing Before/After, Multiple line spacing, rupee symbol, e-mail hyperlink, page number I, II, III, Shadow page border, Three columns, Automatic hyphenation, table Insert Below + Sort Descending, Gridlines and Ruler" },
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

const sql = `-- Hindi Word EFFICIENCY TESTS 27 and 28 (15 Dec 2026): two NEW exam-style papers, 15 questions each, 1.66 marks
-- each and the last 1.76, on Word 2013 options no earlier paper asked (HOME, INSERT, DESIGN, PAGE LAYOUT, TABLE TOOLS,
-- VIEW). Colours from Theme Colors. Settings copied from Hindi Test 24. Self-check: each paper is published only when its
-- Model Answer earns 25 and the untouched paper 0; otherwise nothing is added. Uses only editor options already live.
-- Safe to run again (a test that exists is skipped).
-- Generated by scripts/build-hindi-word-tests-27-28-migration.mts.
${blocks.join("")}
select t.title, t.status, t.sequence, t.current_version_number, (select count(*) from public.word_efficiency_questions q where q.version_id = t.current_version_id) as questions
  from public.word_efficiency_tests t where t.language = 'Hindi' and t.title in ('EFFICIENCY TEST 27', 'EFFICIENCY TEST 28') order by t.sequence;
`;
const file = "supabase/migrations/202612151100_hindi_word_tests_27_28_new_papers.sql";
writeFileSync(file, sql);
console.log(file, sql.length);

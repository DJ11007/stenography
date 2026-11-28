-- Hindi Word EFFICIENCY TEST 21, Q6 ("put the page number in the header and start it at 3") did not say where in the
-- header the number goes, and its solution said "Plain Number 1 (any)" while the Model Answer has it in the centre
-- (owner's report, 28 Nov 2026). The question now says Centre (बीच में), the solution says Plain Number 2, and the
-- check wants the centre. No student has attempted Test 21 yet, so no marks change. Before saving, the Model Answer
-- must still earn Q6 and the untouched paper must not. Safe to run again.
do $$
declare
  v_question uuid;
  v_version uuid;
  v_marks numeric;
begin
  select q.id, q.version_id, q.marks into v_question, v_version, v_marks
    from public.word_efficiency_tests t join public.word_efficiency_questions q on q.version_id = t.current_version_id and q.question_number = 6
   where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 21';
  if v_question is null then raise exception 'Hindi Word Test 21 Q6 not found'; end if;

  update public.word_efficiency_questions
     set instruction = 'पृष्ठ (Page) के हेडर (Header) में बीच में (Center) पेज नम्बर डालें एवं पेज नम्बर 3 से स्टार्ट करें।',
         solution = E'1. INSERT → **Page Number ▾** → **Top of Page** → **Plain Number 2** (बीच में / Center)।\n2. INSERT → **Page Number ▾** → **Format Page Numbers…** → **Start at: 3** → **OK**।\n3. **Close Header and Footer**।\n\nजाँच: हेडर के बीच में पेज नंबर 3।'
   where id = v_question;
  update public.word_efficiency_grading_rules
     set additional_criteria = '[{"rule":"run","kind":"header","props":{"field":{"regex":"^page-number\\|top\\|center$"},"text":{"regex":"^\\s*3\\s*$"}}}]'::jsonb
   where question_id = v_question;

  if (select (public.word_efficiency_score_question(v.model_answer_snapshot, v.id, v_question, v_marks, v.model_answer_snapshot)).awarded from public.word_efficiency_versions v where v.id = v_version) <> v_marks
     or (select (public.word_efficiency_score_question(public.word_efficiency_initial_editor_document(v.working_matter_snapshot), v.id, v_question, v_marks, v.model_answer_snapshot)).awarded from public.word_efficiency_versions v where v.id = v_version) <> 0 then
    raise exception 'Hindi Word Test 21 Q6 check failed';
  end if;
end $$;

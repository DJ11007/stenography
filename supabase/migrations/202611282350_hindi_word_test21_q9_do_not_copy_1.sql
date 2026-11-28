-- Hindi Word EFFICIENCY TEST 21, Q9 ("put the DO NOT COPY watermark on the page"): the Watermark gallery has two,
-- "DO NOT COPY 1" (diagonal) and "DO NOT COPY 2" (horizontal), as in Word, and the question did not say which
-- (owner's report, 28 Nov 2026). The question and solution now say DO NOT COPY 1 (Diagonal), as the Model Answer
-- has it, and the check wants the diagonal one. No student has attempted Test 21 yet, so no marks change.
-- Before saving: the Model Answer must earn Q9, and the untouched paper and DO NOT COPY 2 must not. Safe to run again.
do $$
declare
  v_question uuid; v_version uuid; v_marks numeric; v_model jsonb; v_matter jsonb;
begin
  select q.id, q.version_id, q.marks, v.model_answer_snapshot, v.working_matter_snapshot into v_question, v_version, v_marks, v_model, v_matter
    from public.word_efficiency_tests t
    join public.word_efficiency_versions v on v.id = t.current_version_id
    join public.word_efficiency_questions q on q.version_id = v.id and q.question_number = 9
   where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 21';
  if v_question is null then raise exception 'Hindi Word Test 21 Q9 not found'; end if;

  update public.word_efficiency_questions
     set instruction = 'पृष्ठ में "DO NOT COPY 1" (तिरछा / Diagonal) वॉटर मार्क अंकित करें।',
         solution = E'1. DESIGN → **Watermark ▾** → **DO NOT COPY 1** (Disclaimers में; तिरछा / Diagonal)।\n\nजाँच: पेज पर तिरछा "DO NOT COPY"।'
   where id = v_question;
  update public.word_efficiency_grading_rules
     set additional_criteria = '[{"rule":"value","target":"pageLayout.watermark","spec":{"regex":"^\\s*do not copy\\s*$"}},{"rule":"value","target":"pageLayout.watermarkLayout","spec":["diagonal",null]}]'::jsonb
   where question_id = v_question;

  if (public.word_efficiency_score_question(v_model, v_version, v_question, v_marks, v_model)).awarded <> v_marks
     or (public.word_efficiency_score_question(public.word_efficiency_initial_editor_document(v_matter), v_version, v_question, v_marks, v_model)).awarded <> 0
     or (public.word_efficiency_score_question(jsonb_set(v_model, '{pageLayout,watermarkLayout}', '"horizontal"'), v_version, v_question, v_marks, v_model)).awarded <> 0 then
    raise exception 'Hindi Word Test 21 Q9 check failed';
  end if;
end $$;

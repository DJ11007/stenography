-- English Excel EFFICIENCY TEST 31: the marking rule of Q11, made from the owner's Model Answer (28 Nov 2026,
-- 21:28 IST), adjusted to the question's wording:
--   Q11 asks only for Top Margin 2.2 and Header Margin 3, so only those two are checked (the rule from the Model
--       Answer also required Bottom 1.9, Left 1.8 ... unchanged).
--   (Q14 / Q15 are judged by the values, as every Excel test is: the marking does not look at how a value was made.)
-- Before saving: the Model Answer must earn all 25 marks, and the untouched sheet 0. Safe to run again.
do $$
declare
  v_version constant uuid := '75db7ec6-c850-4060-9665-f87315e363dd'; -- English Excel Test 31 (current version)
  untouched jsonb; model_gets numeric; untouched_gets numeric;
begin
  update public.excel_efficiency_grading_rules r
     set additional_criteria = '[{"rule":"sheet","path":"marginValues.top","equals":2.2},{"rule":"sheet","path":"marginValues.header","equals":3}]'::jsonb
    from public.excel_efficiency_questions q
   where q.id = r.question_id and q.version_id = v_version and q.question_number = 11;

  select jsonb_build_object('schemaVersion','3','rows',(v.working_matter_snapshot->>'rows')::int,'cols',(v.working_matter_snapshot->>'cols')::int,'cells',v.working_matter_snapshot->'cells','merges','[]'::jsonb,'sheet','{}'::jsonb,'operations','[]'::jsonb,'savedAt','2026-11-29T00:00:00Z')
    into untouched from public.excel_efficiency_versions v where v.id = v_version;
  select sum(public.excel_efficiency_score_question(v.model_answer_snapshot, v.id, q.id, q.marks)),
         sum(public.excel_efficiency_score_question(untouched, v.id, q.id, q.marks))
    into model_gets, untouched_gets
    from public.excel_efficiency_versions v join public.excel_efficiency_questions q on q.version_id = v.id where v.id = v_version;
  if model_gets <> 25 or untouched_gets <> 0 then
    raise exception 'Excel Test 31 check failed: Model Answer gets %, untouched sheet gets % (want 25 and 0)', model_gets, untouched_gets;
  end if;
end $$;

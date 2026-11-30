-- RSMSSB LDC Live Exam 15 (30 Nov 2026), Excel (English Test 27), Q11: "In cell J4 (RSMSSB Website) INSERT a Hyperlink
-- to rsmssb.rajasthan.gov.in." -- the question ends with a full stop, and 3 of the 4 students who had submitted typed
-- the address with it ("rsmssb.rajasthan.gov.in."), so the check gave 0 (2 marks each). Same mistake as Test 25's Q11
-- (fixed 28 Nov, migration 202611282300).
--
-- 1. Excel Tests 22, 27 and 29 (the other hyperlink questions written "...to <address>."): the address with a final
--    full stop is accepted too, and the question now reads "...to the address <address>" (no full stop right after
--    it). Before anything is saved, each Model Answer must still earn the question's full marks.
-- 2. Live Exam 15's Excel section: Q11 is marked again for students who have submitted (never lowered; a teacher's
--    own mark is left alone). The attempt total and the live exam section marks follow.
-- Owner's request, 30 Nov 2026 ("check live test 15 marks ... for now attempted students").
-- Safe to run again: run it once more when Live Exam 15 closes (2 Dec 2026, 13:28 IST) for the students who submit later
-- (they get the new check anyway once this has run; running again changes nothing for them).
begin;

do $$
declare
  q record; links jsonb; address text; earned numeric;
begin
  for q in select g.id rule_id, g.question_id, g.version_id, g.additional_criteria c, qq.instruction, qq.marks, t.slug
           from public.excel_efficiency_grading_rules g
           join public.excel_efficiency_questions qq on qq.id = g.question_id
           join public.excel_efficiency_tests t on t.current_version_id = g.version_id
           where g.id in ('439e5d3b-93a1-4327-9ac5-59c990e495a5',   -- Test 22 Q10 www.sctyping.com
                          '6f5d9174-9019-439c-808e-73676cad78e2',   -- Test 27 Q11 rsmssb.rajasthan.gov.in
                          '5f9168c9-ab59-4fe8-8e64-81b2bdc81bf5')   -- Test 29 Q11 www.sctyping.com
  loop
    -- every accepted address, plus the same with a final full stop (not after a "/")
    select jsonb_agg(distinct v) into links from (
      select value#>>'{}' v from jsonb_array_elements(q.c->0->'props'->'link')
      union select (value#>>'{}') || '.' from jsonb_array_elements(q.c->0->'props'->'link') where value#>>'{}' !~ '[/.]$') s;
    update public.excel_efficiency_grading_rules
       set additional_criteria = jsonb_set(q.c, '{0,props,link}', links)
     where id = q.rule_id;
    address := substring(q.instruction from 'INSERT a Hyperlink to ([^ ]+)\.$');
    if address is not null then
      update public.excel_efficiency_questions
         set instruction = regexp_replace(instruction, 'INSERT a Hyperlink to ([^ ]+)\.$', 'INSERT a Hyperlink to the address \1')
       where id = q.question_id;
    end if;
    select public.excel_efficiency_score_question(v.model_answer_snapshot, v.id, q.question_id, q.marks) into earned
      from public.excel_efficiency_versions v where v.id = q.version_id;
    if earned is distinct from q.marks then
      raise exception 'Excel % hyperlink check failed: the Model Answer earns % of %', q.slug, earned, q.marks;
    end if;
  end loop;
end $$;

create temporary table remarked (student text, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare
  v_section constant uuid := 'ab815009-c649-4d77-8ed1-9ee69256399a'; -- RSMSSB LDC Live Exam 15, Excel (English Test 27)
  v_q11 constant uuid := '7dd2c063-bed8-43de-aba6-bff52fe1f818';
  a record; s record; awarded numeric; total numeric; maximum numeric; passing numeric; changed boolean;
begin
  for a in select x.id, x.version_id, x.final_document_snapshot doc, x.result, coalesce(p.full_name, x.student_id::text) name, sa.id section_attempt
           from public.live_exam_section_attempts sa
           join public.excel_efficiency_attempts x on x.id = sa.attempt_id
           left join public.profiles p on p.id = x.student_id
           where sa.section_id = v_section and x.status = 'completed' loop
    changed := false;
    for s in select id, question_id, awarded_marks, maximum_marks from public.excel_efficiency_question_scores
             where attempt_id = a.id and question_id = v_q11 and graded_by is null loop
      awarded := greatest(s.awarded_marks, coalesce(public.excel_efficiency_score_question(a.doc, a.version_id, s.question_id, s.maximum_marks), 0));
      continue when awarded <= s.awarded_marks;
      update public.excel_efficiency_question_scores set awarded_marks = awarded, grading_status = 'graded', updated_at = now() where id = s.id;
      changed := true;
    end loop;
    continue when not changed;
    select coalesce(sum(awarded_marks), 0) into total from public.excel_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = total where id = a.section_attempt;
    insert into remarked values (a.name, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

select student, old_marks, new_marks from remarked order by student;

commit;

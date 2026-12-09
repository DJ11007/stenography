-- Excel follow-through for EVERY past attempt (owner, 9 Dec 2026: "check for other students if this formula type mistake
-- happen with them also then correct for them also and also in our excel section").
-- Migration 202612091200 made the rule (the model answer's formula in a cell earns that check even when earlier values
-- are wrong) and re-marked Live Exam 24 only. This re-marks every other submitted Excel attempt the same way: live exams
-- and the practice Excel section.
-- Dry run (9 Dec, read-only): 166 questions in 100 attempts go up (9 of them live-exam attempts), 21 tests, +243.84
-- marks in all.
-- Marks only go up; a teacher's own mark is left alone; a "No marks" note is replaced; the attempt total, percentage,
-- pass/fail and the live exam section marks follow. Old marks are kept in zz_excel_follow_through_backup.
-- Only questions where the student's formula equals the model formula in one of the question's first three checked
-- cells are re-marked (the rest cannot gain from the rule), which keeps this quick. Safe to run again.
begin;

set local statement_timeout = '15min';

create temporary table remarked (attempt_id uuid, student text, test text, question integer, old_marks numeric, new_marks numeric, total numeric, live boolean) on commit drop;

do $$
declare
  a record; s record; got numeric; v_total numeric; maximum numeric; passing numeric;
begin
  for a in
    select distinct x.id, x.version_id, x.final_document_snapshot doc, x.result, coalesce(p.full_name, x.student_id::text) name, ev.title test,
           exists (select 1 from public.live_exam_section_attempts sa where sa.attempt_id = x.id) live
      from public.excel_efficiency_question_scores q
      join public.excel_efficiency_attempts x on x.id = q.attempt_id
      join public.excel_efficiency_versions ev on ev.id = x.version_id
      join public.excel_efficiency_grading_rules g on g.version_id = x.version_id and g.question_id = q.question_id and g.expected_operation = 'rule-criteria'
      cross join lateral (select c from jsonb_array_elements(g.additional_criteria) with ordinality t(c, o) where o <= 3) cc
      left join public.profiles p on p.id = x.student_id
     where x.status in ('submitted', 'completed') and x.final_document_snapshot is not null
       and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005
       and cc.c->>'rule' = 'value' and cc.c ? 'cell'
       and public.excel_efficiency_formula_key(ev.model_answer_snapshot #>> array['cells', upper(cc.c->>'cell'), 'formula']) like '=%'
       and public.excel_efficiency_formula_key(x.final_document_snapshot #>> array['cells', upper(cc.c->>'cell'), 'formula'])
         = public.excel_efficiency_formula_key(ev.model_answer_snapshot #>> array['cells', upper(cc.c->>'cell'), 'formula'])
  loop
    for s in select q.id, q.question_id, q.question_number, q.awarded_marks, q.maximum_marks, q.teacher_comment
               from public.excel_efficiency_question_scores q
              where q.attempt_id = a.id and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005 loop
      got := public.excel_efficiency_score_question(a.doc, a.version_id, s.question_id, s.maximum_marks);
      continue when got is null or got <= s.awarded_marks + 0.005;
      insert into public.zz_excel_follow_through_backup (question_score_id, attempt_id, question_number, old_awarded, old_comment)
        values (s.id, a.id, s.question_number, s.awarded_marks, s.teacher_comment) on conflict (question_score_id) do nothing;
      update public.excel_efficiency_question_scores
         set awarded_marks = got, grading_status = 'graded', updated_at = now(),
             teacher_comment = case
               when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
               when got >= maximum_marks - 0.005 then 'Full marks: the right formula was found in your sheet. (Re-marked)'
               else 'Part marks: some of the required changes were found in your sheet. (Re-marked)' end
       where id = s.id;
      insert into remarked values (a.id, a.name, a.test, s.question_number, s.awarded_marks, got, null, a.live);
    end loop;
    continue when not exists (select 1 from remarked r where r.attempt_id = a.id and r.total is null);
    select coalesce(sum(awarded_marks), 0) into v_total from public.excel_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.id;
    update remarked r set total = v_total where r.attempt_id = a.id and r.total is null;
  end loop;
end $$;

select count(*) questions_raised, count(distinct attempt_id) attempts, count(distinct attempt_id) filter (where live) live_attempts,
       sum(new_marks - old_marks) marks_added
  from remarked;

commit;

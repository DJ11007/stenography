-- RSMSSB LDC Live Exam 20 (5 Dec 2026): marks wrongly cut, found when every lost mark of the Word and Excel parts was
-- checked (owner: "fix that error and give them marks"). All other lost marks were real mistakes (blank cells, wrong
-- formulas / ranges, "Replace" typed as the new word, ...).
--
-- 1) English Excel paper 56065c81… Q8 "count the items to Reorder using COUNTIF" (N3). Lalit wrote the right formula
--    =COUNTIF(H2:H151,"Reorder"), but his own Q3 mistake made column H wrong, so N3 showed 1 instead of 46 and gave 0.
--    As decided for Live Exam 19 (migration 202612050100): the right formula earns the marks even when an earlier
--    column it uses is wrong. The Q8 check gets a formulaRegex (also for future attempts), then this paper's live-exam
--    attempts are re-marked for Q8: marks only go up, a teacher's own mark is left alone, the "No marks" note is
--    replaced, the attempt total and the live exam section marks follow.
-- 2) Hindi Word Test 16 Q14 "Box page border, Double, Red": Monika chose Single line. The Double sample in the border
--    style list looked like one thick line on lab screens (fixed in the editor 5 Dec, commit cbea5fa), so the owner
--    gives the mark as a teacher's mark (graded_by = the admin), with a note saying why. Her total and section marks follow.
-- Safe to run again.
begin;

-- 1) Q8 check: the cell passes with =COUNTIF(H2:H151,"Reorder") (H1:H151 too; spaces / $ / letter case ignored).
update public.excel_efficiency_grading_rules g
   set additional_criteria = (
     select jsonb_agg(case when c->>'rule' = 'value' and upper(c->>'cell') = 'N3'
                           then c || jsonb_build_object('formulaRegex', '^=COUNTIF\(H[12]:H151,"REORDER"\)$')
                           else c end order by o)
       from jsonb_array_elements(g.additional_criteria) with ordinality t(c, o))
 where g.id = 'b4100501-a521-4f66-acdc-7aa2d1d2b1a6' and g.question_id = '2c83d06d-b82c-4b92-b5b4-0882759165db'
   and jsonb_typeof(g.additional_criteria) = 'array';

create temporary table remarked (student text, paper text, question integer, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare
  a record; got numeric; v_total numeric; maximum numeric; passing numeric;
begin
  for a in select s.id score_id, s.question_id, s.question_number, s.awarded_marks, s.maximum_marks, x.id attempt_id, x.version_id,
                  x.result, x.final_document_snapshot doc, coalesce(p.full_name, x.student_id::text) name
             from public.excel_efficiency_question_scores s
             join public.excel_efficiency_attempts x on x.id = s.attempt_id
             left join public.profiles p on p.id = x.student_id
            where s.question_id = '2c83d06d-b82c-4b92-b5b4-0882759165db'
              and s.graded_by is null and s.awarded_marks < s.maximum_marks - 0.005
              and x.status in ('submitted', 'completed') and x.final_document_snapshot is not null
              and exists (select 1 from public.live_exam_section_attempts sa where sa.attempt_id = x.id) loop
    got := public.excel_efficiency_score_question(a.doc, a.version_id, a.question_id, a.maximum_marks);
    continue when got is null or got <= a.awarded_marks;
    update public.excel_efficiency_question_scores
       set awarded_marks = got, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when got >= maximum_marks - 0.005
                                  then 'Full marks: the required change was found in your sheet. (Re-marked)'
                                  else 'Part marks: some of the required changes were found in your sheet. (Re-marked)' end
     where id = a.score_id;
    select coalesce(sum(awarded_marks), 0) into v_total from public.excel_efficiency_question_scores where attempt_id = a.attempt_id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.attempt_id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.attempt_id;
    insert into remarked values (a.name, 'Excel', a.question_number, a.awarded_marks, got, v_total);
  end loop;
end $$;

-- 2) Monika, Hindi Word Test 16 Q14: teacher's mark.
do $$
declare
  s record; v_total numeric; maximum numeric; passing numeric;
begin
  select q.id, q.attempt_id, q.awarded_marks, q.maximum_marks, w.result, coalesce(p.full_name, w.student_id::text) name
    into s
    from public.word_efficiency_question_scores q
    join public.word_efficiency_attempts w on w.id = q.attempt_id
    left join public.profiles p on p.id = w.student_id
   where q.id = '2b18f737-2a56-4974-995e-46e8fb4332b4' and q.attempt_id = '86ca965e-1f90-433b-be3b-2e9d46558858';
  if not found or s.awarded_marks >= s.maximum_marks - 0.005 then return; end if;
  update public.word_efficiency_question_scores
     set awarded_marks = s.maximum_marks, grading_status = 'graded', graded_by = '1cbaa98b-7310-4d0b-b659-f2fabcbcf86d', graded_at = now(), updated_at = now(),
         teacher_comment = 'Full marks given by the teacher: the Double line in the Page Border style list was hard to recognise on the exam screens (fixed on 5 Dec). Your border was Box and Red.'
   where id = s.id;
  select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = s.attempt_id;
  maximum := coalesce(nullif(s.result->>'maximum_marks', '')::numeric, 25);
  passing := coalesce(nullif(s.result->>'passing_marks', '')::numeric, 9);
  update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
      'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
    updated_at = now()
   where id = s.attempt_id;
  update public.live_exam_section_attempts set marks = v_total where attempt_id = s.attempt_id;
  insert into remarked values (s.name, 'Word', 14, s.awarded_marks, s.maximum_marks, v_total);
end $$;

select student, paper, question, old_marks, new_marks, total from remarked order by paper, student;

commit;

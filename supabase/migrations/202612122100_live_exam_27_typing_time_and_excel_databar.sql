-- Live Exam 27 (12 Dec 2026), two corrections the owner approved:
--
-- 1) English typing: in the 4:03 PM batch an internet problem made the typing open late, so 10 students typed for
--    less than 10 minutes (8:41 to 9:49). Their screen timer was already fixed, so the 2 extra minutes given during
--    the exam did not reach them. Their English marks are scaled to the full 10 minutes on their own speed:
--    new = marks x 600 / seconds typed (at most 25). Students who typed the full 10 minutes are not touched.
--
-- 2) Excel Q8 (Blue Data Bars on H2:H101): H1:H101 is accepted too. H1 is the text heading and data bars do not show
--    on text, so the sheet looks exactly right. The rule accepts both from now on, and Meenu and Rupendra get Q8.
--
-- Raise-only; a teacher's own Excel mark is left alone; old marks are backed up.
-- Dry run (12 Dec, rolled back): 10 typing marks scaled, 2 Excel Q8 raised (Meenu 23 -> 25, Rupendra 21 -> 23).
begin;

create table if not exists public.zz_live_exam_27_fix_backup (
  kind text, row_id uuid, attempt_id uuid, old_marks numeric, old_result jsonb, backed_up_at timestamptz default now(),
  primary key (kind, row_id));
alter table public.zz_live_exam_27_fix_backup enable row level security;

create temporary table changed (kind text, student text, old_marks numeric, new_marks numeric) on commit drop;

-- 1) English typing, scaled to 10 minutes.
do $$
declare a record; scaled numeric;
begin
  for a in
    select l.id section_row, l.attempt_id, l.marks, t.result, (t.result->>'elapsedSeconds')::numeric elapsed,
           coalesce(p.full_name, l.student_id::text) name
      from public.live_exam_sections s
      join public.live_exam_section_attempts l on l.section_id = s.id
      join public.test_attempts t on t.id = l.attempt_id
      left join public.profiles p on p.id = l.student_id
     where s.exam_id = '7a83bd68-928c-4f96-9581-017928a74537' and s.seq = 2   -- Live Exam 27, English typing
       and (t.result->>'elapsedSeconds')::numeric between 300 and 594
       and not exists (select 1 from public.zz_live_exam_27_fix_backup b where b.kind = 'typing' and b.row_id = l.id)
  loop
    scaled := least(25, round(a.marks * 600 / a.elapsed, 2));
    continue when scaled <= a.marks;
    insert into public.zz_live_exam_27_fix_backup (kind, row_id, attempt_id, old_marks, old_result)
      values ('typing', a.section_row, a.attempt_id, a.marks, a.result);
    update public.live_exam_section_attempts set marks = scaled where id = a.section_row;
    update public.test_attempts
       set result = result || jsonb_build_object('marksObtained', scaled, 'marksScaledFromSeconds', a.elapsed,
             'marksNote', 'Scaled to 10 minutes: the typing opened late because of an internet problem (Live Exam 27).')
     where id = a.attempt_id;
    insert into changed values ('English typing', a.name, a.marks, scaled);
  end loop;
end $$;

-- 2) Excel Q8: accept H1:H101 as well as H2:H101.
update public.excel_efficiency_grading_rules
   set additional_criteria = '[{"rule":"anyOf","criteria":[
         {"path":"conditionalFormats","rule":"sheet","includes":{"type":"dataBar","range":"H2:H101","style":"blueBar"}},
         {"path":"conditionalFormats","rule":"sheet","includes":{"type":"dataBar","range":"H1:H101","style":"blueBar"}}]}]'::jsonb
 where id = '3dcc8698-27ed-4d94-8634-7d562410a72b'
   and additional_criteria::text not like '%H1:H101%';

do $$
declare a record; v_total numeric; maximum numeric; passing numeric;
begin
  for a in
    select x.id, x.result, q.id score_id, q.question_id, q.awarded_marks, q.maximum_marks, coalesce(p.full_name, x.student_id::text) name
      from public.excel_efficiency_attempts x
      join public.excel_efficiency_question_scores q on q.attempt_id = x.id and q.question_number = 8
      left join public.profiles p on p.id = x.student_id
     where x.id in ('b5e1dd41-1a8c-428c-b3d1-e2a11417e66e',   -- Meenu Verma, Live Exam 27 Excel
                    'cd011c86-0bcf-453f-8c60-cace5ffc7efb')   -- Rupendra, Live Exam 27 Excel
       and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005
       and exists (select 1 from jsonb_array_elements(x.final_document_snapshot->'sheet'->'conditionalFormats') c
                    where c->>'type' = 'dataBar' and c->>'range' = 'H1:H101' and c->>'style' = 'blueBar')
  loop
    insert into public.zz_live_exam_27_fix_backup (kind, row_id, attempt_id, old_marks, old_result)
      values ('excel-q8', a.score_id, a.id, a.awarded_marks, a.result) on conflict do nothing;
    update public.excel_efficiency_question_scores
       set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
             else 'Full marks: the Blue Data Bars are on the Net Amount cells. (Re-marked)' end
     where id = a.score_id;
    select coalesce(sum(awarded_marks), 0) into v_total from public.excel_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing)
     where id = a.id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.id;
    insert into changed values ('Excel', a.name, (a.result->>'marks')::numeric, v_total);
  end loop;
end $$;

select kind, student, old_marks, new_marks from changed order by kind, student;

commit;

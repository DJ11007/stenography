-- RSMSSB LDC Live Exam 14, Word section (Hindi Word Test 21), Q13: "remove the underline from the table's first
-- column". Vishal and Lokendra did it the right way -- Font dialog (HOME > Font ↘) > Underline style: (none) -- but
-- the editor ignored it: the column's own underline stayed, so the saved answer was still underlined and marked 0
-- (owner's report, 29 Nov 2026; editor fixed in commit 397884b). Their saved document cannot show the right answer,
-- so Q13's marks are given to every student of this live exam section who lost Q13 and used the Font dialog; the
-- attempt total and the live exam section marks follow. Nothing else changes. Safe to run again.
begin;

create temporary table q13_given (student text, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare
  v_section constant uuid := '9729f3f6-cdea-4caf-b68b-097fa8a994a1'; -- Live Exam 14, Word (Hindi Test 21)
  v_question constant uuid := '8a6c3e99-e999-438f-af31-79086efa33ec'; -- Q13
  a record; total numeric; maximum numeric; passing numeric; changed integer;
begin
  for a in select w.id, w.result, coalesce(p.full_name, w.student_id::text) name, sa.id section_attempt
           from public.live_exam_section_attempts sa
           join public.word_efficiency_attempts w on w.id = sa.attempt_id
           left join public.profiles p on p.id = w.student_id
           where sa.section_id = v_section and w.status = 'completed'
             and coalesce(w.final_document_snapshot->'operations', '[]'::jsonb) ? 'fontDialog' loop
    update public.word_efficiency_question_scores set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now()
     where attempt_id = a.id and question_id = v_question and awarded_marks < maximum_marks;
    get diagnostics changed = row_count;
    continue when changed = 0;
    select coalesce(sum(awarded_marks), 0) into total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = total where id = a.section_attempt;
    insert into q13_given values (a.name, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

select student, old_marks, new_marks from q13_given order by student;

commit;

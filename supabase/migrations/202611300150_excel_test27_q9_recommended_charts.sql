-- English Excel Test 27, Q9: "Select the small table M1:N5 and INSERT a Clustered Bar chart." (RSMSSB LDC Live Exam 15,
-- 30 Nov 2026, and practice.) The editor's big "Recommended Charts" button inserted a Clustered Column chart at once,
-- with no choice of type (in Excel 2013 it opens a list to choose from). 8 students made a column chart from exactly
-- the right data, M1:N5. The button is fixed (commit 641fdb6: it now lists Clustered Column / Clustered Bar / Line /
-- Pie). Owner's request ("check excel test 27 ... it has done mistake in live test also"): Q9's marks are given to
-- every submitted Test 27 attempt whose chart is a column chart of M1:N5 (or M2:N5). Never lowered; a teacher's own
-- mark is left alone. The attempt total and the live exam section marks follow. Safe to run again (run it once more
-- after Live Exam 15 closes, 2 Dec 2026, 13:28 IST).
begin;

create temporary table remarked (student text, live boolean, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare
  v_test constant uuid := '74333a9a-5379-4a3e-a43a-e97fdbff3554'; -- English Excel Test 27
  v_q9 constant uuid := '23e5fae2-ab17-4c80-8ad1-32a4098e6802';
  a record; n integer; total numeric; maximum numeric; passing numeric;
begin
  for a in select x.id, x.result, coalesce(p.full_name, x.student_id::text) name,
                  exists (select 1 from public.live_exam_section_attempts sa where sa.attempt_id = x.id) live
           from public.excel_efficiency_attempts x left join public.profiles p on p.id = x.student_id
           where x.test_id = v_test and x.status in ('submitted', 'completed')
             and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(x.final_document_snapshot->'sheet'->'charts') = 'array'
                                                                 then x.final_document_snapshot->'sheet'->'charts' else '[]'::jsonb end) c
                         where c->>'type' = 'column' and upper(replace(coalesce(c->>'range', ''), '$', '')) in ('M1:N5', 'M2:N5')) loop
    update public.excel_efficiency_question_scores set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now()
     where attempt_id = a.id and question_id = v_q9 and awarded_marks < maximum_marks and graded_by is null;
    get diagnostics n = row_count;
    continue when n = 0;
    select coalesce(sum(awarded_marks), 0) into total from public.excel_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = total where attempt_id = a.id;
    insert into remarked values (a.name, a.live, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

select student, live, old_marks, new_marks from remarked order by live desc, student;

commit;

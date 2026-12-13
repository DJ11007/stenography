-- Excel: sheet texts are checked without spaces at either end, and Live Exam 28's Excel Q7 accepts the heading cell
-- (owner, 13 Dec 2026: "meenu excel copy of live test 28, two questions she did right but not giving marks").
--
-- Q9 asked for the chart title "Monthly Attendance"; Meenu typed " Monthly Attendance " (a space before and after).
-- Excel shows the same title, but the check wanted the exact text. Now every sheet check that compares text (chart
-- titles, sheet name, header/footer...) ignores spaces at the start and end -- in every Excel test.
-- Q7 asked for conditional formatting on G2:G101; she applied it to G1:G101 (with the heading "Attendance %", which
-- is not a number, so nothing changes on the sheet). Q7 now also accepts G1:G101.
--
-- Re-mark: only question scores that FAIL before this change and PASS after it (so nothing else is re-marked), not
-- marked by hand. Raise-only, old marks kept in zz_excel_sheet_text_trim_backup, attempt totals and Live Exam section marks updated.
-- Dry run (13 Dec, rolled back): 15 question scores. Live Exam 28 Excel: meenu verma 22 -> 25 (Q7 + Q9), rupendra
-- (Q7), monika hathiwal (Q9) -> 25, Nisha Banshiwal 22 -> 23 (Q9); Live Exam 26: kareena (Test 22 Q9) -> 25; plus
-- practice attempts (Test 23 Q10, Test 24 Q7/Q9).
begin;

-- 1) The scores that fail now (questions with a sheet text check, and this test's Q7).
create temporary table before_fail on commit drop as
select sc.id score_id, sc.attempt_id, sc.question_id, sc.question_number, sc.awarded_marks, sc.maximum_marks
  from public.excel_efficiency_question_scores sc
  join public.excel_efficiency_attempts a on a.id = sc.attempt_id
 where sc.graded_by is null and sc.awarded_marks < sc.maximum_marks - 0.005 and a.final_document_snapshot is not null
   and exists (select 1 from public.excel_efficiency_grading_rules g where g.question_id = sc.question_id
                and (g.additional_criteria::text like '%"equals"%' and g.additional_criteria::text like '%"sheet"%'
                     or (a.test_id = '1e7054b7-e853-4989-aad4-809bb9a3f4d5' and sc.question_number = 7)))
   and exists (select 1 from public.excel_efficiency_grading_rules g where g.question_id = sc.question_id
                and not public.excel_efficiency_rule_passes(a.final_document_snapshot, g));

-- 2a) Sheet text: spaces at either end are ignored.
do $$
declare d text; anchor text := 'when ''protected'' then ''false'' else ''null'' end::jsonb; end if;';
begin
  d := pg_get_functiondef('public.excel_efficiency_criterion_matches'::regproc);
  if position(anchor in d) = 0 then raise exception 'criterion_matches: anchor not found'; end if;
  if position('btrim(actual#>>''{}'')' in d) = 0 then
    d := replace(d, anchor, anchor || E'\n  -- Spaces at either end of a text (a chart title typed " Monthly Attendance ") do not count (13 Dec 2026).\n'
                 || '  if jsonb_typeof(actual) = ''string'' then actual := to_jsonb(btrim(actual#>>''{}'')); end if;');
    execute d;
  end if;
end $$;

-- 2b) Live Exam 28 Excel (test 1e7054b7) Q7: G1:G101 (heading included) is accepted too.
update public.excel_efficiency_grading_rules g
   set additional_criteria = jsonb_build_array(jsonb_build_object('rule', 'anyOf', 'criteria',
         (g.additional_criteria->0->'criteria')
         || jsonb_build_array(
              jsonb_build_object('rule', 'sheet', 'path', 'conditionalFormats', 'includes', jsonb_build_object('type', 'greaterThan', 'range', 'G1:G101', 'style', 'greenDarkGreen', 'value', 90)),
              jsonb_build_object('rule', 'sheet', 'path', 'conditionalFormats', 'includes', jsonb_build_object('type', 'greaterThan', 'range', 'G1:G101', 'style', 'greenDarkGreen', 'value', '90')))))
  from public.excel_efficiency_questions q, public.excel_efficiency_tests t
 where t.id = '1e7054b7-e853-4989-aad4-809bb9a3f4d5' and q.version_id = t.current_version_id and q.question_number = 7
   and g.question_id = q.id and g.additional_criteria->0->>'rule' = 'anyOf'
   and g.additional_criteria::text not like '%G1:G101%';   -- run once

-- 3) Re-mark what passes now.
create table if not exists public.zz_excel_sheet_text_trim_backup (
  question_score_id uuid primary key, attempt_id uuid, question_number integer, old_awarded numeric, old_comment text,
  backed_up_at timestamptz default now());
alter table public.zz_excel_sheet_text_trim_backup enable row level security;

create temporary table remarked (attempt_id uuid, student text, test text, q integer, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare b record; v_total numeric; maximum numeric; passing numeric; v_result jsonb;
begin
  for b in
    select f.*, a.test_id, coalesce(p.full_name, a.student_id::text) name, t.title
      from before_fail f
      join public.excel_efficiency_attempts a on a.id = f.attempt_id
      join public.excel_efficiency_tests t on t.id = a.test_id
      left join public.profiles p on p.id = a.student_id
     where not exists (select 1 from public.excel_efficiency_grading_rules g where g.question_id = f.question_id
                        and not public.excel_efficiency_rule_passes(a.final_document_snapshot, g))
  loop
    insert into public.zz_excel_sheet_text_trim_backup (question_score_id, attempt_id, question_number, old_awarded, old_comment)
      select b.score_id, b.attempt_id, b.question_number, b.awarded_marks, teacher_comment from public.excel_efficiency_question_scores where id = b.score_id
      on conflict (question_score_id) do nothing;
    update public.excel_efficiency_question_scores
       set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
             else 'Full marks: your answer is right (spaces around the text / the heading cell included). (Re-marked)' end
     where id = b.score_id;
    insert into remarked values (b.attempt_id, b.name, b.title, b.question_number, b.awarded_marks, b.maximum_marks);
  end loop;

  for b in select distinct attempt_id from remarked loop
    select result into v_result from public.excel_efficiency_attempts where id = b.attempt_id;
    select coalesce(sum(awarded_marks), 0) into v_total from public.excel_efficiency_question_scores where attempt_id = b.attempt_id;
    maximum := coalesce(nullif(v_result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(v_result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = b.attempt_id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = b.attempt_id;
  end loop;
end $$;

select r.student, r.test, r.q, r.old_marks || ' -> ' || r.new_marks as marks,
       (select e.title || ' = ' || l.marks from public.live_exam_section_attempts l join public.live_exams e on e.id = l.exam_id where l.attempt_id = r.attempt_id) as live_exam
  from remarked r order by r.test, r.student, r.q;

commit;

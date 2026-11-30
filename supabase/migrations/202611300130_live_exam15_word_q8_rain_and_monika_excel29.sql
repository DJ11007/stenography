-- 1. RSMSSB LDC Live Exam 15 (30 Nov 2026), Word (Hindi Word Test 19), Q8: "replace the word rain with monsoon in the
--    whole document (Replace All)". The text has "Rain water harvesting stores rain water ...". 4 of the 5 students who
--    had submitted replaced only the small "rain" and left "Rain", so the check (no "rain" left, "monsoon" at least
--    twice) gave 0. Either "Match case" was ticked, or text was still selected when Replace opened: then Replace All
--    searches only the selection, and unlike MS Word our editor does not ask "Do you want to search the remainder of
--    the document?". As that can be the editor's doing, Q8's marks are given to every Live Exam 15 Word student who
--    replaced with "monsoon" and has no small "rain" left (only the capital "Rain" remains). Never lowered; a
--    teacher's own mark is left alone. The attempt total and the live exam section marks follow.
-- 2. Monika Hathiwal, English Excel Test 29 (practice, 29 Nov 2026), Q11: she typed the link with the question's
--    final full stop ("www.sctyping.com."), which migration 202611300120 now accepts. Q11 is marked again (never
--    lowered).
-- Owner's request, 30 Nov 2026. Safe to run again: run it once more when Live Exam 15 closes (2 Dec 2026, 13:28 IST)
-- for the students who submit later.
begin;

create temporary table remarked (what text, student text, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare
  v_section constant uuid := '16b1ff46-e480-417c-ac7c-393fa0b3a003'; -- Live Exam 15, Word (Hindi Test 19)
  v_q8 constant uuid := '854301f0-43fd-465d-a6cb-81c06281c876';
  a record; body text; total numeric; maximum numeric; passing numeric; n integer;
begin
  for a in select w.id, w.final_document_snapshot doc, w.result, coalesce(p.full_name, w.student_id::text) name, sa.id section_attempt
           from public.live_exam_section_attempts sa
           join public.word_efficiency_attempts w on w.id = sa.attempt_id
           left join public.profiles p on p.id = w.student_id
           where sa.section_id = v_section and w.final_document_snapshot is not null loop
    select coalesce(string_agg(r->>'text', '' order by bo, ro), '') into body
      from jsonb_array_elements(coalesce(a.doc->'blocks', '[]'::jsonb)) with ordinality b(block, bo)
      cross join lateral jsonb_array_elements(case when jsonb_typeof(b.block->'runs') = 'array' then b.block->'runs' else '[]'::jsonb end) with ordinality x(r, ro)
     where coalesce(b.block->>'type', 'paragraph') not in ('header', 'footer');
    -- replaced with "monsoon", and no small "rain" left as a word
    continue when body !~* '\mmonsoon\M' or body ~ '\mrain\M';
    update public.word_efficiency_question_scores set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now()
     where attempt_id = a.id and question_id = v_q8 and awarded_marks < maximum_marks and graded_by is null;
    get diagnostics n = row_count;
    continue when n = 0;
    select coalesce(sum(awarded_marks), 0) into total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = total where id = a.section_attempt;
    insert into remarked values ('Live Exam 15 Word Q8', a.name, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

do $$
declare
  v_attempt constant uuid := '3467e265-4f4b-4b0c-981d-5586403585b3'; -- Monika Hathiwal, Excel Test 29
  v_q11 constant uuid := '6b0bf5ad-990e-4255-b844-04af43649530';
  x record; s record; awarded numeric; total numeric; maximum numeric; passing numeric;
begin
  select e.id, e.version_id, e.final_document_snapshot doc, e.result, coalesce(p.full_name, e.student_id::text) name into x
    from public.excel_efficiency_attempts e left join public.profiles p on p.id = e.student_id where e.id = v_attempt;
  if x.id is null then return; end if;
  select id, awarded_marks, maximum_marks into s from public.excel_efficiency_question_scores
   where attempt_id = v_attempt and question_id = v_q11 and graded_by is null;
  if s.id is null then return; end if;
  awarded := greatest(s.awarded_marks, coalesce(public.excel_efficiency_score_question(x.doc, x.version_id, v_q11, s.maximum_marks), 0));
  if awarded <= s.awarded_marks then return; end if;
  update public.excel_efficiency_question_scores set awarded_marks = awarded, grading_status = 'graded', updated_at = now() where id = s.id;
  select coalesce(sum(awarded_marks), 0) into total from public.excel_efficiency_question_scores where attempt_id = v_attempt;
  maximum := coalesce(nullif(x.result->>'maximum_marks', '')::numeric, 25);
  passing := coalesce(nullif(x.result->>'passing_marks', '')::numeric, 9);
  update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
      'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
    updated_at = now()
   where id = v_attempt;
  update public.live_exam_section_attempts set marks = total where attempt_id = v_attempt;
  insert into remarked values ('Excel Test 29 Q11', x.name, nullif(x.result->>'marks', '')::numeric, total);
end $$;

select what, student, old_marks, new_marks from remarked order by what, student;

commit;

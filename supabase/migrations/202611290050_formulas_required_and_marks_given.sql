-- Owner's decisions, 29 Nov 2026 ("do everything"):
--  1. Excel: a question that asks for a formula or function is answered with one. A value check marked
--     "formula": true (about 25,000 hand-written checks already are; the Model Answer has a formula in each of those
--     cells) now needs a formula in the student's cell: a typed number no longer counts. Marking of new attempts only.
--     English Excel Test 31 Q14 (Speed) and Q15 (lowercase) get the mark too.
--  2. English Excel Test 25, RSMSSB LDC Live Exam 13: Q2 (Maturity = Deposit + Interest) is given to the students whose
--     formula is right in every row (=D+F) but whose values were wrong only because their Q1 interest was wrong
--     (asha, hansika, kareena, monika hathiwal).
--  3. Hindi Word Tests 11, 15 and 18, Q1: every finished attempt is marked again with the fixed drop-cap check
--     (migration 202611282100; it was only applied to Live Exam 13 then). Never lowered.
--  4. Hindi Word Test 21 is marked as a previous-year paper (2024). Edit its exam name, date and description in
--     Admin > Previous Year Papers.
-- Each changed attempt's total, and its live exam section marks, follow. Safe to run again.
begin;

-- 1. The formula requirement in the Excel marking.
do $$
declare
  d text := pg_get_functiondef('public.excel_efficiency_criterion_matches'::regproc);
  old_line constant text := '-- the answer is judged by its value; how it was made (formula, Flash Fill, typing) does not matter';
  new_line constant text := 'if (p_c->>''formula'') = ''true'' and coalesce(cell->>''formula'', '''') = '''' then return false; end if; -- a check marked formula:true needs a formula (29 Nov 2026); otherwise the answer is judged by its value';
begin
  if position('29 Nov 2026' in d) > 0 then return; end if; -- already applied
  if position(old_line in d) = 0 then raise exception 'excel_efficiency_criterion_matches: expected text not found'; end if;
  execute replace(d, old_line, new_line);
end $$;

update public.excel_efficiency_grading_rules r
   set additional_criteria = (select jsonb_agg(case when c->>'rule' = 'value' then c || '{"formula":true}'::jsonb else c end) from jsonb_array_elements(r.additional_criteria) c)
  from public.excel_efficiency_questions q
 where q.id = r.question_id and q.version_id = '75db7ec6-c850-4060-9665-f87315e363dd' and q.question_number in (14, 15);

do $$
declare model_gets numeric;
begin
  select sum(public.excel_efficiency_score_question(v.model_answer_snapshot, v.id, q.id, q.marks)) into model_gets
    from public.excel_efficiency_versions v join public.excel_efficiency_questions q on q.version_id = v.id where v.id = '75db7ec6-c850-4060-9665-f87315e363dd';
  if model_gets <> 25 then raise exception 'Excel Test 31 check failed: Model Answer gets % (want 25)', model_gets; end if;
end $$;

create temporary table remarked (what text, student text, old_marks numeric, new_marks numeric) on commit drop;

-- 2. Excel Test 25 Q2, Live Exam 13.
do $$
declare
  v_section constant uuid := '38ba422b-cf88-45d2-8657-d586eb1ab512'; -- Live Exam 13, Excel (English Test 25)
  v_q2 constant uuid := 'f2027495-a4a7-49e4-bbec-651ef415d477';
  a record; total numeric; maximum numeric; passing numeric; changed integer;
begin
  for a in select x.id, x.final_document_snapshot doc, x.result, coalesce(p.full_name, x.student_id::text) name, sa.id section_attempt
           from public.live_exam_section_attempts sa join public.excel_efficiency_attempts x on x.id = sa.attempt_id left join public.profiles p on p.id = x.student_id
           where sa.section_id = v_section and x.status = 'completed' loop
    continue when (select count(*) from generate_series(2, 101) n
                    where upper(replace(coalesce(a.doc->'cells'->('G' || n)->>'formula', ''), ' ', '')) in ('=D' || n || '+F' || n, '=F' || n || '+D' || n, '=SUM(D' || n || ',F' || n || ')')) < 100;
    update public.excel_efficiency_question_scores set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now()
     where attempt_id = a.id and question_id = v_q2 and graded_by is null and awarded_marks < maximum_marks;
    get diagnostics changed = row_count;
    continue when changed = 0;
    select coalesce(sum(awarded_marks), 0) into total from public.excel_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object('marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing), updated_at = now() where id = a.id;
    update public.live_exam_section_attempts set marks = total where id = a.section_attempt;
    insert into remarked values ('Excel Test 25 Q2', a.name, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

-- 3. Hindi Word Tests 11, 15, 18 Q1.
do $$
declare
  a record; s record; awarded numeric; total numeric; maximum numeric; passing numeric;
begin
  for a in select w.id, w.version_id, w.final_document_snapshot doc, w.result, coalesce(p.full_name, w.student_id::text) name, t.title
           from public.word_efficiency_attempts w join public.word_efficiency_tests t on t.id = w.test_id left join public.profiles p on p.id = w.student_id
           where t.language = 'Hindi' and t.title in ('EFFICIENCY TEST 11', 'EFFICIENCY TEST 15', 'EFFICIENCY TEST 18') and w.status = 'completed' and w.final_document_snapshot is not null loop
    select sc.id, sc.question_id, sc.awarded_marks, sc.maximum_marks into s
      from public.word_efficiency_question_scores sc join public.word_efficiency_questions q on q.id = sc.question_id
     where sc.attempt_id = a.id and q.question_number = 1 and sc.graded_by is null;
    continue when s.id is null or s.awarded_marks >= s.maximum_marks;
    awarded := greatest(s.awarded_marks, coalesce((public.word_efficiency_score_question(a.doc, a.version_id, s.question_id, s.maximum_marks,
                 (select model_answer_snapshot from public.word_efficiency_versions where id = a.version_id))).awarded, 0));
    continue when awarded <= s.awarded_marks;
    update public.word_efficiency_question_scores set awarded_marks = awarded, grading_status = 'graded', updated_at = now() where id = s.id;
    select coalesce(sum(awarded_marks), 0) into total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    if a.result is not null then
      update public.word_efficiency_attempts set result = result || jsonb_build_object('marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing), updated_at = now() where id = a.id;
    end if;
    update public.live_exam_section_attempts set marks = total where attempt_id = a.id;
    insert into remarked values ('Hindi Word ' || a.title || ' Q1', a.name, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

-- 4. Hindi Word Test 21: previous-year paper (2024).
insert into public.previous_year_papers (section, test_id, exam_name, exam_year, description)
select 'word', t.id, 'RSMSSB Previous Year Paper', 2024, 'यह प्रश्न-पत्र 2024 की परीक्षा में आया था। वही प्रश्न, वही अंक।'
  from public.word_efficiency_tests t where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 21'
on conflict (section, test_id) do nothing;

select what, student, old_marks, new_marks from remarked order by what, student;

commit;

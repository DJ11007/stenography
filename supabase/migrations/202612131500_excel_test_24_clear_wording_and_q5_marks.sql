-- Excel Efficiency Test 24 (used in RSMSSB LDC Live Exam 28, 13 Dec 2026): clearer question wording, and Q5 marks
-- for the students it misled (owner, 13 Dec 2026: "reword it and give marks to both, also fix this test and correct
-- the language for proper understanding").
--
-- Q5 said "Make the heading row A1:H1 Bold and Underlined with Orange fill colour." It reads as if the underline (or
-- the text) should be orange. Priyanka Meena and Lokendra Meena made A1:H1 Bold + Underlined with ORANGE TEXT instead
-- of an orange cell fill, and got 0 / 2. Both lost only Q5.
--
-- 1) Wording of every question that could be misread is made plain (what to do, in which cells, which button).
--    The marking rules are NOT changed. New wording applies to new attempts; the app picks it up by itself (B7).
-- 2) Live Exam 28 re-mark, raise-only: an attempt whose A1:H1 are all Bold + Underlined with orange text
--    (FFC000 / ED7D31) and Q5 = 0 gets the full 2 marks. A teacher's own mark is left alone; old marks kept in
--    zz_excel_test24_q5_backup; the "No marks" note is replaced; attempt result and section marks follow.
-- Dry run (13 Dec, rolled back): Priyanka Meena 23 -> 25, Lokendra Meena 23 -> 25; nobody else changes.
begin;

-- 1) Clear wording (Excel Efficiency Test 24, current version only).
create temporary table new_wording (n integer primary key, instruction text, solution text) on commit drop;
insert into new_wording values
 (1, 'In column F (Absent Days), enter a formula in F2:F101: Absent Days = Working Days − Present Days.', null),
 (2, 'In column G (Attendance %), enter a formula in G2:G101: Attendance % = Present Days ÷ Working Days × 100.', null),
 (3, 'In column H (Eligible), use IF in H2:H101 to show "Yes" when Attendance % is 75 or more, otherwise "No".', null),
 (4, 'In cell K2, use AVERAGE to find the average Attendance % of all students (G2:G101).', null),
 (5, 'Make the heading row A1:H1 Bold and Underline, and fill the cells with Orange colour (HOME → Fill Color → Orange; the cell background, not the font colour).',
     'Select **A1:H1** → HOME → **Bold** → **Underline** → **Fill Color** (paint bucket, not Font Color) → Standard Colors → **Orange**.'),
 (7, 'Use Conditional Formatting on the Attendance % cells G2:G101: highlight values Greater Than 90 with "Green Fill with Dark Green Text".', null),
 (8, 'Select the small table M1:N6 and insert a Line chart (INSERT → Line → Line with Markers).', null),
 (9, 'Give the chart the title "Monthly Attendance" (CHART TOOLS → DESIGN / LAYOUT → Chart Title). Type the title exactly.', null),
 (11, 'Insert a Header with the current Date in its right section, and a Footer with the text "ATTENDANCE REGISTER" in its centre section (INSERT → Header & Footer).', null),
 (13, 'PAGE LAYOUT: set Print Titles so that row 1 repeats at the top of every printed page, and under Sheet Options tick Gridlines → Print.', null),
 (15, 'VIEW: hide the Gridlines of the sheet (untick Gridlines).', null);

update public.excel_efficiency_questions q
   set instruction = w.instruction, solution = coalesce(w.solution, q.solution)
  from new_wording w, public.excel_efficiency_tests t
 where t.id = '1e7054b7-e853-4989-aad4-809bb9a3f4d5'  -- EFFICIENCY TEST 24 (efficiency-test-24)
   and q.version_id = t.current_version_id and q.question_number = w.n;

do $$ begin
  if (select count(*) from public.excel_efficiency_questions q join public.excel_efficiency_tests t on t.current_version_id = q.version_id
       where t.id = '1e7054b7-e853-4989-aad4-809bb9a3f4d5' and q.instruction in (select instruction from new_wording)) <> 11 then
    raise exception 'Excel Test 24 wording: expected 11 questions updated';
  end if;
end $$;

-- 2) Live Exam 28 re-mark of Q5.
create table if not exists public.zz_excel_test24_q5_backup (
  question_score_id uuid primary key, attempt_id uuid not null, old_awarded numeric, old_comment text,
  backed_up_at timestamptz not null default now());
alter table public.zz_excel_test24_q5_backup enable row level security;

create temporary table remarked (student text, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare a record; v_total numeric; maximum numeric; passing numeric;
begin
  for a in
    select x.id, x.result, sc.id score_id, sc.awarded_marks, sc.maximum_marks, coalesce(p.full_name, x.student_id::text) name
      from public.live_exam_section_attempts sa
      join public.excel_efficiency_attempts x on x.id = sa.attempt_id
      join public.excel_efficiency_question_scores sc on sc.attempt_id = x.id and sc.question_number = 5
      left join public.profiles p on p.id = x.student_id
     where sa.exam_id = '56e88c37-3f39-487c-a243-c890c7f78816'      -- RSMSSB LDC Live Exam 28
       and sa.section_id = 'aa2e4fd3-bbbb-42eb-a8a4-8a88f5c7d248'   -- its Excel section
       and sc.graded_by is null and sc.awarded_marks < sc.maximum_marks - 0.005
       and x.final_document_snapshot is not null
       and not exists (
         select 1 from unnest(array['A1','B1','C1','D1','E1','F1','G1','H1']) r
          where coalesce(x.final_document_snapshot->'cells'->r->>'bold', 'false') <> 'true'
             or coalesce(x.final_document_snapshot->'cells'->r->>'underline', 'false') <> 'true'
             or upper(coalesce(x.final_document_snapshot->'cells'->r->>'fontColor', '')) not in ('FFC000', 'ED7D31'))
  loop
    insert into public.zz_excel_test24_q5_backup (question_score_id, attempt_id, old_awarded, old_comment)
      select s.id, s.attempt_id, s.awarded_marks, s.teacher_comment from public.excel_efficiency_question_scores s where s.id = a.score_id
      on conflict (question_score_id) do nothing;
    update public.excel_efficiency_question_scores
       set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
             else 'Full marks: the question''s wording could be read as orange text; orange text accepted for this exam. (Re-marked)' end
     where id = a.score_id;
    select coalesce(sum(awarded_marks), 0) into v_total from public.excel_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.id;
    insert into remarked values (a.name, a.awarded_marks, a.maximum_marks, v_total);
  end loop;
end $$;

select student, old_marks || ' -> ' || new_marks as q5, total as new_excel_marks from remarked order by student;

commit;

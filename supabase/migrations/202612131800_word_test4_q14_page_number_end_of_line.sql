-- Word Efficiency Test 4 Q14: page number at the right was not counted (owner, 13 Dec 2026: "check live test 28, q.14 for
-- lokesh dhanawat asked for right and he did it but your checking is wrong ... if you found error in this question fix
-- this for all").
--
-- The fault was in the exam editor, not the student: with the cursor at the very end of the footer line (after the
-- date, clicked past the right position), INSERT -> Page Number -> Current Position put the number straight into the
-- line, outside the three footer positions. On the landscape page of this paper it showed at the right end of the
-- footer, as asked, but it was saved with no Tab, so the checker read it as standing next to the centre date (and on
-- reopening it came back there). Fixed in the editor (lib/word-header-footer-tabs.ts: such a number now goes into the
-- right position and is saved with its Tab); this migration gives Q14 to every attempt the fault hit.
--
-- Who: Test 4 attempts whose Q14 got less than full marks (not marked by hand) and whose footer ends with that number:
-- a Current Position page number "4" saved as "left", with no Tab of its own, as the last item of the footer and after
-- the tabbed date. In-centre numbers (saved as "center") are not touched. Raise-only, backup, logged; attempt totals
-- and Live Exam section marks are updated.
-- Dry run (13 Dec, rolled back): 23 attempts, 15 students, +1.66 each. Live Exam 28: LOKESH DHANAWAT, lokesh kharol,
-- rupendra 23.34 -> 25.00; lalit dhakar 21.58 -> 23.24.
begin;

create table if not exists public.zz_word_test4_q14_backup (
  question_score_id uuid primary key, attempt_id uuid, old_awarded numeric, old_comment text, backed_up_at timestamptz default now());
alter table public.zz_word_test4_q14_backup enable row level security;

create temporary table remarked (attempt_id uuid, student text, old_marks numeric, new_marks numeric, old_total numeric, new_total numeric) on commit drop;

do $$
declare a record; v_total numeric; v_old_total numeric; maximum numeric; passing numeric; v_result jsonb;
begin
  for a in
    select sc.id score_id, sc.attempt_id, sc.question_id, sc.awarded_marks, sc.maximum_marks, coalesce(p.full_name, x.student_id::text) name
      from public.word_efficiency_attempts x
      join public.word_efficiency_questions q on q.version_id = x.version_id and q.question_number = 14
      join public.word_efficiency_question_scores sc on sc.attempt_id = x.id and sc.question_id = q.id
      left join public.profiles p on p.id = x.student_id
     where x.test_id = 'd22b43e0-e756-4877-8786-7703eb0d541b'   -- Hindi Word EFFICIENCY TEST 4
       and sc.graded_by is null and sc.awarded_marks < sc.maximum_marks - 0.005
       and exists (
         select 1
           from jsonb_array_elements(x.final_document_snapshot->'blocks') b
          cross join lateral jsonb_array_elements(b->'runs') with ordinality pn(r, o)
          where b->>'type' = 'footer'
            and pn.r->>'field' = 'page-number|current|left'
            and pn.r->>'text' ~ '^\s*4\s*$'
            and pn.o = jsonb_array_length(b->'runs')
            and exists (select 1 from jsonb_array_elements(b->'runs') with ordinality e(r, o) where e.o < pn.o and e.r->>'text' ~ E'\t'))
  loop
    select coalesce(sum(awarded_marks), 0) into v_old_total from public.word_efficiency_question_scores where attempt_id = a.attempt_id;
    insert into public.zz_word_test4_q14_backup (question_score_id, attempt_id, old_awarded, old_comment)
      select a.score_id, a.attempt_id, a.awarded_marks, teacher_comment from public.word_efficiency_question_scores where id = a.score_id
      on conflict (question_score_id) do nothing;
    update public.word_efficiency_question_scores
       set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now(),
           teacher_comment = 'Full marks: your page number was at the right end of the footer; the editor saved it in the wrong place. (Re-marked)'
     where id = a.score_id;
    insert into public.word_efficiency_grade_changes (attempt_id, question_id, old_awarded, new_awarded, source, reason)
      values (a.attempt_id, a.question_id, a.awarded_marks, a.maximum_marks, 'regrade',
              'Q14 page number at the end of the footer line saved without its Tab (editor fault), re-mark 13 Dec 2026');

    select result into v_result from public.word_efficiency_attempts where id = a.attempt_id;
    select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = a.attempt_id;
    maximum := coalesce(nullif(v_result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(v_result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.attempt_id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.attempt_id;
    insert into remarked values (a.attempt_id, a.name, a.awarded_marks, a.maximum_marks, v_old_total, v_total);
  end loop;
end $$;

select r.student, r.old_marks || ' -> ' || r.new_marks as q14, r.old_total || ' -> ' || r.new_total as word_total,
       (select e.title from public.live_exam_section_attempts l join public.live_exams e on e.id = l.exam_id where l.attempt_id = r.attempt_id) as live_exam
  from remarked r order by live_exam nulls last, r.student;

commit;

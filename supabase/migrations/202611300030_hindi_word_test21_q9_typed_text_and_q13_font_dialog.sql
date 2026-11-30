-- Hindi Word EFFICIENCY TEST 21 (RSMSSB LDC Live Exam 14), owner's report 30 Nov 2026.
-- Q9: the question says 'put the "DO NOT COPY 1" (Diagonal) watermark'. "DO NOT COPY 1" is the name of the gallery
--   item -- its watermark text is "DO NOT COPY" -- but several students typed the text "DO NOT COPY 1" in Custom
--   Watermark (diagonal), exactly as the question reads, and the check took only "DO NOT COPY". Both texts are now
--   accepted (still diagonal). Every completed attempt of this paper whose saved answer now passes Q9 gets Q9's marks
--   (re-marked from the student's own saved document).
-- Q13 ("remove the underline from the table's first column"): the Font dialog's Underline style "(none)" did not
--   remove an underline already on the cells (editor fixed in commit 397884b), so students who did it that way kept
--   the underline and got 0. As in migration 202611290130 (Vishal, Lokendra): every student of Live Exam 14's Word
--   section who lost Q13 and used the Font dialog gets Q13's marks -- now including the students who took the exam
--   after it was reopened.
-- The attempt totals and the live exam section marks follow. Before saving, the Model Answer must still earn Q9 and
-- the untouched paper and the horizontal DO NOT COPY 2 must not. Safe to run again.
begin;

create temporary table changed_attempts (attempt_id uuid, student text, question integer) on commit drop;
create temporary table marks_fixed (student text, questions text, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare
  v_section constant uuid := '9729f3f6-cdea-4caf-b68b-097fa8a994a1'; -- Live Exam 14, Word (Hindi Test 21)
  v_q13 constant uuid := '8a6c3e99-e999-438f-af31-79086efa33ec';
  v_q9 uuid; v_version uuid; v_marks numeric; v_model jsonb; v_matter jsonb;
  a record; got numeric; total numeric; maximum numeric; passing numeric; changed integer;
begin
  select q.id, q.version_id, q.marks, v.model_answer_snapshot, v.working_matter_snapshot into v_q9, v_version, v_marks, v_model, v_matter
    from public.word_efficiency_tests t
    join public.word_efficiency_versions v on v.id = t.current_version_id
    join public.word_efficiency_questions q on q.version_id = v.id and q.question_number = 9
   where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 21';
  if v_q9 is null then raise exception 'Hindi Word Test 21 Q9 not found'; end if;

  update public.word_efficiency_grading_rules
     set additional_criteria = '[{"rule":"value","target":"pageLayout.watermark","spec":{"regex":"^\\s*do not copy( ?1)?\\s*$"}},{"rule":"value","target":"pageLayout.watermarkLayout","spec":["diagonal",null]}]'::jsonb
   where question_id = v_q9;

  if (public.word_efficiency_score_question(v_model, v_version, v_q9, v_marks, v_model)).awarded <> v_marks
     or (public.word_efficiency_score_question(jsonb_set(v_model, '{pageLayout,watermark}', '"DO NOT COPY 1"'), v_version, v_q9, v_marks, v_model)).awarded <> v_marks
     or (public.word_efficiency_score_question(public.word_efficiency_initial_editor_document(v_matter), v_version, v_q9, v_marks, v_model)).awarded <> 0
     or (public.word_efficiency_score_question(jsonb_set(v_model, '{pageLayout,watermarkLayout}', '"horizontal"'), v_version, v_q9, v_marks, v_model)).awarded <> 0 then
    raise exception 'Hindi Word Test 21 Q9 check failed';
  end if;

  -- Q9: re-mark from the saved document (every completed attempt of this paper).
  for a in select w.id, w.final_document_snapshot doc, coalesce(p.full_name, w.student_id::text) name
             from public.word_efficiency_attempts w
             join public.word_efficiency_question_scores s on s.attempt_id = w.id and s.question_id = v_q9 and s.awarded_marks < s.maximum_marks
             left join public.profiles p on p.id = w.student_id
            where w.version_id = v_version and w.status = 'completed' and w.final_document_snapshot is not null loop
    got := (public.word_efficiency_score_question(a.doc, v_version, v_q9, v_marks, v_model)).awarded;
    continue when coalesce(got, 0) <= 0;
    update public.word_efficiency_question_scores set awarded_marks = got, grading_status = 'graded', updated_at = now()
     where attempt_id = a.id and question_id = v_q9;
    insert into changed_attempts values (a.id, a.name, 9);
  end loop;

  -- Q13: Live Exam 14 students who used the Font dialog.
  for a in select w.id, coalesce(p.full_name, w.student_id::text) name
             from public.live_exam_section_attempts sa
             join public.word_efficiency_attempts w on w.id = sa.attempt_id
             left join public.profiles p on p.id = w.student_id
            where sa.section_id = v_section and w.status = 'completed'
              and coalesce(w.final_document_snapshot->'operations', '[]'::jsonb) ? 'fontDialog' loop
    update public.word_efficiency_question_scores set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now()
     where attempt_id = a.id and question_id = v_q13 and awarded_marks < maximum_marks;
    get diagnostics changed = row_count;
    continue when changed = 0;
    insert into changed_attempts values (a.id, a.name, 13);
  end loop;

  -- New totals for every attempt that changed.
  for a in select c.attempt_id, min(c.student) student, string_agg('Q' || c.question, ', ' order by c.question) questions, w.result
             from changed_attempts c join public.word_efficiency_attempts w on w.id = c.attempt_id
            group by c.attempt_id, w.result loop
    select coalesce(sum(awarded_marks), 0) into total from public.word_efficiency_question_scores where attempt_id = a.attempt_id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
      updated_at = now()
     where id = a.attempt_id;
    update public.live_exam_section_attempts set marks = total where attempt_id = a.attempt_id;
    insert into marks_fixed values (a.student, a.questions, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

select student, questions as questions_given, old_marks, new_marks from marks_fixed order by student;

commit;

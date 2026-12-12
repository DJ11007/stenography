-- Re-mark Asha's Word section in RSMSSB LDC Live Exam 9(1) with the paragraph line-up grader
-- (202612121900_word_paragraph_alignment.sql, which must be applied first). Her paragraphs were out of line with the
-- model answer, so later questions were checked against the wrong paragraph (owner asked for this, 12 Dec 2026).
-- Same rules as the Live Exam 26 re-mark: marks only go up, a teacher's own mark is left alone, only "No marks:"
-- notes are replaced, old marks go to zz_word_paragraph_align_backup, and every change is logged.
-- Dry run (12 Dec, rolled back): 7 questions, 5.08 -> 16.70.
begin;

create temporary table remarked (attempt_id uuid, student text, question integer, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare
  a record; s record; got numeric; v_total numeric; maximum numeric; passing numeric;
begin
  for a in
    select x.id, x.version_id, x.final_document_snapshot doc, x.result, v.model_answer_snapshot model,
           coalesce(p.full_name, x.student_id::text) name
      from public.word_efficiency_attempts x
      join public.word_efficiency_versions v on v.id = x.version_id
      left join public.profiles p on p.id = x.student_id
     where x.id = '2993a16d-6539-46bd-93fb-a0657e5d7bac'  -- Asha, RSMSSB LDC Live Exam 9(1) Word
       and x.final_document_snapshot is not null
  loop
    for s in select q.id, q.question_id, q.question_number, q.awarded_marks, q.maximum_marks, q.teacher_comment
               from public.word_efficiency_question_scores q
              where q.attempt_id = a.id and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005 loop
      got := (public.word_efficiency_score_question(a.doc, a.version_id, s.question_id, s.maximum_marks, a.model)).awarded;
      continue when got is null or got <= s.awarded_marks + 0.005;
      insert into public.zz_word_paragraph_align_backup (question_score_id, attempt_id, question_number, old_awarded, old_comment)
        values (s.id, a.id, s.question_number, s.awarded_marks, s.teacher_comment) on conflict (question_score_id) do nothing;
      update public.word_efficiency_question_scores
         set awarded_marks = got, grading_status = 'graded', updated_at = now(),
             teacher_comment = case
               when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
               when got >= maximum_marks - 0.005 then 'Full marks: the required change was found in your document. (Re-marked)'
               else 'Part marks: some of the required changes were found in your document. (Re-marked)' end
       where id = s.id;
      insert into public.word_efficiency_grade_changes (attempt_id, question_id, old_awarded, new_awarded, source, reason)
        values (a.id, s.question_id, s.awarded_marks, got, 'regrade', 'Paragraphs lined up with the model answer (Live Exam 9(1) re-mark, 12 Dec 2026)');
      insert into remarked values (a.id, a.name, s.question_number, s.awarded_marks, got, null);
    end loop;
    continue when not exists (select 1 from remarked r where r.attempt_id = a.id and r.total is null);
    select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.id;
    update remarked r set total = v_total where r.attempt_id = a.id and r.total is null;
  end loop;
end $$;

select student, string_agg('Q' || question || ' ' || old_marks || '->' || new_marks, ', ' order by question) raised, max(total) new_total
  from remarked group by student;

commit;

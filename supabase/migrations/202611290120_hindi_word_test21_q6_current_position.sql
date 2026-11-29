-- Hindi Word EFFICIENCY TEST 21, Q6 ("page number in the header, in the Centre, starting at 3"). RSMSSB LDC Live
-- Exam 14 (29 Nov 2026): all three students put page number 3 in the centre of the header, but did it with
-- Page Number > Current Position (saved as "page-number|current|center") instead of Top of Page ("page-number|top|
-- center"), and the check only took Top of Page -- so all three got 0 for a right answer (owner's report).
-- Now both are accepted: a header page number in the centre, starting at 3. Every completed attempt of this paper
-- whose saved answer now passes Q6 gets Q6's marks (re-marked from the student's own saved document, not a bonus);
-- the attempt total and the live exam section marks follow. No other question changes. Before saving, the Model
-- Answer must still earn Q6 and the untouched paper must not. Safe to run again.
begin;

create temporary table q6_fixed (student text, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare
  v_question uuid; v_version uuid; v_marks numeric;
  a record; got numeric; total numeric; maximum numeric; passing numeric;
begin
  select q.id, q.version_id, q.marks into v_question, v_version, v_marks
    from public.word_efficiency_tests t join public.word_efficiency_questions q on q.version_id = t.current_version_id and q.question_number = 6
   where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 21';
  if v_question is null then raise exception 'Hindi Word Test 21 Q6 not found'; end if;

  update public.word_efficiency_grading_rules
     set additional_criteria = '[{"rule":"run","kind":"header","props":{"field":{"regex":"^page-number\\|(top|current)\\|center$"},"text":{"regex":"^\\s*3\\s*$"}}}]'::jsonb
   where question_id = v_question;
  update public.word_efficiency_questions
     set solution = E'1. INSERT → **Page Number ▾** → **Top of Page** → **Plain Number 2** (बीच में / Center)।\n   (या हेडर में बीच में क्लिक करके **Current Position** → **Plain Number**)\n2. INSERT → **Page Number ▾** → **Format Page Numbers…** → **Start at: 3** → **OK**।\n3. **Close Header and Footer**।\n\nजाँच: हेडर के बीच में पेज नंबर 3।'
   where id = v_question;

  if (select (public.word_efficiency_score_question(v.model_answer_snapshot, v.id, v_question, v_marks, v.model_answer_snapshot)).awarded from public.word_efficiency_versions v where v.id = v_version) <> v_marks
     or (select (public.word_efficiency_score_question(public.word_efficiency_initial_editor_document(v.working_matter_snapshot), v.id, v_question, v_marks, v.model_answer_snapshot)).awarded from public.word_efficiency_versions v where v.id = v_version) <> 0 then
    raise exception 'Hindi Word Test 21 Q6 check failed';
  end if;

  for a in select w.id, w.result, w.final_document_snapshot doc, coalesce(p.full_name, w.student_id::text) name, v.model_answer_snapshot model
             from public.word_efficiency_attempts w
             join public.word_efficiency_versions v on v.id = w.version_id
             join public.word_efficiency_question_scores s on s.attempt_id = w.id and s.question_id = v_question and s.awarded_marks < s.maximum_marks
             left join public.profiles p on p.id = w.student_id
            where w.version_id = v_version and w.status = 'completed' and w.final_document_snapshot is not null loop
    got := (public.word_efficiency_score_question(a.doc, v_version, v_question, v_marks, a.model)).awarded;
    continue when coalesce(got, 0) <= 0;
    update public.word_efficiency_question_scores set awarded_marks = got, grading_status = 'graded', updated_at = now()
     where attempt_id = a.id and question_id = v_question;
    select coalesce(sum(awarded_marks), 0) into total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = total where attempt_id = a.id;
    insert into q6_fixed values (a.name, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

select student, old_marks, new_marks from q6_fixed order by student;

commit;

-- Two Hindi Word checks that missed right answers (found 5 Dec 2026 while checking the questions most students lose):
--
-- 1) Test 5 Q7: bold page number in the footer, starting from 2, in the centre. A page number inserted at "Current
--    Position" and then centred with the Center button IS in the centre (as in Word), but the check only looked at
--    the position chosen when inserting it. Now also right: a bold page-number "2" in the footer when the footer
--    paragraph itself is centred.
-- 2) Test 14 Q4: fourth paragraph Justify + Orange shading. Some students' Orange shading was saved on the words of
--    the paragraph instead of on the paragraph; on screen it looks the same, and Orange (FFC000) is only in the
--    Shading colours (Word's highlighter has no orange), so it was the Shading they chose. Now also right: every word
--    of the paragraph carries the orange (the first word may keep the pink highlight another question asks for).
--
-- Each check is first tested on its Model Answer. Then both questions are marked again for every submitted attempt:
-- marks only go up, a teacher's own mark is left alone, the "No marks" note is replaced, and the attempt total and any
-- live exam section marks follow. Safe to run again.
begin;

do $$
declare earned numeric;
begin
  -- Test 5 Q7: a third way to be right, added once.
  update public.word_efficiency_grading_rules
     set additional_criteria = jsonb_set(additional_criteria, '{0,criteria}', (additional_criteria->0->'criteria') || '[{"rule":"allOf","criteria":[
           {"kind":"footer","rule":"run","props":{"bold":[true],"text":{"regex":"^\\s*2\\s*$"},"field":{"regex":"^page-number\\|"}}},
           {"kind":"footer","rule":"value","place":0,"target":"blocks.0.alignment","spec":["center"]}]}]'::jsonb)
   where id = 'f49771df-1e3f-4a65-af38-75a7b363aba5' and question_id = '2dd6a6d0-d79f-4e2b-8560-429942e58738'
     and additional_criteria->0->>'rule' = 'anyOf' and jsonb_array_length(additional_criteria->0->'criteria') = 2;

  -- Test 14 Q4: Justify as before; the Orange may be on the paragraph or on all of its words.
  update public.word_efficiency_grading_rules
     set additional_criteria = '[
           {"kind":"body","rule":"value","spec":["justify"],"place":3,"target":"blocks.0.alignment"},
           {"rule":"anyOf","criteria":[
             {"kind":"body","rule":"value","spec":{"regex":"FFC000|rgb\\(255, ?192, ?0\\)"},"place":3,"target":"blocks.0.attrs.backgroundColor"},
             {"rule":"allOf","criteria":[
               {"kind":"body","rule":"words","place":3,"props":{"highlight":["FFC000","FF00FF"]}},
               {"kind":"body","rule":"run","place":3,"props":{"highlight":["FFC000"]}}]}]}]'::jsonb
   where id = 'c806bcd9-23ed-4dd4-a4aa-e9a7d5f2d894' and question_id = '6be33fd7-0594-4148-8bf8-ba2924a525f6';

  select (public.word_efficiency_score_question(v.model_answer_snapshot, v.id, '2dd6a6d0-d79f-4e2b-8560-429942e58738', 1.66, v.model_answer_snapshot)).awarded
    into earned from public.word_efficiency_versions v where v.id = 'f152f905-9105-4973-9c44-e03f4492c5da';
  if earned is distinct from 1.66 then raise exception 'Hindi Word Test 5 Q7 check failed: the Model Answer earns %', earned; end if;
  select (public.word_efficiency_score_question(v.model_answer_snapshot, v.id, '6be33fd7-0594-4148-8bf8-ba2924a525f6', 1.66, v.model_answer_snapshot)).awarded
    into earned from public.word_efficiency_versions v where v.id = 'fefc756b-fb10-4573-ad62-24d5d7a55714';
  if earned is distinct from 1.66 then raise exception 'Hindi Word Test 14 Q4 check failed: the Model Answer earns %', earned; end if;
end $$;

create temporary table remarked (student text, test text, live boolean, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare
  a record; got numeric; v_total numeric; maximum numeric; passing numeric;
begin
  for a in select s.id score_id, s.question_id, s.awarded_marks, s.maximum_marks, w.id attempt_id, w.version_id, w.result,
                  w.final_document_snapshot doc, v.model_answer_snapshot model, coalesce(p.full_name, w.student_id::text) name,
                  case s.question_id when '2dd6a6d0-d79f-4e2b-8560-429942e58738' then 'Test 5 Q7' else 'Test 14 Q4' end test,
                  exists (select 1 from public.live_exam_section_attempts sa where sa.attempt_id = w.id) live
             from public.word_efficiency_question_scores s
             join public.word_efficiency_attempts w on w.id = s.attempt_id
             join public.word_efficiency_versions v on v.id = w.version_id
             left join public.profiles p on p.id = w.student_id
            where s.question_id in ('2dd6a6d0-d79f-4e2b-8560-429942e58738', '6be33fd7-0594-4148-8bf8-ba2924a525f6')
              and s.graded_by is null and s.awarded_marks < s.maximum_marks - 0.005
              and w.status in ('submitted', 'completed') and w.final_document_snapshot is not null loop
    got := coalesce((public.word_efficiency_score_question(a.doc, a.version_id, a.question_id, a.maximum_marks, a.model)).awarded, 0);
    continue when got <= a.awarded_marks;
    update public.word_efficiency_question_scores
       set awarded_marks = got, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when got >= maximum_marks - 0.005
                                  then 'Full marks: the required change was found in your document. (Re-marked)'
                                  else 'Part marks: some of the required changes were found in your document. (Re-marked)' end
     where id = a.score_id;
    select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = a.attempt_id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.attempt_id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.attempt_id;
    insert into remarked values (a.name, a.test, a.live, a.awarded_marks, got, v_total);
  end loop;
end $$;

select student, test, live, old_marks, new_marks, total from remarked order by test, live desc, student;

commit;

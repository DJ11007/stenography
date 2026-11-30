-- Hindi Word Test 19 (RSMSSB LDC Live Exam 15), Q8: replace the word "rain" with "monsoon" in the whole document
-- (Replace All). The text has "Rain water harvesting stores rain water ...". Most students tick "Match case" (or
-- have text selected, where our editor does not offer the rest of the document as Word does), replace only the small
-- "rain" and leave "Rain"; the check (no "rain" in any case, "monsoon" twice) gave them 0. Owner's decision (30 Nov
-- 2026): both ways are right. The check is now: no small "rain" left (case-sensitive, whole word) and "monsoon" used
-- at least once -- replacing "Rain" too is still right. Q8 is then marked again for every submitted Test 19 attempt
-- (never lowered; a teacher's own mark is left alone; attempt total and live exam section marks follow).
-- Before anything is saved, the Model Answer must still earn Q8. Safe to run again.
begin;

do $$
declare
  v_rule constant uuid := '7453ac74-ff61-4d1e-8a99-63e3a133533a';
  v_q8 constant uuid := '854301f0-43fd-465d-a6cb-81c06281c876';
  v_version constant uuid := '4603db39-cb7d-4181-a5bd-5c1d1413aca2';
  earned numeric;
begin
  update public.word_efficiency_grading_rules
     set additional_criteria = '[{"rule":"text","kind":"body","find":"rain","wholeWord":true,"caseSensitive":true,"minCount":0,"maxCount":0},
                                 {"rule":"text","kind":"body","find":"monsoon","wholeWord":true,"minCount":1}]'::jsonb
   where id = v_rule and question_id = v_q8;
  select (public.word_efficiency_score_question(v.model_answer_snapshot, v.id, v_q8, 1.66, v.model_answer_snapshot)).awarded into earned
    from public.word_efficiency_versions v where v.id = v_version;
  if earned is distinct from 1.66 then raise exception 'Hindi Word Test 19 Q8 check failed: the Model Answer earns %', earned; end if;
end $$;

create temporary table remarked (student text, live boolean, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare
  v_q8 constant uuid := '854301f0-43fd-465d-a6cb-81c06281c876';
  a record; s record; awarded numeric; total numeric; maximum numeric; passing numeric;
begin
  for a in select w.id, w.version_id, w.final_document_snapshot doc, w.result, v.model_answer_snapshot model,
                  coalesce(p.full_name, w.student_id::text) name,
                  exists (select 1 from public.live_exam_section_attempts sa where sa.attempt_id = w.id) live
           from public.word_efficiency_attempts w
           join public.word_efficiency_versions v on v.id = w.version_id
           left join public.profiles p on p.id = w.student_id
           where w.version_id = '4603db39-cb7d-4181-a5bd-5c1d1413aca2' and w.status in ('submitted', 'completed')
             and w.final_document_snapshot is not null loop
    select id, awarded_marks, maximum_marks into s from public.word_efficiency_question_scores
     where attempt_id = a.id and question_id = v_q8 and graded_by is null;
    continue when s.id is null;
    awarded := greatest(s.awarded_marks, coalesce((public.word_efficiency_score_question(a.doc, a.version_id, v_q8, s.maximum_marks, a.model)).awarded, 0));
    continue when awarded <= s.awarded_marks;
    update public.word_efficiency_question_scores set awarded_marks = awarded, grading_status = 'graded', updated_at = now() where id = s.id;
    select coalesce(sum(awarded_marks), 0) into total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = total where attempt_id = a.id;
    insert into remarked values (a.name, a.live, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

select student, live, old_marks, new_marks from remarked order by live desc, student;

commit;

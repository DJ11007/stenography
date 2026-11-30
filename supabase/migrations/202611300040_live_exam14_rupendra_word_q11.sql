-- RSMSSB LDC Live Exam 14, Word (Hindi Word Test 21), Rupendra, Q11 ("blue text highlight on the 4th and 5th
-- paragraphs"). He highlighted the right two paragraphs in blue, but his 3rd paragraph's text is missing (empty
-- paragraph; whether he deleted it or the editor lost it cannot be told), so the check counted them as the 3rd
-- and 4th and gave 0. Owner's decision, 30 Nov 2026: give him Q11's marks (Q2 stays, as half of it cannot be
-- checked). The attempt total and the live exam section marks follow. Safe to run again.
begin;

do $$
declare
  v_attempt constant uuid := '491afe85-ed7d-4fa7-8e0f-ea8f98cdbf13'; -- Rupendra, Live Exam 14 Word
  total numeric; maximum numeric; passing numeric; r jsonb;
begin
  update public.word_efficiency_question_scores set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now()
   where attempt_id = v_attempt and question_number = 11 and awarded_marks < maximum_marks;
  select coalesce(sum(awarded_marks), 0) into total from public.word_efficiency_question_scores where attempt_id = v_attempt;
  select result into r from public.word_efficiency_attempts where id = v_attempt;
  maximum := coalesce(nullif(r->>'maximum_marks', '')::numeric, 25);
  passing := coalesce(nullif(r->>'passing_marks', '')::numeric, 9);
  update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
      'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
    updated_at = now()
   where id = v_attempt;
  update public.live_exam_section_attempts set marks = total where attempt_id = v_attempt;
end $$;

select p.full_name, w.result->>'marks' as word_marks
  from public.word_efficiency_attempts w left join public.profiles p on p.id = w.student_id
 where w.id = '491afe85-ed7d-4fa7-8e0f-ea8f98cdbf13';

commit;

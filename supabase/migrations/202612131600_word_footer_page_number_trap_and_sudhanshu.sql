-- Footer + page-number trap (owner, 13 Dec 2026: "give marks to sudhanshu, and fix this in these efficiency tests for
-- everyone so the mistake does not come again").
--
-- Word 2013 (and our editor): INSERT → Page Number → Bottom of Page → <design> REPLACES the whole footer. In Word
-- Efficiency Test 4 (Live Exam 28) the student types footer text (Q3) and a date (Q12) and is then told by Q14's answer
-- to use Bottom of Page → Plain Number 3, which wipes Q3 and Q12. Sudhanshu Pareva did exactly that. Word Efficiency
-- Test 3 has the same trap (Q8 date in footer, then Q9 Bottom of Page → Plain Number 3).
--
-- 1) Test 4 Q14 and Test 3 Q9: the question warns that the footer already has text, and the answer shows the safe way
--    (Tab to the right side → Page Number → Current Position → Plain Number). Test 3 Q9's rule now also accepts that
--    way (a page number at the Current Position after two Tabs = right side), as Test 4 Q14's rule already did.
--    New attempts only; stored marks of other students are not changed.
-- 2) Live Exam 28: Sudhanshu Pareva gets Q3 and Q12 (1.66 each, 21.68 -> 25.00). Raise-only, backup, logged.
-- Dry run (13 Dec, rolled back): 2 questions reworded, 1 rule widened, Sudhanshu 21.68 -> 25.00.
begin;

-- 1a) Word Efficiency Test 4, Q14.
update public.word_efficiency_questions q
   set instruction = 'पेज पर राईट साईड में फूटर पेज नंबर 4 से शुरू किजिए। (ध्यान दें: फूटर में पहले से लिखा "समृद्धि क्लासेस" व दिनांक नहीं हटना चाहिए।)',
       solution = '1. INSERT → **Page Number ▾** → **Format Page Numbers…** → Page numbering **Start at: 4** → **OK**।' || E'\n' ||
                  '2. फूटर खोलें (फूटर पर डबल-क्लिक) → कर्सर फूटर की लाइन के अंत में (दिनांक के बाद) रखें → **Tab** दबाएँ ताकि कर्सर दाईं ओर पहुँचे।' || E'\n' ||
                  '3. INSERT → **Page Number ▾** → **Current Position** → **Plain Number** → **Close Header and Footer**।' || E'\n\n' ||
                  '⚠️ **Bottom of Page** वाला डिज़ाइन पूरे फूटर को बदल देता है — फूटर में पहले लिखा टेक्स्ट व दिनांक मिट जाते हैं (Word 2013 में भी)। ' ||
                  'इसलिए या तो ऊपर वाला तरीका अपनाएँ, या पहले Bottom of Page → Plain Number 3 लगाएँ और फिर फूटर का टेक्स्ट व दिनांक लिखें।' || E'\n\n' ||
                  'जाँच: फूटर में दाईं ओर पेज नंबर 4, और "समृद्धि क्लासेस" व दिनांक भी मौजूद।'
  from public.word_efficiency_tests t
 where t.id = 'd22b43e0-e756-4877-8786-7703eb0d541b'   -- EFFICIENCY TEST 4 (efficiency-test-4)
   and q.version_id = t.current_version_id and q.question_number = 14;

-- 1b) Word Efficiency Test 3, Q9.
update public.word_efficiency_questions q
   set instruction = 'Insert page number in the right alignment in the footer. (The date already in the footer must stay.)',
       solution = '1. Double-click the footer → put the cursor at the end of the date → press **Tab** twice (the cursor goes to the right side).' || E'\n' ||
                  '2. INSERT → **Page Number ▾** → **Current Position** → **Plain Number** → **Close Header and Footer**.' || E'\n\n' ||
                  '⚠️ **Bottom of Page** designs replace the whole footer, so the date would be deleted (Word 2013 does the same). ' ||
                  'Either use the way above, or insert Bottom of Page → Plain Number 3 first and type the date after it.' || E'\n\n' ||
                  'Checked: the footer has a page number on the right, and the date is still there.'
  from public.word_efficiency_tests t
 where t.id = 'a0f4877c-61f1-4c5d-8f2c-a02d58324192'   -- EFFICIENCY TEST 3 (efficiency-test-3)
   and q.version_id = t.current_version_id and q.question_number = 9;

update public.word_efficiency_grading_rules g
   set additional_criteria = jsonb_build_array(jsonb_build_object('rule', 'anyOf', 'criteria', jsonb_build_array(
         g.additional_criteria->0,
         jsonb_build_object('kind', 'footer', 'rule', 'run', 'props', jsonb_build_object(
           'text', jsonb_build_object('regex', '^\t\t+\s*[0-9]+\s*$'),
           'field', jsonb_build_object('regex', '^page-number\|current\|'))))))
  from public.word_efficiency_questions q, public.word_efficiency_tests t
 where t.id = 'a0f4877c-61f1-4c5d-8f2c-a02d58324192' and q.version_id = t.current_version_id and q.question_number = 9
   and g.question_id = q.id
   and g.additional_criteria::text not like '%current%';   -- run once

do $$ begin
  if (select count(*) from public.word_efficiency_questions q join public.word_efficiency_tests t on t.current_version_id = q.version_id
       where (t.id = 'd22b43e0-e756-4877-8786-7703eb0d541b' and q.question_number = 14 and q.solution like '%Current Position%')
          or (t.id = 'a0f4877c-61f1-4c5d-8f2c-a02d58324192' and q.question_number = 9 and q.solution like '%Current Position%')) <> 2 then
    raise exception 'footer trap wording: expected 2 questions updated';
  end if;
end $$;

-- 2) Live Exam 28: Sudhanshu Pareva, Word Q3 and Q12.
create table if not exists public.zz_word_footer_trap_backup (
  question_score_id uuid primary key, attempt_id uuid, question_number integer, old_awarded numeric, old_comment text,
  backed_up_at timestamptz default now());
alter table public.zz_word_footer_trap_backup enable row level security;

create temporary table remarked (student text, q integer, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare a record; v_attempt uuid := '8f7d4489-2222-4f06-96e7-3691b205ab6b'; v_total numeric; maximum numeric; passing numeric; v_result jsonb;
begin
  for a in
    select sc.id score_id, sc.question_id, sc.question_number, sc.awarded_marks, sc.maximum_marks, sc.teacher_comment,
           coalesce(p.full_name, x.student_id::text) name
      from public.word_efficiency_question_scores sc
      join public.word_efficiency_attempts x on x.id = sc.attempt_id
      left join public.profiles p on p.id = x.student_id
     where sc.attempt_id = v_attempt and sc.question_number in (3, 12)
       and sc.graded_by is null and sc.awarded_marks < sc.maximum_marks - 0.005
  loop
    insert into public.zz_word_footer_trap_backup (question_score_id, attempt_id, question_number, old_awarded, old_comment)
      values (a.score_id, v_attempt, a.question_number, a.awarded_marks, a.teacher_comment) on conflict (question_score_id) do nothing;
    update public.word_efficiency_question_scores
       set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
             else 'Full marks: you did this, but the later Page Number → Bottom of Page step replaced the footer. (Re-marked)' end
     where id = a.score_id;
    insert into public.word_efficiency_grade_changes (attempt_id, question_id, old_awarded, new_awarded, source, reason)
      values (v_attempt, a.question_id, a.awarded_marks, a.maximum_marks, 'regrade',
              'Q' || a.question_number || ' footer content replaced by Bottom of Page page number, Live Exam 28 re-mark, 13 Dec 2026');
    insert into remarked values (a.name, a.question_number, a.awarded_marks, a.maximum_marks);
  end loop;

  select result into v_result from public.word_efficiency_attempts where id = v_attempt;
  select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = v_attempt;
  maximum := coalesce(nullif(v_result->>'maximum_marks', '')::numeric, 25);
  passing := coalesce(nullif(v_result->>'passing_marks', '')::numeric, 9);
  update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
      'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
    updated_at = now()
   where id = v_attempt;
  update public.live_exam_section_attempts set marks = v_total where attempt_id = v_attempt;
end $$;

select student, q, old_marks || ' -> ' || new_marks as marks,
       (select marks from public.live_exam_section_attempts where attempt_id = '8f7d4489-2222-4f06-96e7-3691b205ab6b') as new_word_total
  from remarked order by q;

commit;

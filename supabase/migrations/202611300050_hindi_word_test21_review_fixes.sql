-- Hindi Word EFFICIENCY TEST 21: review of every attempt (owner's request, 30 Nov 2026: "correct the errors of this
-- test, for these attempts and future ones"). Every lost mark of every completed attempt was checked; the ones that
-- were the paper's or the editor's fault were fixed in 202611290120 / 202611300020 (Q6), 202611300030 (Q9, Q13 live)
-- and the editor (Font dialog underline, commit 397884b). What is left:
-- 1. Q9's wording: 'put the "DO NOT COPY 1" (Diagonal) watermark' made students type the "1" -- "DO NOT COPY 1" is
--    the gallery item's name, its text is "DO NOT COPY". The question now names the text and says where to find it;
--    the check (since 202611300030) accepts "DO NOT COPY" and "DO NOT COPY 1", diagonal.
-- 2. Q13 in PRACTICE attempts: the same Font dialog bug as in Live Exam 14 (Underline style "(none)" left the cells'
--    underline). Every completed attempt of this paper that lost Q13, used the Font dialog and never the Underline
--    button gets Q13's marks (as 202611300030 did for the live exam). New attempts are marked normally once the
--    editor fix is deployed.
-- Not changed (checked, the students' own mistakes): Q7 Superscript instead of Subscript; Q11/Q15 other paragraphs or
-- rows/columns; Q1 left Portrait; Q6 page number in the footer; Q12 no gutter; Q2/Q3 1st and 3rd paragraphs.
-- The attempt totals and the live exam section marks follow. Safe to run again.
begin;

create temporary table q13_given (student text, old_marks numeric, new_marks numeric) on commit drop;

do $$
declare
  v_version uuid; v_q9 uuid; v_q13 uuid;
  a record; total numeric; maximum numeric; passing numeric; changed integer;
begin
  select t.current_version_id into v_version from public.word_efficiency_tests t where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 21';
  select id into v_q9 from public.word_efficiency_questions where version_id = v_version and question_number = 9;
  select id into v_q13 from public.word_efficiency_questions where version_id = v_version and question_number = 13;
  if v_q9 is null or v_q13 is null then raise exception 'Hindi Word Test 21 Q9/Q13 not found'; end if;

  update public.word_efficiency_questions
     set instruction = 'पृष्ठ में "DO NOT COPY" (तिरछा / Diagonal) वॉटर मार्क अंकित करें।',
         solution = E'1. DESIGN → **Watermark ▾** → Disclaimers में **DO NOT COPY 1** (तिरछा / Diagonal) चुनें।\n   (या **Custom Watermark…** → Text: **DO NOT COPY**, Layout: **Diagonal**)\n\nजाँच: पेज पर तिरछा "DO NOT COPY"।'
   where id = v_q9;

  for a in select w.id, w.result, coalesce(p.full_name, w.student_id::text) name
             from public.word_efficiency_attempts w
             left join public.profiles p on p.id = w.student_id
            where w.version_id = v_version and w.status = 'completed'
              and coalesce(w.final_document_snapshot->'operations', '[]'::jsonb) ? 'fontDialog'
              and not coalesce(w.final_document_snapshot->'operations', '[]'::jsonb) ? 'underline' loop
    update public.word_efficiency_question_scores set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now()
     where attempt_id = a.id and question_id = v_q13 and awarded_marks < maximum_marks;
    get diagnostics changed = row_count;
    continue when changed = 0;
    select coalesce(sum(awarded_marks), 0) into total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', total, 'percentage', case when maximum > 0 then round(total * 100 / maximum, 2) else 0 end, 'passed', total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = total where attempt_id = a.id;
    insert into q13_given values (a.name, nullif(a.result->>'marks', '')::numeric, total);
  end loop;
end $$;

select student, old_marks, new_marks from q13_given order by student;

commit;

-- Hindi Word EFFICIENCY TEST 24, Q8 (Cover Page title "डिजिटल इंडिया"): students who type Hindi in Kruti Dev 010 wrote
-- the title as "fMftVy bafM;k" (that is डिजिटल इंडिया in Kruti Dev), which the Unicode-only check never matched, so
-- nobody got Q8 (owner, 15 Dec 2026). The check now accepts either the Unicode text or the exact Kruti Dev spelling
-- (case-sensitive, so it cannot match ordinary English text). Then Q8 is re-marked for submitted attempts: marks only go up, a teacher's own mark is left
-- alone, only "No marks:" notes are replaced, totals are recomputed and every change is logged.
-- (Q14/Q15 need no rule change: their answers were lost by the "Invalid page layout view" save bug fixed in the
-- website, lib/word-editor-document.ts -- see the commit with this migration.)
-- Dry run (15 Dec 2026, rolled back): 9 students, Q8 0 -> 1.66 each; model answer still 25/25.
begin;

update public.word_efficiency_grading_rules r
   set additional_criteria = $j$[{"rule":"anyOf","criteria":[
         {"rule":"text","kind":"cover-page","find":"डिजिटल इंडिया"},
         {"rule":"text","kind":"cover-page","find":"fMftVy bafM;k","caseSensitive":true}]}]$j$::jsonb
  from public.word_efficiency_questions q, public.word_efficiency_tests t
 where r.question_id = q.id and q.version_id = t.current_version_id and q.question_number = 8
   and t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 24'
   and r.additional_criteria = $j$[{"find":"डिजिटल इंडिया","kind":"cover-page","rule":"text"}]$j$::jsonb;

do $$ begin
  if not exists (select 1 from public.word_efficiency_grading_rules r join public.word_efficiency_questions q on q.id = r.question_id
                   join public.word_efficiency_tests t on t.current_version_id = q.version_id
                  where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 24' and q.question_number = 8
                    and r.additional_criteria::text like '%fMftVy bafM;k%') then
    raise exception 'Hindi Test 24 Q8 rule not updated (was it changed since 15 Dec 2026?)';
  end if;
end $$;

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
      join public.word_efficiency_tests t on t.id = x.test_id
      left join public.profiles p on p.id = x.student_id
     where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 24'
       and x.status = 'completed' and x.final_document_snapshot is not null
  loop
    for s in select q.id, q.question_id, q.question_number, q.awarded_marks, q.maximum_marks, q.teacher_comment
               from public.word_efficiency_question_scores q
              where q.attempt_id = a.id and q.question_number = 8 and q.graded_by is null
                and q.awarded_marks < q.maximum_marks - 0.005 loop
      got := (public.word_efficiency_score_question(a.doc, a.version_id, s.question_id, s.maximum_marks, a.model)).awarded;
      continue when got is null or got <= s.awarded_marks + 0.005;
      update public.word_efficiency_question_scores
         set awarded_marks = got, grading_status = 'graded', updated_at = now(),
             teacher_comment = case
               when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
               when got >= maximum_marks - 0.005 then 'Full marks: the required change was found in your document. (Re-marked)'
               else 'Part marks: some of the required changes were found in your document. (Re-marked)' end
       where id = s.id;
      insert into public.word_efficiency_grade_changes (attempt_id, question_id, old_awarded, new_awarded, source, reason)
        values (a.id, s.question_id, s.awarded_marks, got, 'regrade', 'Hindi Test 24 Q8: Kruti Dev title accepted (15 Dec 2026)');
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
    update remarked r set total = v_total where r.attempt_id = a.id and r.total is null;
  end loop;
end $$;

select student, string_agg('Q' || question || ' ' || old_marks || '->' || new_marks, ', ' order by question) raised, max(total) new_total
  from remarked group by student;

commit;

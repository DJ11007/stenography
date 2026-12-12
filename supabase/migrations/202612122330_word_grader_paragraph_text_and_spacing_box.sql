-- Word grading, two fixes found on Live Exam 27 (12 Dec 2026). The grader fix applies to every Word test from now
-- on. Past marks are changed for Live Exam 27's Word section only (owner: fix for the future, not all old tests).
--
-- 1. "Words" checks that carry the paragraph's text (e.g. Q4 "change case to UPPER CASE + align right") compared
--    each RUN's text with the whole paragraph's text. A paragraph split into pieces (Monika: the words, then the
--    trailing spaces in a piece of their own) could never match, even with the text exactly right. The text is now
--    compared on the whole paragraph (spaces at the ends and doubled spaces ignored); the other formats are still
--    checked on every piece.
-- 2. Font > Advanced > Spacing "By" box: choosing Expanded/Condensed fills in 1 pt; typing 1.15 after it without
--    clearing ("1 pt1.15") could not be read and the box quietly went back to 1 pt (Monika, Q13 Expanded 1.15).
--    The editor now takes the typed number (website fix, same commit). Answers saved at exactly the default
--    1 pt (same direction) where another value was asked get the marks.
--
-- Live Exam 27 re-mark is raise-only: a teacher's own mark (graded_by) is left alone; old marks are backed up in
-- zz_word_grader_fix_1212_backup and every change is logged in word_efficiency_grade_changes.
-- Dry run (12 Dec, rolled back): Live Exam 27 Word: only Monika Hathiwal, Q4 0 -> 1.66 and Q13 0 -> 1.66 (21.68 -> 25.00).
begin;

-- Re-mark past answers.
create table if not exists public.zz_word_grader_fix_1212_backup (
  question_score_id uuid primary key, attempt_id uuid, old_awarded numeric, old_comment text, backed_up_at timestamptz default now());
alter table public.zz_word_grader_fix_1212_backup enable row level security;

create temporary table cand on commit drop as
  select q.id score_id, q.attempt_id, q.question_id, q.question_number, q.awarded_marks, q.maximum_marks, q.teacher_comment,
         x.version_id, x.final_document_snapshot doc, v.model_answer_snapshot model, x.result,
         coalesce(p.full_name, x.student_id::text) student, coalesce(t.title, '?') test,
         null::numeric base, null::numeric fixed_text, null::numeric fixed_box
    from public.word_efficiency_question_scores q
    join public.word_efficiency_attempts x on x.id = q.attempt_id
    join public.word_efficiency_versions v on v.id = x.version_id
    left join public.word_efficiency_tests t on t.id = v.test_id
    left join public.profiles p on p.id = x.student_id
   where q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005 and x.final_document_snapshot is not null
     and x.id in (select l.attempt_id from public.live_exam_section_attempts l join public.live_exam_sections s on s.id = l.section_id
                   where s.exam_id = '7a83bd68-928c-4f96-9581-017928a74537' and s.seq = 3)   -- Live Exam 27, Word
     and exists (select 1 from public.word_efficiency_grading_rules r
                  where r.question_id = q.question_id and r.version_id = x.version_id
                    and (r.additional_criteria::text like '%"text"%' or r.additional_criteria::text like '%charSpacing%'));

-- What the grader gives today, before the fix: only a rise caused by this fix counts (older grader changes
-- are not applied to past marks).
update cand set base = (public.word_efficiency_score_question(doc, version_id, question_id, maximum_marks, model)).awarded;

-- Grader: text compared on the whole paragraph.
do $patch$
declare def text; before text;
begin
  def := pg_get_functiondef('public.word_efficiency_rule_criterion_matches(jsonb,jsonb)'::regprocedure);
  before := def;
  -- chr(13) is taken out of the search text so the patch works whatever line endings this file was saved with.
  def := replace(def,
replace($o$  if rule_kind='words' then
   masked:=joined;
$o$,chr(13),''),
replace($n$  if rule_kind='words' then
   -- The paragraph's text is judged on the whole paragraph, not on each piece of it (Live Exam 27 Q4, 12 Dec 2026).
   if jsonb_typeof(criterion->'props')='object' and criterion->'props' ? 'text' then
    cur_text:=btrim(regexp_replace(joined,'\s+',' ','g'));
    sub:=criterion->'props'->'text';
    if jsonb_typeof(sub)='array' then
     select coalesce(jsonb_agg(case when jsonb_typeof(spec_item.value)='string' then to_jsonb(btrim(regexp_replace(replace(spec_item.value#>>'{}',chr(160),' '),'\s+',' ','g'))) else spec_item.value end),'[]'::jsonb) into sub from jsonb_array_elements(sub) as spec_item(value);
    elsif jsonb_typeof(sub)='string' then
     sub:=to_jsonb(btrim(regexp_replace(replace(sub#>>'{}',chr(160),' '),'\s+',' ','g')));
    end if;
    if not public.word_efficiency_prop_matches(to_jsonb(cur_text),sub) then return false;end if;
   end if;
   masked:=joined;
$n$,chr(13),''));
  if def = before then raise exception 'grader patch 1 did not apply'; end if;
  before := def;
  def := replace(def,
    $s$if piece ~ '[[:alnum:]]' and not public.word_efficiency_props_match(run,criterion->'props') then return false;end if;$s$,
    $s$if piece ~ '[[:alnum:]]' and not public.word_efficiency_props_match(run,case when jsonb_typeof(criterion->'props')='object' then (criterion->'props')-'text' else criterion->'props' end) then return false;end if;$s$);
  if def = before then raise exception 'grader patch 2 did not apply'; end if;
  execute def;
end
$patch$;

update cand set fixed_text = (public.word_efficiency_score_question(doc, version_id, question_id, maximum_marks, model)).awarded;

-- The Spacing By box trap: for this scoring only, also accept the 1 pt the box fills in (same direction).
create temporary table rules_saved on commit drop as
  select r.id, r.additional_criteria from public.word_efficiency_grading_rules r
   where r.additional_criteria::text like '%charSpacing%'
     and exists (select 1 from cand c where c.question_id = r.question_id and c.version_id = r.version_id);
update public.word_efficiency_grading_rules r
   set additional_criteria = (
     select jsonb_agg(case
       when c.value->>'rule' = 'words' and jsonb_typeof(c.value->'props'->'charSpacing') = 'array'
        and jsonb_array_length(c.value->'props'->'charSpacing') > 0
        and jsonb_typeof(c.value->'props'->'charSpacing'->0) = 'number'
        and not exists (select 1 from jsonb_array_elements(c.value->'props'->'charSpacing') s where jsonb_typeof(s.value) = 'number' and abs((s.value#>>'{}')::numeric) = 1)
       then jsonb_set(c.value, '{props,charSpacing}', (c.value->'props'->'charSpacing') || to_jsonb(sign((c.value->'props'->'charSpacing'->>0)::numeric)::int))
       else c.value end order by c.ord)
     from jsonb_array_elements(r.additional_criteria) with ordinality c(value, ord))
 where r.id in (select id from rules_saved);
update cand set fixed_box = (public.word_efficiency_score_question(doc, version_id, question_id, maximum_marks, model)).awarded
 where exists (select 1 from rules_saved s join public.word_efficiency_grading_rules r on r.id = s.id
                where r.question_id = cand.question_id and r.version_id = cand.version_id);
update public.word_efficiency_grading_rules r set additional_criteria = s.additional_criteria from rules_saved s where r.id = s.id;

create temporary table remarked (test text, student text, question integer, old_marks numeric, new_marks numeric, why text) on commit drop;

do $$
declare c record; new_mark numeric; v_total numeric; maximum numeric; passing numeric; why text;
begin
  for c in select * from cand where greatest(coalesce(fixed_text, 0), coalesce(fixed_box, 0)) > greatest(awarded_marks, base) + 0.005 order by attempt_id, question_number loop
    new_mark := least(c.maximum_marks, greatest(coalesce(c.fixed_text, 0), coalesce(c.fixed_box, 0)));
    why := case when coalesce(c.fixed_text, 0) > greatest(c.awarded_marks, c.base) + 0.005 then 'paragraph text judged as a whole' else 'Spacing By box kept 1 pt' end;
    insert into public.zz_word_grader_fix_1212_backup (question_score_id, attempt_id, old_awarded, old_comment)
      values (c.score_id, c.attempt_id, c.awarded_marks, c.teacher_comment) on conflict (question_score_id) do nothing;
    update public.word_efficiency_question_scores
       set awarded_marks = new_mark, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
             when new_mark >= maximum_marks - 0.005 then 'Full marks: re-marked after a grading fix (' || why || ').'
             else 'Part marks: re-marked after a grading fix (' || why || ').' end
     where id = c.score_id;
    insert into public.word_efficiency_grade_changes (attempt_id, question_id, old_awarded, new_awarded, source, reason)
      values (c.attempt_id, c.question_id, c.awarded_marks, new_mark, 'regrade', 'Grading fix 12 Dec 2026: ' || why);
    insert into remarked values (c.test, c.student, c.question_number, c.awarded_marks, new_mark, why);
  end loop;

  for c in select distinct r.attempt_id, x.result from cand r join public.word_efficiency_attempts x on x.id = r.attempt_id
            where greatest(coalesce(r.fixed_text, 0), coalesce(r.fixed_box, 0)) > greatest(r.awarded_marks, r.base) + 0.005 loop
    select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = c.attempt_id;
    maximum := coalesce(nullif(c.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(c.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = c.attempt_id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = c.attempt_id;
  end loop;
end $$;

select test, student, question, old_marks || ' -> ' || new_marks as marks, why from remarked order by test, student, question;

commit;

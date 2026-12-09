-- Excel marking: a correct formula earns the marks even when the values it uses are wrong (owner, 9 Dec 2026:
-- "if student used right formula but because of earlier values, values are going wrong then student should get marks").
-- The 5 Dec rule (migration 202612050100, "formulaRegex") did this for two questions of one paper only; this makes it
-- general for every Excel test that has a model answer.
--
-- Example, RSMSSB LDC Live Exam 24 (Excel "Admission" paper), lokesh kharol:
--   Q10 =SUM(h2:h151) is the right formula, but his Concession column H (Q2) was wrong, so the total was wrong -> 0.
--   Q3  =IF(F2="Yes",24000,0) in all 150 rows is right, but he had changed some given Hostel cells (F10, F11, ...) from
--       "No" to "Yes", so some results differed from the answer key -> 0.
--
-- 1) excel_efficiency_rule_passes: a "value" check that fails still passes when the student's formula in that cell is
--    the same as the model answer's formula in the same cell (capital/small letters, spaces and $ ignored). Cells whose
--    model answer has no formula are judged by value only, exactly as before. Everything else is unchanged.
-- 2) Live Exam 24's Excel attempts are re-marked: marks only go up, a teacher's own mark is left alone, the "No marks"
--    note is replaced, and the attempt total and the live exam section marks follow. Old marks are kept in
--    zz_excel_follow_through_backup. Other, older exams are NOT re-marked (owner's rule: no regrade unless asked).
-- (Desktop app: port the same check into src/lib/excel-efficiency-grading.ts with the next app update.)
begin;

create or replace function public.excel_efficiency_formula_key(p_formula text)
 returns text
 language sql
 immutable
 set search_path to 'pg_catalog', 'public'
as $$ select nullif(upper(regexp_replace(coalesce(p_formula, ''), '[[:space:]$]', '', 'g')), '') $$;

create or replace function public.excel_efficiency_rule_passes(p_doc jsonb, r excel_efficiency_grading_rules)
 returns boolean
 language plpgsql
 stable
 set search_path to 'pg_catalog', 'public'
as $function$
declare item jsonb; model_cells jsonb; model_key text; own_key text;
begin
  if p_doc is null then return false; end if;
  if r.expected_operation = 'rule-criteria' then
    if jsonb_array_length(coalesce(r.additional_criteria, '[]'::jsonb)) = 0 then return false; end if;
    for item in select value from jsonb_array_elements(r.additional_criteria) loop
      if coalesce(public.excel_efficiency_criterion_matches(p_doc, item), false) then continue; end if;
      -- Follow-through (9 Dec 2026): the model answer's own formula in this cell earns the check, whatever values the
      -- earlier columns gave.
      if item->>'rule' = 'value' and item ? 'cell' then
        if model_cells is null then
          select coalesce(v.model_answer_snapshot->'cells', '{}'::jsonb) into model_cells from public.excel_efficiency_versions v where v.id = r.version_id;
          model_cells := coalesce(model_cells, '{}'::jsonb);
        end if;
        model_key := public.excel_efficiency_formula_key(model_cells #>> array[upper(item->>'cell'), 'formula']);
        own_key := public.excel_efficiency_formula_key(p_doc #>> array['cells', upper(item->>'cell'), 'formula']);
        if model_key is not null and model_key like '=%' and own_key = model_key then continue; end if;
      end if;
      return false;
    end loop;
    return true;
  end if;
  return coalesce(public.evaluate_excel_grading_rule(p_doc, r.exact_target, r.expected_operation, r.expected_value, r.allocated_marks, r.partial_marks), 0) >= r.allocated_marks - 0.005;
end $function$;

create table if not exists public.zz_excel_follow_through_backup (
  question_score_id uuid primary key, attempt_id uuid not null, question_number integer, old_awarded numeric,
  old_comment text, backed_up_at timestamptz not null default now());
alter table public.zz_excel_follow_through_backup enable row level security;

create temporary table remarked (student text, question integer, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare
  v_exam constant uuid := 'a49ece64-5b74-4657-921b-d45bbb16d437'; -- RSMSSB LDC Live Exam 24
  a record; s record; got numeric; changed boolean; v_total numeric; maximum numeric; passing numeric;
begin
  for a in select x.id, x.version_id, x.final_document_snapshot doc, x.result, coalesce(p.full_name, x.student_id::text) name
             from public.live_exam_section_attempts sa
             join public.live_exam_sections sec on sec.id = sa.section_id and sec.kind = 'excel'
             join public.excel_efficiency_attempts x on x.id = sa.attempt_id
             left join public.profiles p on p.id = x.student_id
            where sa.exam_id = v_exam and x.status in ('submitted', 'completed') and x.final_document_snapshot is not null loop
    changed := false;
    for s in select q.id, q.question_id, q.question_number, q.awarded_marks, q.maximum_marks, q.teacher_comment
               from public.excel_efficiency_question_scores q
              where q.attempt_id = a.id and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005 loop
      got := public.excel_efficiency_score_question(a.doc, a.version_id, s.question_id, s.maximum_marks);
      continue when got is null or got <= s.awarded_marks;
      insert into public.zz_excel_follow_through_backup (question_score_id, attempt_id, question_number, old_awarded, old_comment)
        values (s.id, a.id, s.question_number, s.awarded_marks, s.teacher_comment) on conflict (question_score_id) do nothing;
      update public.excel_efficiency_question_scores
         set awarded_marks = got, grading_status = 'graded', updated_at = now(),
             teacher_comment = case
               when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
               when got >= maximum_marks - 0.005 then 'Full marks: the right formula was found in your sheet. (Re-marked)'
               else 'Part marks: some of the required changes were found in your sheet. (Re-marked)' end
       where id = s.id;
      insert into remarked values (a.name, s.question_number, s.awarded_marks, got, null);
      changed := true;
    end loop;
    continue when not changed;
    select coalesce(sum(awarded_marks), 0) into v_total from public.excel_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.excel_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.id;
    update remarked r set total = v_total where r.student = a.name and r.total is null;
  end loop;
end $$;

select student, question, old_marks, new_marks, total from remarked order by student, question;

commit;

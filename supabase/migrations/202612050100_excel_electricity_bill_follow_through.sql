-- English Excel "electricity bill" paper (RSMSSB LDC Live Exams 18 and 19, 4-5 Dec 2026), Q4 Energy Charge = Units x Rate
-- and Q6 Total Bill = Energy Charge + Fixed Charge. Vishal (Live Exam 19) wrote the right Total Bill formula =I2+J2 in
-- every row, but his own Q5 mistake (0 instead of 100 for Rural) made the totals of the Rural rows wrong, so Q6 also gave 0.
-- Owner's decision (5 Dec): a correct formula gets the marks even when an earlier column it uses is wrong.
--
-- 1) A "value" check may now carry "formulaRegex": the cell passes when its formula (upper case, spaces and $ removed)
--    matches it, whatever value the earlier columns gave. Everything else in the function is unchanged.
-- 2) This paper's Q4 and Q6 checks get a formulaRegex for their own row (G*H / I+J, also PRODUCT / SUM forms).
-- 3) Live-exam attempts of this test are re-marked for Q4 and Q6: marks only go up, a teacher's own mark is left alone,
--    the "No marks" note is replaced, and the attempt total and the live exam section marks follow. Safe to run again.
-- (Desktop app: copy the formulaRegex check into src/lib/excel-efficiency-grading.ts with the next app update.)
begin;

create or replace function public.excel_efficiency_criterion_matches(p_doc jsonb, p_c jsonb)
 returns boolean
 language plpgsql
 immutable
 set search_path to 'pg_catalog', 'public'
as $function$
declare kind text := p_c->>'rule'; ref text; cell jsonb; prop record; item jsonb; actual jsonb; source jsonb; keys text[]; k text; first boolean;
 sheet jsonb := coalesce(p_doc->'sheet', '{}'::jsonb); merges jsonb := coalesce(p_doc->'merges', '[]'::jsonb);
begin
 if kind = 'anyOf' then
  for item in select value from jsonb_array_elements(coalesce(p_c->'criteria','[]'::jsonb)) loop if public.excel_efficiency_criterion_matches(p_doc, item) then return true; end if; end loop;
  return false;
 elsif kind = 'allOf' then
  for item in select value from jsonb_array_elements(coalesce(p_c->'criteria','[]'::jsonb)) loop if not public.excel_efficiency_criterion_matches(p_doc, item) then return false; end if; end loop;
  return true;
 elsif kind = 'cells' then
  first := true;
  for ref in select public.excel_efficiency_range_cells(p_c->>'range') loop
   cell := coalesce(p_doc #> array['cells', ref], '{}'::jsonb);
   for prop in select key, value from jsonb_each(coalesce(p_c->'props','{}'::jsonb)) loop
    if not public.excel_efficiency_prop_matches(public.excel_efficiency_cell_prop(cell, prop.key), prop.value) then return false; end if;
   end loop;
   if coalesce((p_c->>'anchor')::boolean, false) then return true; end if;
   first := false;
  end loop;
  return not first;
 elsif kind = 'merged' then
  for item in select value from jsonb_array_elements(coalesce(p_c->'ranges','[]'::jsonb)) loop
   if not exists (select 1 from jsonb_array_elements_text(merges) m where upper(m) = upper(item#>>'{}')) then return false; end if;
  end loop;
  return true;
 elsif kind = 'value' then
  cell := coalesce(p_doc #> array['cells', upper(p_c->>'cell')], '{}'::jsonb);
  if (p_c->>'formula') = 'true' and coalesce(cell->>'formula', '') = '' then return false; end if; -- a check marked formula:true needs a formula (29 Nov 2026); otherwise the answer is judged by its value
  -- The right formula earns the marks even when an earlier column it uses is wrong (5 Dec 2026).
  if p_c ? 'formulaRegex' and upper(regexp_replace(coalesce(cell->>'formula', ''), '[[:space:]$]', '', 'g')) ~ (p_c->>'formulaRegex') then return true; end if;
  actual := cell->'value';
  if jsonb_typeof(actual) = 'string' and actual#>>'{}' ~ '^\s*-?[0-9]+(\.[0-9]+)?\s*$' then actual := to_jsonb((actual#>>'{}')::numeric); end if;
  if coalesce((p_c->>'caseSensitive')::boolean, false) then
   return jsonb_typeof(actual) = 'string' and exists (select 1 from jsonb_array_elements(case when jsonb_typeof(p_c->'equals') = 'array' then p_c->'equals' else jsonb_build_array(p_c->'equals') end) e where e #>> '{}' = actual #>> '{}');
  end if;
  return public.excel_efficiency_prop_matches(actual, p_c->'equals');
 elsif kind = 'sheet' then
  actual := sheet #> string_to_array(p_c->>'path', '.');
  if actual is null then actual := case p_c->>'path' when 'gridlines' then 'true' when 'headings' then 'true' when 'orientation' then '"portrait"' when 'paperSize' then '"Letter"' when 'name' then '"Sheet1"' when 'protected' then 'false' else 'null' end::jsonb; end if;
  if p_c ? 'equals' then return public.excel_efficiency_prop_matches(actual, p_c->'equals'); end if;
  if p_c ? 'in' then return public.excel_efficiency_prop_matches(case when jsonb_typeof(actual) = 'string' then to_jsonb(replace(actual#>>'{}','$','')) else actual end, p_c->'in'); end if;
  if p_c ? 'includesAll' then return jsonb_typeof(actual) = 'array' and jsonb_typeof(p_c->'includesAll') = 'array' and actual @> (p_c->'includesAll'); end if;
  if p_c ? 'includes' then return jsonb_typeof(actual) = 'array' and actual @> jsonb_build_array(p_c->'includes'); end if;
  if p_c ? 'contains' then return jsonb_typeof(actual) = 'string' and position(lower(p_c->>'contains') in lower(actual#>>'{}')) > 0; end if;
  return false;
 elsif kind = 'sameFormat' then
  source := coalesce(p_doc #> array['cells', upper(p_c->>'source')], '{}'::jsonb);
  keys := coalesce((select array_agg(value) from jsonb_array_elements_text(p_c->'keys')), array['bold','italic','underline','fontColor','fillColor','fontSize','fontFamily','border','align','vAlign']);
  for item in select value from jsonb_array_elements(coalesce(p_c->'targets','[]'::jsonb)) loop
   cell := coalesce(p_doc #> array['cells', upper(item#>>'{}')], '{}'::jsonb);
   foreach k in array keys loop
    if public.excel_efficiency_cell_prop(cell, k) is distinct from public.excel_efficiency_cell_prop(source, k) then return false; end if;
   end loop;
  end loop;
  return true;
 end if;
 return false;
end $function$;

-- Q4 (6338b90a…) Energy Charge: =G2*H2, =H2*G2, =PRODUCT(G2,H2), =PRODUCT(G2:H2).
update public.excel_efficiency_grading_rules g
   set additional_criteria = (
     select jsonb_agg(case when c->>'rule' = 'value' and c ? 'cell'
                           then c || jsonb_build_object('formulaRegex', format('^=(G%1$s\*H%1$s|H%1$s\*G%1$s|PRODUCT\(G%1$s[,:]H%1$s\)|PRODUCT\(H%1$s,G%1$s\))$', substring(c->>'cell' from '[0-9]+')))
                           else c end order by o)
       from jsonb_array_elements(g.additional_criteria) with ordinality t(c, o))
 where g.question_id = '6338b90a-c6aa-425a-9b35-fbcc2c390ee9' and jsonb_typeof(g.additional_criteria) = 'array';

-- Q6 (ce7cb5c2…) Total Bill: =I2+J2, =J2+I2, =SUM(I2:J2), =SUM(I2,J2), =SUM(J2,I2).
update public.excel_efficiency_grading_rules g
   set additional_criteria = (
     select jsonb_agg(case when c->>'rule' = 'value' and c ? 'cell'
                           then c || jsonb_build_object('formulaRegex', format('^=(I%1$s\+J%1$s|J%1$s\+I%1$s|SUM\(I%1$s[,:]J%1$s\)|SUM\(J%1$s,I%1$s\))$', substring(c->>'cell' from '[0-9]+')))
                           else c end order by o)
       from jsonb_array_elements(g.additional_criteria) with ordinality t(c, o))
 where g.question_id = 'ce7cb5c2-16ee-4648-a314-4e1f1e6c01e6' and jsonb_typeof(g.additional_criteria) = 'array';

create temporary table remarked (student text, question integer, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare
  v_test constant uuid := '46c3b65a-6d38-4af7-9f25-367ab2ef1c2d';
  a record; s record; got numeric; changed boolean; v_total numeric; maximum numeric; passing numeric;
begin
  for a in select x.id, x.version_id, x.final_document_snapshot doc, x.result, coalesce(p.full_name, x.student_id::text) name
             from public.excel_efficiency_attempts x left join public.profiles p on p.id = x.student_id
            where x.test_id = v_test and x.status in ('submitted', 'completed') and x.final_document_snapshot is not null
              and exists (select 1 from public.live_exam_section_attempts sa where sa.attempt_id = x.id) loop
    changed := false;
    for s in select q.id, q.question_id, q.question_number, q.awarded_marks, q.maximum_marks from public.excel_efficiency_question_scores q
              where q.attempt_id = a.id and q.question_id in ('6338b90a-c6aa-425a-9b35-fbcc2c390ee9', 'ce7cb5c2-16ee-4648-a314-4e1f1e6c01e6')
                and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005 loop
      got := public.excel_efficiency_score_question(a.doc, a.version_id, s.question_id, s.maximum_marks);
      continue when got is null or got <= s.awarded_marks;
      update public.excel_efficiency_question_scores
         set awarded_marks = got, grading_status = 'graded', updated_at = now(),
             teacher_comment = case when got >= maximum_marks - 0.005
                                    then 'Full marks: the required change was found in your sheet. (Re-marked)'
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

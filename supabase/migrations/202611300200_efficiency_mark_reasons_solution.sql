-- "Why marks were cut" now also gives each lost question's own solution steps (the question's "solution" text, the
-- same as on the Paper solution page) as "How to do it" under the reasons -- owner's request, 30 Nov 2026. Same
-- visibility as before: the student after the live window, an AAL2 admin always. Read-only. Safe to run again.
begin;

create or replace function public.word_efficiency_mark_reasons(p_attempt_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public'
as $$
declare a record; q record; r record; c jsonb; doc jsonb; words_doc jsonb; checks jsonb; out jsonb := '[]'::jsonb; passed boolean;
begin
  if not public.efficiency_reasons_visible('word', p_attempt_id) then return null; end if;
  select w.version_id, w.final_document_snapshot into a from public.word_efficiency_attempts w where w.id = p_attempt_id;
  doc := a.final_document_snapshot;
  if doc is null then return '[]'::jsonb; end if;
  begin words_doc := public.word_efficiency_merge_word_runs(doc); exception when others then words_doc := doc; end;
  for q in select x.id, x.question_number, x.solution, s.awarded_marks, s.maximum_marks
             from public.word_efficiency_questions x join public.word_efficiency_question_scores s on s.question_id = x.id and s.attempt_id = p_attempt_id
            where x.version_id = a.version_id and s.awarded_marks < s.maximum_marks - 0.005 order by x.question_number loop
    checks := '[]'::jsonb;
    for r in select g.additional_criteria from public.word_efficiency_grading_rules g where g.question_id = q.id and g.version_id = a.version_id and jsonb_typeof(g.additional_criteria) = 'array' order by g.part_label nulls first, g.created_at loop
      for c in select value from jsonb_array_elements(r.additional_criteria) loop
        begin
          passed := coalesce(public.word_efficiency_criterion_matches(doc, c), false) or coalesce(public.word_efficiency_criterion_matches(words_doc, c), false);
          checks := checks || jsonb_build_object('criterion', c, 'passed', passed, 'actual', public.word_efficiency_criterion_actual(words_doc, c));
        exception when others then
          checks := checks || jsonb_build_object('criterion', c, 'passed', null, 'actual', null);
        end;
      end loop;
    end loop;
    out := out || jsonb_build_object('number', q.question_number, 'awarded', q.awarded_marks, 'maximum', q.maximum_marks, 'checks', checks, 'solution', nullif(btrim(coalesce(q.solution, '')), ''));
  end loop;
  return out;
end;
$$;

create or replace function public.excel_efficiency_mark_reasons(p_attempt_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public'
as $$
declare a record; q record; r record; c jsonb; doc jsonb; checks jsonb; out jsonb := '[]'::jsonb; passed boolean;
begin
  if not public.efficiency_reasons_visible('excel', p_attempt_id) then return null; end if;
  select x.version_id, x.final_document_snapshot into a from public.excel_efficiency_attempts x where x.id = p_attempt_id;
  doc := a.final_document_snapshot;
  if doc is null then return '[]'::jsonb; end if;
  for q in select x.id, x.question_number, x.solution, s.awarded_marks, s.maximum_marks
             from public.excel_efficiency_questions x join public.excel_efficiency_question_scores s on s.question_id = x.id and s.attempt_id = p_attempt_id
            where x.version_id = a.version_id and s.awarded_marks < s.maximum_marks - 0.005 order by x.question_number loop
    checks := '[]'::jsonb;
    for r in select g.additional_criteria from public.excel_efficiency_grading_rules g where g.question_id = q.id and g.version_id = a.version_id and jsonb_typeof(g.additional_criteria) = 'array' order by g.part_label nulls first loop
      for c in select value from jsonb_array_elements(r.additional_criteria) loop
        begin
          passed := coalesce(public.excel_efficiency_criterion_matches(doc, c), false);
          checks := checks || jsonb_build_object('criterion', c, 'passed', passed, 'actual', public.excel_efficiency_criterion_actual(doc, c));
        exception when others then
          checks := checks || jsonb_build_object('criterion', c, 'passed', null, 'actual', null);
        end;
      end loop;
    end loop;
    out := out || jsonb_build_object('number', q.question_number, 'awarded', q.awarded_marks, 'maximum', q.maximum_marks, 'checks', checks, 'solution', nullif(btrim(coalesce(q.solution, '')), ''));
  end loop;
  return out;
end;
$$;

commit;

-- "Why marks were cut" on Word / Excel Efficiency results (owner's request, 30 Nov 2026: students could not see where
-- their live-exam marks were lost). For every question that lost marks, each check of its marking rule is listed with
-- whether the student's paper passes it and what the paper actually has there (font, italic, margins, the number of
-- "rain" left, a cell's value / formula, the chart type ...). The website turns this into plain sentences.
--
-- Who sees it: the student, for their own attempt, once the result is published and neither the test's live window
-- nor a live exam that uses this attempt is still running (so early finishers cannot pass on answers) -- the same
-- moment the paper solution opens; an AAL2 admin always. Read-only: no mark changes.
begin;

-- What a Word document actually has for one check (criterion) of a marking rule.
create or replace function public.word_efficiency_criterion_actual(p_doc jsonb, c jsonb)
returns jsonb
language plpgsql
stable
set search_path to 'pg_catalog', 'public'
as $$
declare
  kind text := c->>'rule'; ranked text; block jsonb; run jsonb; props jsonb := '{}'::jsonb; k text; vals jsonb;
  joined text; folded text; needle text; pos integer; found integer; total integer := 0; any_block boolean := false;
  run_start integer; run_len integer; sub jsonb; subs jsonb := '[]'::jsonb; rows_value jsonb;
begin
  if p_doc is null or c is null then return null; end if;
  if kind in ('anyOf', 'allOf') then
    for sub in select value from jsonb_array_elements(case when jsonb_typeof(c->'criteria') = 'array' then c->'criteria' else '[]'::jsonb end) loop
      subs := subs || jsonb_build_object('passed', coalesce(public.word_efficiency_criterion_matches(p_doc, sub), false), 'actual', public.word_efficiency_criterion_actual(p_doc, sub));
    end loop;
    return jsonb_build_object('options', subs);
  end if;
  if kind is null then
    -- Older checks: a target path and the expected value.
    ranked := c->>'target';
    if c ? 'kind' and c ? 'place' then ranked := public.word_efficiency_kind_rank_target(p_doc, ranked, c->>'kind', (c->>'place')::integer);
    else ranked := public.word_efficiency_content_rank_target(p_doc, ranked); end if;
    return jsonb_build_object('value', case when ranked is null then null else public.word_efficiency_grading_target_value(p_doc, ranked) end, 'found', ranked is not null);
  end if;
  if kind = 'value' then
    ranked := c->>'target';
    if c ? 'kind' and c ? 'place' then ranked := public.word_efficiency_kind_rank_target(p_doc, ranked, c->>'kind', (c->>'place')::integer); end if;
    return jsonb_build_object('value', case when ranked is null then null else public.word_efficiency_grading_target_value(p_doc, ranked) end, 'found', ranked is not null);
  end if;
  if kind = 'table' then
    select t into block from public.word_efficiency_rule_blocks(p_doc, 'table', coalesce((c->>'place')::integer, 0)) as t limit 1;
    if block is null then return jsonb_build_object('found', false); end if;
    rows_value := block->'attrs'->'rows';
    return jsonb_build_object('found', true,
      'rows', case when jsonb_typeof(rows_value) = 'array' then jsonb_array_length(rows_value) end,
      'columns', case when jsonb_typeof(rows_value->0) = 'array' then jsonb_array_length(rows_value->0) end,
      'header', case when jsonb_typeof(rows_value->0) = 'array' then rows_value->0 end);
  end if;
  if kind = 'list' then
    return jsonb_build_object('items', (select count(*) from jsonb_array_elements(case when jsonb_typeof(p_doc->'blocks') = 'array' then p_doc->'blocks' else '[]'::jsonb end) b
                                         where b->>'type' = 'list-item' and coalesce(b->'attrs'->>'listStyle', '') like 'multilevel-%'));
  end if;
  if kind not in ('words', 'run', 'text') then return null; end if;
  for block in select rule_block from public.word_efficiency_rule_blocks(p_doc, c->>'kind', (c->>'place')::integer) as rule_block loop
    any_block := true;
    if kind in ('words', 'run') then
      -- Every value the checked text has for each property the check asks about (letters only, as the check reads it).
      for run in select value from jsonb_array_elements(case when jsonb_typeof(block->'runs') = 'array' then block->'runs' else '[]'::jsonb end) loop
        continue when coalesce(run->>'text', '') !~ '[[:alnum:]]';
        for k in select jsonb_object_keys(case when jsonb_typeof(c->'props') = 'object' then c->'props' else '{}'::jsonb end) loop
          vals := coalesce(props->k, '[]'::jsonb);
          if not vals @> jsonb_build_array(coalesce(run->k, 'null'::jsonb)) then props := props || jsonb_build_object(k, vals || jsonb_build_array(coalesce(run->k, 'null'::jsonb))); end if;
        end loop;
      end loop;
      continue;
    end if;
    -- text: how many times the word is there, and what the found copies look like.
    select coalesce(string_agg(coalesce(r->>'text', ''), '' order by o), '') into joined from jsonb_array_elements(case when jsonb_typeof(block->'runs') = 'array' then block->'runs' else '[]'::jsonb end) with ordinality x(r, o);
    joined := replace(joined, chr(160), ' ');
    folded := case when coalesce((c->>'caseSensitive')::boolean, false) then joined else lower(joined) end;
    needle := replace(coalesce(c->>'find', ''), chr(160), ' ');
    if not coalesce((c->>'caseSensitive')::boolean, false) then needle := lower(needle); end if;
    continue when needle = '';
    pos := 0;
    loop
      found := strpos(substr(folded, pos + 1), needle);
      exit when found = 0;
      pos := pos + found;
      if coalesce((c->>'wholeWord')::boolean, false) and ((pos > 1 and substr(folded, pos - 1, 1) ~ '[[:alnum:]]') or substr(folded, pos + length(needle), 1) ~ '[[:alnum:]]') then pos := pos + length(needle) - 1; continue; end if;
      total := total + 1;
      if jsonb_typeof(c->'props') = 'object' then
        run_start := 1;
        for run in select r from jsonb_array_elements(block->'runs') with ordinality x(r, o) order by o loop
          run_len := length(replace(coalesce(run->>'text', ''), chr(160), ' '));
          if run_len > 0 and run_start < pos + length(needle) and pos < run_start + run_len then
            for k in select jsonb_object_keys(c->'props') loop
              vals := coalesce(props->k, '[]'::jsonb);
              if not vals @> jsonb_build_array(coalesce(run->k, 'null'::jsonb)) then props := props || jsonb_build_object(k, vals || jsonb_build_array(coalesce(run->k, 'null'::jsonb))); end if;
            end loop;
          end if;
          run_start := run_start + run_len;
        end loop;
      end if;
      pos := pos + length(needle) - 1;
    end loop;
  end loop;
  if kind = 'text' then return jsonb_build_object('found', any_block, 'count', total, 'props', props); end if;
  return jsonb_build_object('found', any_block, 'props', props);
end;
$$;

-- What an Excel sheet actually has for one check of a marking rule.
create or replace function public.excel_efficiency_criterion_actual(p_doc jsonb, c jsonb)
returns jsonb
language plpgsql
stable
set search_path to 'pg_catalog', 'public'
as $$
declare kind text := c->>'rule'; ref text; cell jsonb; prop record; props jsonb; sub jsonb; subs jsonb := '[]'::jsonb; actual jsonb;
begin
  if p_doc is null or c is null then return null; end if;
  if kind in ('anyOf', 'allOf') then
    for sub in select value from jsonb_array_elements(coalesce(c->'criteria', '[]'::jsonb)) loop
      subs := subs || jsonb_build_object('passed', coalesce(public.excel_efficiency_criterion_matches(p_doc, sub), false), 'actual', public.excel_efficiency_criterion_actual(p_doc, sub));
    end loop;
    return jsonb_build_object('options', subs);
  end if;
  if kind = 'cells' then
    -- The first cell of the range that does not have what is asked (or the first cell), with its values.
    for ref in select public.excel_efficiency_range_cells(c->>'range') loop
      cell := coalesce(p_doc #> array['cells', ref], '{}'::jsonb);
      props := '{}'::jsonb;
      for prop in select key, value from jsonb_each(coalesce(c->'props', '{}'::jsonb)) loop
        props := props || jsonb_build_object(prop.key, public.excel_efficiency_cell_prop(cell, prop.key));
        if not public.excel_efficiency_prop_matches(public.excel_efficiency_cell_prop(cell, prop.key), prop.value) then
          return jsonb_build_object('cell', ref, 'props', (select jsonb_object_agg(key, public.excel_efficiency_cell_prop(cell, key)) from jsonb_object_keys(coalesce(c->'props', '{}'::jsonb)) key));
        end if;
      end loop;
      if actual is null then actual := jsonb_build_object('cell', ref, 'props', props); end if;
      exit when coalesce((c->>'anchor')::boolean, false);
    end loop;
    return actual;
  end if;
  if kind = 'merged' then return jsonb_build_object('merges', coalesce(p_doc->'merges', '[]'::jsonb)); end if;
  if kind = 'value' then
    cell := coalesce(p_doc #> array['cells', upper(c->>'cell')], '{}'::jsonb);
    return jsonb_build_object('cell', upper(c->>'cell'), 'value', cell->'value', 'formula', cell->'formula');
  end if;
  if kind = 'sheet' then return jsonb_build_object('value', coalesce(p_doc->'sheet', '{}'::jsonb) #> string_to_array(c->>'path', '.')); end if;
  if kind = 'sameFormat' then return jsonb_build_object('source', c->>'source'); end if;
  return null;
end;
$$;

-- May the caller see the reasons for this attempt now? (student: own attempt, result published, no live window open)
create or replace function public.efficiency_reasons_visible(p_kind text, p_attempt_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path to 'pg_catalog', 'public'
as $$
declare v_student uuid; v_published timestamptz; v_live boolean; v_starts timestamptz; v_ends timestamptz;
begin
  if public.is_aal2_admin() then return true; end if;
  if p_kind = 'word' then
    select a.student_id, a.result_published_at, t.is_live, t.live_starts_at, t.live_ends_at into v_student, v_published, v_live, v_starts, v_ends
      from public.word_efficiency_attempts a join public.word_efficiency_tests t on t.id = a.test_id where a.id = p_attempt_id;
  else
    select a.student_id, a.result_published_at, t.is_live, t.live_starts_at, t.live_ends_at into v_student, v_published, v_live, v_starts, v_ends
      from public.excel_efficiency_attempts a join public.excel_efficiency_tests t on t.id = a.test_id where a.id = p_attempt_id;
  end if;
  if v_student is null or v_student is distinct from auth.uid() or v_published is null then return false; end if;
  if coalesce(v_live, false) and now() >= v_starts and now() < v_ends then return false; end if;
  -- A live exam that used this attempt is still open for others to take.
  if exists (select 1 from public.live_exam_section_attempts sa join public.live_exams e on e.id = sa.exam_id
             where sa.attempt_id = p_attempt_id and now() < coalesce(e.available_until, e.starts_at + interval '1 day')) then return false; end if;
  return true;
end;
$$;

-- Word: [{number, maximum, awarded, checks: [{criterion, passed, actual}]}] for every question that lost marks.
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
  for q in select x.id, x.question_number, s.awarded_marks, s.maximum_marks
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
    out := out || jsonb_build_object('number', q.question_number, 'awarded', q.awarded_marks, 'maximum', q.maximum_marks, 'checks', checks);
  end loop;
  return out;
end;
$$;

-- Excel: the same for an Excel attempt.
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
  for q in select x.id, x.question_number, s.awarded_marks, s.maximum_marks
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
    out := out || jsonb_build_object('number', q.question_number, 'awarded', q.awarded_marks, 'maximum', q.maximum_marks, 'checks', checks);
  end loop;
  return out;
end;
$$;

revoke all on function public.efficiency_reasons_visible(text, uuid) from public, anon;
revoke all on function public.word_efficiency_mark_reasons(uuid) from public, anon;
revoke all on function public.excel_efficiency_mark_reasons(uuid) from public, anon;
grant execute on function public.word_efficiency_mark_reasons(uuid) to authenticated;
grant execute on function public.excel_efficiency_mark_reasons(uuid) to authenticated;

commit;

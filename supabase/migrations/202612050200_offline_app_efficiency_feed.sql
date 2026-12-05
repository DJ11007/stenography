-- B7 (owner, 5 Dec 2026): the desktop app (SCTyping 0.1.34+) downloads new Word / Excel tests and marking fixes by
-- itself, so a fix no longer needs a reinstall on every lab PC. The website route /offline-app/efficiency calls these
-- two functions with the service-role key, only for an app that sends a valid activation key -- they are NOT callable
-- by anon / signed-in users, so the test content stays as private as it is today.
--
-- offline_efficiency_manifest(): one line per published practice test (live-exam tests excluded) with a fingerprint
-- of everything the app marks with (version, instructions, questions, rules, solutions). Snapshots are covered by the
-- version id (a changed working/model document is a new version), so the manifest never reads the big snapshots.
-- offline_efficiency_test(kind, slug): the test in the app's own content format (src/content/*-efficiency-tests.json).

create or replace function public.offline_efficiency_manifest()
returns jsonb
language sql
stable
set search_path = pg_catalog, public
as $$
  with word as (
    select 'word'::text as kind, t.slug, md5(concat_ws('|', v.id::text, v.title, v.language, v.instructions_markdown, v.maximum_marks::text, v.passing_marks::text,
      (select string_agg(concat_ws('~', q.question_number, q.instruction, q.marks, q.section, q.display_order, q.solution,
         (select string_agg(concat_ws('^', g.exact_target, g.expected_operation, g.expected_value::text, g.allocated_marks, g.partial_marks, g.additional_criteria::text, g.part_label), '#' order by g.created_at, g.id)
            from public.word_efficiency_grading_rules g where g.question_id = q.id and g.version_id = v.id)), '@' order by q.display_order, q.question_number)
         from public.word_efficiency_questions q where q.version_id = v.id))) as fp
    from public.word_efficiency_tests t join public.word_efficiency_versions v on v.id = t.current_version_id
    where t.status = 'published' and not coalesce(t.is_live, false)
  ), excel as (
    select 'excel'::text as kind, t.slug, md5(concat_ws('|', v.id::text, v.title, v.language, v.instructions_markdown, v.maximum_marks::text, v.passing_marks::text,
      (select string_agg(concat_ws('~', q.question_number, q.instruction, q.marks, q.section, q.display_order, q.solution,
         (select string_agg(concat_ws('^', g.exact_target, g.expected_operation, g.expected_value::text, g.allocated_marks, g.partial_marks, g.additional_criteria::text, g.part_label), '#' order by g.created_at, g.id)
            from public.excel_efficiency_grading_rules g where g.question_id = q.id and g.version_id = v.id)), '@' order by q.display_order, q.question_number)
         from public.excel_efficiency_questions q where q.version_id = v.id))) as fp
    from public.excel_efficiency_tests t join public.excel_efficiency_versions v on v.id = t.current_version_id
    where t.status = 'published' and not coalesce(t.is_live, false)
  )
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'slug', slug, 'fp', fp) order by kind, slug), '[]'::jsonb)
  from (select * from word union all select * from excel) all_tests;
$$;

create or replace function public.offline_efficiency_test(p_kind text, p_slug text)
returns jsonb
language plpgsql
stable
set search_path = pg_catalog, public
as $$
declare result jsonb;
begin
  if p_kind = 'word' then
    select jsonb_build_object('slug', t.slug, 'title', v.title, 'language', v.language,
      'version', jsonb_build_object('description', v.description, 'instructionsMarkdown', v.instructions_markdown, 'maximumMarks', v.maximum_marks,
        'durationOptions', to_jsonb(v.duration_options), 'passingMarks', v.passing_marks, 'workingMatterSnapshot', v.working_matter_snapshot, 'modelAnswerSnapshot', v.model_answer_snapshot),
      'questions', coalesce((select jsonb_agg(jsonb_build_object('questionNumber', q.question_number, 'instruction', q.instruction, 'marks', q.marks, 'section', q.section, 'displayOrder', q.display_order,
          'rules', coalesce((select jsonb_agg(jsonb_build_object('exactTarget', g.exact_target, 'expectedOperation', g.expected_operation, 'expectedValue', g.expected_value, 'allocatedMarks', g.allocated_marks,
              'partialMarks', g.partial_marks, 'additionalCriteria', g.additional_criteria, 'partLabel', g.part_label) order by g.created_at, g.id)
            from public.word_efficiency_grading_rules g where g.question_id = q.id and g.version_id = v.id), '[]'::jsonb))
          || case when nullif(btrim(coalesce(q.solution, '')), '') is null then '{}'::jsonb else jsonb_build_object('solution', btrim(q.solution)) end
          order by q.display_order, q.question_number)
        from public.word_efficiency_questions q where q.version_id = v.id), '[]'::jsonb))
    into result
    from public.word_efficiency_tests t join public.word_efficiency_versions v on v.id = t.current_version_id
    where t.slug = p_slug and t.status = 'published' and not coalesce(t.is_live, false);
  elsif p_kind = 'excel' then
    select jsonb_build_object('slug', t.slug, 'title', v.title, 'language', v.language,
      'version', jsonb_build_object('description', v.description, 'instructionsMarkdown', v.instructions_markdown, 'maximumMarks', v.maximum_marks,
        'durationOptions', to_jsonb(v.duration_options), 'passingMarks', v.passing_marks, 'workingMatterSnapshot', v.working_matter_snapshot, 'modelAnswerSnapshot', v.model_answer_snapshot),
      'questions', coalesce((select jsonb_agg(jsonb_build_object('questionNumber', q.question_number, 'instruction', q.instruction, 'marks', q.marks, 'section', q.section, 'displayOrder', q.display_order,
          'rules', coalesce((select jsonb_agg(jsonb_build_object('exactTarget', g.exact_target, 'expectedOperation', g.expected_operation, 'expectedValue', g.expected_value, 'allocatedMarks', g.allocated_marks,
              'partialMarks', g.partial_marks, 'additionalCriteria', g.additional_criteria, 'partLabel', g.part_label) order by g.created_at, g.id)
            from public.excel_efficiency_grading_rules g where g.question_id = q.id and g.version_id = v.id), '[]'::jsonb))
          || case when nullif(btrim(coalesce(q.solution, '')), '') is null then '{}'::jsonb else jsonb_build_object('solution', btrim(q.solution)) end
          order by q.display_order, q.question_number)
        from public.excel_efficiency_questions q where q.version_id = v.id), '[]'::jsonb))
    into result
    from public.excel_efficiency_tests t join public.excel_efficiency_versions v on v.id = t.current_version_id
    where t.slug = p_slug and t.status = 'published' and not coalesce(t.is_live, false);
  end if;
  return result;
end;
$$;

revoke all on function public.offline_efficiency_manifest() from public, anon, authenticated;
revoke all on function public.offline_efficiency_test(text, text) from public, anon, authenticated;
grant execute on function public.offline_efficiency_manifest() to service_role;
grant execute on function public.offline_efficiency_test(text, text) to service_role;

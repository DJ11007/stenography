-- Word editor (13 Dec 2026, owner's Word 2013 screenshots): two new paragraph settings are saved with the answer.
--   * HOME > Borders > Horizontal Line + Format Horizontal Line (double-click the line):
--       horizontalLine 'true', ruleWidth '100%' | '6.5in', ruleHeight '3pt', ruleColor 'FF0000' | 'shaded',
--       ruleAlign 'left' | 'center' | 'right'
--   * Borders and Shading > Borders > Options > From text: padding '6pt 10pt' (CSS shorthand, 1-4 pt values)
-- The saved-answer check rejected unknown block attributes, so these are checked here and removed before the rest of
-- the checker chain runs (a new first link, as earlier additions were made). Marking reads them as
-- blocks.N.attrs.<key>. Safe to run again.
do $$
begin
  if to_regprocedure('public.assert_word_efficiency_document_schema_before_horizontal_line(jsonb,jsonb)') is not null then return; end if;
  alter function public.assert_word_efficiency_document_schema(jsonb, jsonb) rename to assert_word_efficiency_document_schema_before_horizontal_line;
end $$;

create or replace function public.assert_word_efficiency_document_schema(document_snapshot jsonb, editor_capabilities jsonb)
returns void language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
declare blocks jsonb := document_snapshot->'blocks'; block jsonb; attrs jsonb; cleaned jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(blocks) = 'array' then
    for block in select value from jsonb_array_elements(blocks) loop
      attrs := block->'attrs';
      if jsonb_typeof(attrs) = 'object' then
        if attrs ? 'horizontalLine' or attrs ? 'ruleWidth' or attrs ? 'ruleHeight' or attrs ? 'ruleColor' or attrs ? 'ruleAlign' then
          if block->>'type' <> 'paragraph' then raise exception 'Invalid horizontal line'; end if;
          if coalesce(attrs->>'horizontalLine', '') <> 'true'
             or coalesce(attrs->>'ruleWidth', '') !~ '^\d{1,3}(\.\d{1,2})?(%|in)$'
             or coalesce(attrs->>'ruleHeight', '') !~ '^\d{1,4}(\.\d{1,2})?pt$'
             or coalesce(attrs->>'ruleColor', '') !~ '^(shaded|[0-9A-F]{6})$'
             or coalesce(attrs->>'ruleAlign', '') not in ('left', 'center', 'right')
          then raise exception 'Invalid horizontal line'; end if;
          attrs := attrs - 'horizontalLine' - 'ruleWidth' - 'ruleHeight' - 'ruleColor' - 'ruleAlign';
        end if;
        if attrs ? 'padding' then
          if jsonb_typeof(attrs->'padding') = 'string' and (attrs->>'padding') !~ '^\d{1,2}(\.\d{1,2})?pt( \d{1,2}(\.\d{1,2})?pt){0,3}$' then raise exception 'Invalid border distance from text'; end if;
          if jsonb_typeof(attrs->'padding') not in ('string', 'null') then raise exception 'Invalid border distance from text'; end if;
          attrs := attrs - 'padding';
        end if;
        block := jsonb_set(block, '{attrs}', attrs);
      end if;
      cleaned := cleaned || jsonb_build_array(block);
    end loop;
    document_snapshot := jsonb_set(document_snapshot, '{blocks}', cleaned);
  end if;
  perform public.assert_word_efficiency_document_schema_before_horizontal_line(document_snapshot, editor_capabilities);
end $function$;

revoke all on function public.assert_word_efficiency_document_schema(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.assert_word_efficiency_document_schema(jsonb, jsonb) to service_role;

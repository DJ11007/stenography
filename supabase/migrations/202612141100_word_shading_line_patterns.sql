-- Word editor (14 Dec 2026): Borders and Shading > Shading > Patterns > Style now has Word 2013's line patterns
-- (Dk / Lt Horizontal, Vertical, Dwn Diagonal, Up Diagonal, Grid, Trellis). A paragraph with one is saved with
--   attrs.shadingPattern 'dkHorizontal:RRGGBB:FILL'   pattern colour, FILL = fill hex or 'none'
-- (attrs.backgroundColor keeps the average shade as before). Shading > Apply to: Text saves the shade on the runs'
-- highlight colour, which the checker already accepts.
-- The saved-answer check rejects unknown block attributes, so this one is checked here and removed before the rest of
-- the checker chain runs (a new first link, as earlier additions were made). Marking reads blocks.N.attrs.shadingPattern.
-- Safe to run again.
do $$
begin
  if to_regprocedure('public.assert_word_efficiency_document_schema_before_shading_pattern(jsonb,jsonb)') is not null then return; end if;
  alter function public.assert_word_efficiency_document_schema(jsonb, jsonb) rename to assert_word_efficiency_document_schema_before_shading_pattern;
end $$;

create or replace function public.assert_word_efficiency_document_schema(document_snapshot jsonb, editor_capabilities jsonb)
returns void language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
declare blocks jsonb := document_snapshot->'blocks'; block jsonb; attrs jsonb; cleaned jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(blocks) = 'array' then
    for block in select value from jsonb_array_elements(blocks) loop
      attrs := block->'attrs';
      if jsonb_typeof(attrs) = 'object' and attrs ? 'shadingPattern' then
        if block->>'type' in ('table', 'image', 'page-break', 'section-break') then raise exception 'Invalid shading pattern'; end if;
        if jsonb_typeof(attrs->'shadingPattern') <> 'null'
           and coalesce(attrs->>'shadingPattern', '') !~ '^(dk|lt)(Horizontal|Vertical|DownDiagonal|UpDiagonal|Grid|Trellis):[0-9A-F]{6}:([0-9A-F]{6}|none)$'
        then raise exception 'Invalid shading pattern'; end if;
        block := jsonb_set(block, '{attrs}', attrs - 'shadingPattern');
      end if;
      cleaned := cleaned || jsonb_build_array(block);
    end loop;
    document_snapshot := jsonb_set(document_snapshot, '{blocks}', cleaned);
  end if;
  perform public.assert_word_efficiency_document_schema_before_shading_pattern(document_snapshot, editor_capabilities);
end $function$;

revoke all on function public.assert_word_efficiency_document_schema(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.assert_word_efficiency_document_schema(jsonb, jsonb) to service_role;

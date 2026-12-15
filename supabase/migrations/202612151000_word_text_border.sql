-- Word editor (15 Dec 2026): Borders and Shading > Borders > Apply to: Text now draws the box round the selected
-- characters only, as Word 2013 does (before, it bordered the whole paragraph). It is saved on the text run:
--   textBorder 'STYLE:PX:RRGGBB' or 'STYLE:PX:RRGGBB:shadow'   STYLE = solid | double | dotted | dashed, PX = 1-19
-- Two checks list the allowed run keys: the saved-answer check (assert_word_efficiency_document_schema) and the
-- attempts trigger's run check (assert_word_efficiency_underline_styles). Each gets a new first link that checks this
-- key and removes it before the old check runs, as 202612132200_word_text_effects did. Marking reads
-- blocks.N.runs.M.textBorder. Safe to run again.
do $$
begin
  if to_regprocedure('public.assert_word_efficiency_document_schema_before_text_border(jsonb,jsonb)') is null then
    alter function public.assert_word_efficiency_document_schema(jsonb, jsonb) rename to assert_word_efficiency_document_schema_before_text_border;
  end if;
  if to_regprocedure('public.assert_word_efficiency_underline_styles_before_text_border(jsonb)') is null then
    alter function public.assert_word_efficiency_underline_styles(jsonb) rename to assert_word_efficiency_underline_styles_before_text_border;
  end if;
end $$;

-- Checks every run's textBorder and returns the document without it.
create or replace function public.word_efficiency_strip_text_border(document_snapshot jsonb)
returns jsonb language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
declare blocks jsonb := document_snapshot->'blocks'; block jsonb; run jsonb; runs jsonb; cleaned jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(blocks) <> 'array' then return document_snapshot; end if;
  for block in select value from jsonb_array_elements(blocks) loop
    if jsonb_typeof(block->'runs') = 'array' then
      runs := '[]'::jsonb;
      for run in select value from jsonb_array_elements(block->'runs') loop
        if jsonb_typeof(run) = 'object' and run ? 'textBorder' then
          if run->'textBorder' <> 'null'::jsonb and (jsonb_typeof(run->'textBorder') <> 'string'
            or (run->>'textBorder') !~ '^(solid|double|dotted|dashed):([1-9]|1[0-9]):[0-9A-F]{6}(:shadow)?$') then
            raise exception 'Invalid text border';
          end if;
          run := run - 'textBorder';
        end if;
        runs := runs || jsonb_build_array(run);
      end loop;
      block := jsonb_set(block, '{runs}', runs);
    end if;
    cleaned := cleaned || jsonb_build_array(block);
  end loop;
  return jsonb_set(document_snapshot, '{blocks}', cleaned);
end $function$;

create or replace function public.assert_word_efficiency_document_schema(document_snapshot jsonb, editor_capabilities jsonb)
returns void language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
begin
  perform public.assert_word_efficiency_document_schema_before_text_border(public.word_efficiency_strip_text_border(document_snapshot), editor_capabilities);
end $function$;

create or replace function public.assert_word_efficiency_underline_styles(document_snapshot jsonb)
returns void language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
begin
  if document_snapshot is null or jsonb_typeof(document_snapshot) <> 'object' then raise exception 'Invalid structured document snapshot'; end if;
  perform public.assert_word_efficiency_underline_styles_before_text_border(public.word_efficiency_strip_text_border(document_snapshot));
end $function$;

revoke all on function public.word_efficiency_strip_text_border(jsonb) from public, anon, authenticated;
revoke all on function public.assert_word_efficiency_document_schema(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.assert_word_efficiency_underline_styles(jsonb) from public, anon, authenticated;
revoke all on function public.assert_word_efficiency_document_schema_before_text_border(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.assert_word_efficiency_underline_styles_before_text_border(jsonb) from public, anon, authenticated;
grant execute on function public.word_efficiency_strip_text_border(jsonb) to service_role;
grant execute on function public.assert_word_efficiency_document_schema(jsonb, jsonb) to service_role;
grant execute on function public.assert_word_efficiency_underline_styles(jsonb) to service_role;

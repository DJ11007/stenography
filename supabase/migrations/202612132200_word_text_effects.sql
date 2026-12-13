-- Word editor (13 Dec 2026, owner's Word 2013 screenshots): Font > Text Effects… opens Format Text Effects, and what
-- is chosen there is saved on the text run (each only when set):
--   textFill        'none' | 'solid:RRGGBB:T' | 'gradient:RRGGBB'
--   textLine        'none' | 'solid:RRGGBB:T:W' | 'gradient:RRGGBB:W'
--   textShadow      'RRGGBB:transparency:size:blur:angle:distance'
--   textReflection  'transparency:size:blur:distance'
--   textGlow        'RRGGBB:size:transparency'
--   text3d          'topBevel:W:H|bottomBevel:W:H|RRGGBB:depth|RRGGBB:contour|material'
-- (The classic Outline and Emboss stay the existing outline/emboss flags.)
-- Two checks list the allowed run keys: the saved-answer check (assert_word_efficiency_document_schema) and the
-- attempts trigger's run check (assert_word_efficiency_underline_styles). Each gets a new first link that checks these
-- keys and removes them before the old check runs. Safe to run again.
do $$
begin
  if to_regprocedure('public.assert_word_efficiency_document_schema_before_text_effects(jsonb,jsonb)') is null then
    alter function public.assert_word_efficiency_document_schema(jsonb, jsonb) rename to assert_word_efficiency_document_schema_before_text_effects;
  end if;
  if to_regprocedure('public.assert_word_efficiency_underline_styles_before_text_effects(jsonb)') is null then
    alter function public.assert_word_efficiency_underline_styles(jsonb) rename to assert_word_efficiency_underline_styles_before_text_effects;
  end if;
end $$;

-- Checks the text-effect keys of every run and returns the document without them.
create or replace function public.word_efficiency_strip_text_effects(document_snapshot jsonb)
returns jsonb language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
declare
  blocks jsonb := document_snapshot->'blocks'; block jsonb; run jsonb; runs jsonb; cleaned jsonb := '[]'::jsonb;
  hex constant text := '[0-9A-F]{6}'; num constant text := '\d{1,3}(\.\d{1,2})?';
  patterns constant jsonb := jsonb_build_object(
    'textFill', '^(none|solid:' || hex || ':' || num || '|gradient:' || hex || ')$',
    'textLine', '^(none|solid:' || hex || ':' || num || ':' || num || '|gradient:' || hex || ':' || num || ')$',
    'textShadow', '^' || hex || ':' || num || ':' || num || ':' || num || ':' || num || ':' || num || '$',
    'textReflection', '^' || num || ':' || num || ':' || num || ':' || num || '$',
    'textGlow', '^' || hex || ':' || num || ':' || num || '$',
    'text3d', '^[a-zA-Z]+:' || num || ':' || num || '\|[a-zA-Z]+:' || num || ':' || num || '\|' || hex || ':' || num || '\|' || hex || ':' || num || '\|[a-zA-Z]+$');
  key text;
begin
  if jsonb_typeof(blocks) <> 'array' then return document_snapshot; end if;
  for block in select value from jsonb_array_elements(blocks) loop
    if jsonb_typeof(block->'runs') = 'array' then
      runs := '[]'::jsonb;
      for run in select value from jsonb_array_elements(block->'runs') loop
        if jsonb_typeof(run) = 'object' then
          for key in select jsonb_object_keys(patterns) loop
            if run ? key then
              if run->key <> 'null'::jsonb and (jsonb_typeof(run->key) <> 'string' or length(run->>key) > 100 or (run->>key) !~ (patterns->>key)) then
                raise exception 'Invalid text effect';
              end if;
              run := run - key;
            end if;
          end loop;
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
  perform public.assert_word_efficiency_document_schema_before_text_effects(public.word_efficiency_strip_text_effects(document_snapshot), editor_capabilities);
end $function$;

create or replace function public.assert_word_efficiency_underline_styles(document_snapshot jsonb)
returns void language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
begin
  if document_snapshot is null or jsonb_typeof(document_snapshot) <> 'object' then raise exception 'Invalid structured document snapshot'; end if;
  perform public.assert_word_efficiency_underline_styles_before_text_effects(public.word_efficiency_strip_text_effects(document_snapshot));
end $function$;

revoke all on function public.word_efficiency_strip_text_effects(jsonb) from public, anon, authenticated;
revoke all on function public.assert_word_efficiency_document_schema(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.assert_word_efficiency_underline_styles(jsonb) from public, anon, authenticated;
grant execute on function public.word_efficiency_strip_text_effects(jsonb) to service_role;
grant execute on function public.assert_word_efficiency_document_schema(jsonb, jsonb) to service_role;
grant execute on function public.assert_word_efficiency_underline_styles(jsonb) to service_role;

-- Word editor (13 Dec 2026, owner's Word 2013 screenshots): Paragraph > Tabs… is saved with the answer.
--   * paragraph / list-item attr tabStops: '2.5:l1,7:r2' -- position in cm : alignment (l left, c center, r right,
--     d decimal, b bar) + leader (1 none, 2 dots, 3 dashes, 4 line); up to 20 stops
--   * pageLayout.defaultTabStop: '1.27cm' (Tabs > Default tab stops; saved only when changed)
-- A tab itself is a "\t" in the run text (already allowed). The saved-answer check rejected the unknown keys, so they
-- are checked here and removed before the rest of the checker chain runs (a new first link). Safe to run again.
do $$
begin
  if to_regprocedure('public.assert_word_efficiency_document_schema_before_tab_stops(jsonb,jsonb)') is not null then return; end if;
  alter function public.assert_word_efficiency_document_schema(jsonb, jsonb) rename to assert_word_efficiency_document_schema_before_tab_stops;
end $$;

create or replace function public.assert_word_efficiency_document_schema(document_snapshot jsonb, editor_capabilities jsonb)
returns void language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
declare blocks jsonb := document_snapshot->'blocks'; layout jsonb := document_snapshot->'pageLayout'; block jsonb; cleaned jsonb := '[]'::jsonb;
begin
  if jsonb_typeof(blocks) = 'array' then
    for block in select value from jsonb_array_elements(blocks) loop
      if jsonb_typeof(block->'attrs') = 'object' and (block->'attrs') ? 'tabStops' then
        if block->>'type' not in ('paragraph', 'list-item')
           or jsonb_typeof(block->'attrs'->'tabStops') <> 'string'
           or (block->'attrs'->>'tabStops') !~ '^\d{1,2}(\.\d{1,2})?:[lcrdb][1-4](,\d{1,2}(\.\d{1,2})?:[lcrdb][1-4]){0,19}$'
        then raise exception 'Invalid tab stops'; end if;
        block := jsonb_set(block, '{attrs}', (block->'attrs') - 'tabStops');
      end if;
      cleaned := cleaned || jsonb_build_array(block);
    end loop;
    document_snapshot := jsonb_set(document_snapshot, '{blocks}', cleaned);
  end if;
  if jsonb_typeof(layout) = 'object' and layout ? 'defaultTabStop' then
    if jsonb_typeof(layout->'defaultTabStop') <> 'string' or (layout->>'defaultTabStop') !~ '^\d{1,2}(\.\d{1,2})?cm$' then raise exception 'Invalid default tab stops'; end if;
    document_snapshot := jsonb_set(document_snapshot, '{pageLayout}', layout - 'defaultTabStop');
  end if;
  perform public.assert_word_efficiency_document_schema_before_tab_stops(document_snapshot, editor_capabilities);
end $function$;

revoke all on function public.assert_word_efficiency_document_schema(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.assert_word_efficiency_document_schema(jsonb, jsonb) to service_role;

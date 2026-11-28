-- Word editor: the VIEW tab's settings are saved with the answer, so a question can ask for them (owner's plan for
-- Hindi Word Tests 13-16, 29 Nov 2026: Web Layout, Ruler, Draft view, Navigation Pane). Saved as
--   pageLayout.view = { mode: 'print' | 'reading' | 'web' | 'outline' | 'draft', ruler, gridlines, navigationPane: true/false,
--                       zoom: 10..500 }
-- The saved-answer check accepts it (a new first link of the checker chain, as earlier additions were made), then hands
-- the rest to the previous check unchanged. Marking reads it as e.g. pageLayout.view.mode. Safe to run again.
do $$
begin
  if to_regprocedure('public.assert_word_efficiency_document_schema_before_view_settings(jsonb,jsonb)') is not null then return; end if;
  alter function public.assert_word_efficiency_document_schema(jsonb, jsonb) rename to assert_word_efficiency_document_schema_before_view_settings;
end $$;

create or replace function public.assert_word_efficiency_document_schema(document_snapshot jsonb, editor_capabilities jsonb)
returns void language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
declare layout jsonb := document_snapshot->'pageLayout'; v jsonb;
begin
  if jsonb_typeof(layout) = 'object' and layout ? 'view' then
    v := layout->'view';
    if jsonb_typeof(v) <> 'object' then raise exception 'Invalid view settings'; end if;
    if exists (select 1 from jsonb_object_keys(v) k where k not in ('mode', 'ruler', 'gridlines', 'navigationPane', 'zoom')) then raise exception 'Unknown view setting'; end if;
    if v ? 'mode' and v->>'mode' not in ('print', 'reading', 'web', 'outline', 'draft') then raise exception 'Invalid view mode'; end if;
    if exists (select 1 from jsonb_each(v) e where e.key in ('ruler', 'gridlines', 'navigationPane') and jsonb_typeof(e.value) <> 'boolean') then raise exception 'Invalid view setting'; end if;
    if v ? 'zoom' and (jsonb_typeof(v->'zoom') <> 'number' or (v->>'zoom')::numeric not between 10 and 500) then raise exception 'Invalid zoom'; end if;
    document_snapshot := jsonb_set(document_snapshot, '{pageLayout}', layout - 'view');
  end if;
  perform public.assert_word_efficiency_document_schema_before_view_settings(document_snapshot, editor_capabilities);
end $function$;

revoke all on function public.assert_word_efficiency_document_schema(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.assert_word_efficiency_document_schema(jsonb, jsonb) to service_role;

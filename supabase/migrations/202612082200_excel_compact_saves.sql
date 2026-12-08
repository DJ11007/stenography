begin;

-- Smaller Excel saves (8 Dec 2026, 1000+ student live exams). Every cell used to be sent with all 10 keys even when
-- they hold the default (bold false, numberFormat General, ...): ~330 KB per autosave every 15 s. The website now
-- leaves default-valued keys out (~4x smaller); the database fills them back in BEFORE checking and storing, so the
-- stored sheet, the checks and the marking are exactly as before. Older clients that send every key still work
-- (filling in is a no-op for them). Checked on the latest 200 saved sheets: leaving out + filling in gives back the
-- identical sheet every time.
--
-- Apply this BEFORE deploying the website change, or the smaller saves fail the cell check.

create or replace function public.excel_efficiency_expand_document(p_document jsonb)
returns jsonb language sql immutable set search_path = pg_catalog, public as $$
  select case when jsonb_typeof(p_document->'cells') = 'object' then
    jsonb_set(p_document, '{cells}', coalesce((
      select jsonb_object_agg(k, case when jsonb_typeof(v) = 'object'
        then '{"value":null,"formula":null,"bold":false,"italic":false,"underline":false,"fontColor":null,"fillColor":null,"border":null,"numberFormat":"General","align":null}'::jsonb || v
        else v end)
      from jsonb_each(p_document->'cells') as e(k, v)), '{}'::jsonb))
  else p_document end
$$;

-- Fill in before every check in the autosave and Submit functions (patched in place; fails if the line is missing).
do $$
declare
  f text;
  v_def text;
  v_line constant text := 'perform public.assert_excel_efficiency_document_schema(p_document);';
begin
  foreach f in array array['public.autosave_excel_efficiency_document(uuid,jsonb)', 'public.submit_excel_efficiency_document(uuid,jsonb)'] loop
    v_def := pg_get_functiondef(f::regprocedure);
    if position(v_line in v_def) = 0 then raise exception 'line not found in %', f; end if;
    if position('excel_efficiency_expand_document' in v_def) > 0 then continue; end if;
    execute replace(v_def, v_line, 'p_document := public.excel_efficiency_expand_document(p_document); ' || v_line);
  end loop;
end $$;

commit;

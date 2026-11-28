-- Excel editor: Page Setup > Margins now has Excel 2013's Top / Bottom / Left / Right / Header / Footer boxes (cm),
-- not only the Normal / Wide / Narrow presets. English Excel Test 31 Q11 ("Top Margin 2.2 and Header Margin 3",
-- 2024 exam paper) could not be done before (owner's report, 28 Nov 2026). A typed margin is saved as
-- sheet.margins = "Custom" with sheet.marginValues = {top, bottom, left, right, header, footer} in cm (0 to 50).
-- The saved-sheet check accepts both. Apply this BEFORE deploying the editor change, or such a save is refused.
-- Safe to run again.
do $$
declare
  d text := pg_get_functiondef('public.assert_excel_efficiency_document_schema'::regproc);
  old_keys constant text := $k$'definedNames','validations','autoFitRows','autoFitCols'])) then raise exception 'Unknown sheet setting'; end if;$k$;
  new_keys constant text := $k$'definedNames','validations','autoFitRows','autoFitCols','marginValues'])) then raise exception 'Unknown sheet setting'; end if;$k$;
  old_margins constant text := $m$if s ? 'margins' and s->>'margins' not in ('Normal','Wide','Narrow') then raise exception 'Invalid margins'; end if;$m$;
  new_margins constant text := $m$if s ? 'margins' and s->>'margins' not in ('Normal','Wide','Narrow','Custom') then raise exception 'Invalid margins'; end if;
  if s ? 'marginValues' and jsonb_typeof(s->'marginValues') <> 'null' and (jsonb_typeof(s->'marginValues') <> 'object'
     or exists (select 1 from jsonb_object_keys(s->'marginValues') k where k not in ('top','bottom','left','right','header','footer'))
     or exists (select 1 from unnest(array['top','bottom','left','right','header','footer']) side
                where jsonb_typeof(s->'marginValues'->side) is distinct from 'number' or (s->'marginValues'->>side)::numeric not between 0 and 50)) then raise exception 'Invalid margins'; end if;$m$;
begin
  if position('marginValues' in d) > 0 then return; end if; -- already applied
  if position(old_keys in d) = 0 or position(old_margins in d) = 0 then raise exception 'assert_excel_efficiency_document_schema: expected text not found'; end if;
  execute replace(replace(d, old_keys, new_keys), old_margins, new_margins);
end $$;

-- Excel editor: the rest of Excel 2013's Page Setup (owner's screenshots, 28 Nov 2026). The saved-sheet check now
-- accepts these sheet settings (each absent = Excel's default):
--   Page tab:          printQuality ('600 dpi' | '300 dpi' | '150 dpi'), firstPageNumber (whole number, absent = Auto)
--   Header/Footer tab: differentOddEven, differentFirstPage, scaleWithDocument, alignWithMargins (true / false)
--   Sheet tab:         blackAndWhite, draftQuality (true / false), printComments ('none' | 'atEnd' | 'asDisplayed'),
--                      cellErrorsAs ('displayed' | 'blank' | 'dashes' | 'na'), pageOrder ('downThenOver' | 'overThenDown')
-- Needs migration 202611290020 (custom margins) first. Apply BEFORE deploying the editor change. Safe to run again.
do $$
declare
  d text := pg_get_functiondef('public.assert_excel_efficiency_document_schema'::regproc);
  old_keys constant text := $k$'autoFitRows','autoFitCols','marginValues'])) then raise exception 'Unknown sheet setting'; end if;$k$;
  new_keys constant text := $k$'autoFitRows','autoFitCols','marginValues','printQuality','firstPageNumber','differentOddEven','differentFirstPage','scaleWithDocument','alignWithMargins','blackAndWhite','draftQuality','printComments','cellErrorsAs','pageOrder'])) then raise exception 'Unknown sheet setting'; end if;
  if exists (select 1 from jsonb_each(s) e where e.key in ('differentOddEven','differentFirstPage','scaleWithDocument','alignWithMargins','blackAndWhite','draftQuality') and jsonb_typeof(e.value) <> 'boolean') then raise exception 'Invalid page setup'; end if;
  if s ? 'printQuality' and s->>'printQuality' not in ('600 dpi','300 dpi','150 dpi') then raise exception 'Invalid page setup'; end if;
  if s ? 'firstPageNumber' and jsonb_typeof(s->'firstPageNumber') <> 'null' and (jsonb_typeof(s->'firstPageNumber') <> 'number' or (s->>'firstPageNumber')::numeric not between 0 and 32767 or (s->>'firstPageNumber')::numeric <> trunc((s->>'firstPageNumber')::numeric)) then raise exception 'Invalid first page number'; end if;
  if s ? 'printComments' and s->>'printComments' not in ('none','atEnd','asDisplayed') then raise exception 'Invalid page setup'; end if;
  if s ? 'cellErrorsAs' and s->>'cellErrorsAs' not in ('displayed','blank','dashes','na') then raise exception 'Invalid page setup'; end if;
  if s ? 'pageOrder' and s->>'pageOrder' not in ('downThenOver','overThenDown') then raise exception 'Invalid page setup'; end if;$k$;
begin
  if position('printQuality' in d) > 0 then return; end if; -- already applied
  if position(old_keys in d) = 0 then raise exception 'assert_excel_efficiency_document_schema: apply migration 202611290020 first'; end if;
  execute replace(d, old_keys, new_keys);
end $$;

-- Word tables keep Small caps, All caps and Emboss per cell (30 Nov 2026). A table cell's formatting is saved as
-- attrs.cellFormats, which had no key for these, so a column made Small caps or Embossed lost it when the document was
-- reopened (autosave restore) -- found building Hindi Word Tests 13 and 22 ("Small caps on the first column", "remove
-- the Emboss from the 4th column"). The editor now saves them; this lets the database accept them. Nothing else changes.
-- APPLY BEFORE deploying the editor change (or tables with these cells could not be saved). Safe to run again.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.word_efficiency_valid_cell_format(jsonb)'::regprocedure);
  if position('smallCaps' in d) > 0 then return; end if; -- already done
  if position('''noWrap'',''fitText'') then return false;end if;' in d) = 0 or position('''merged'',''noWrap'',''fitText'') and jsonb_typeof(item)<>''boolean''' in d) = 0 then
    raise exception 'word_efficiency_valid_cell_format is not as expected; not changed';
  end if;
  d := replace(d, '''noWrap'',''fitText'') then return false;end if;', '''noWrap'',''fitText'',''smallCaps'',''allCaps'',''emboss'') then return false;end if;');
  d := replace(d, '''merged'',''noWrap'',''fitText'') and jsonb_typeof(item)<>''boolean''', '''merged'',''noWrap'',''fitText'',''smallCaps'',''allCaps'',''emboss'') and jsonb_typeof(item)<>''boolean''');
  execute d;
end $$;

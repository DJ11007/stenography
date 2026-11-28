-- English Excel EFFICIENCY TEST 31, Q9 asks for Bottom Align on B2:B6, but cells are bottom-aligned by default, so the
-- untouched sheet would already "answer" it. The old sheet had B2:B6 Top-aligned for this reason; the travel sheet
-- (migration 202611290000) lost that. B2:B6 start Top-aligned again. Attempts already opened keep their sheet.
-- Safe to run again.
do $$
declare
  v_version constant uuid := '75db7ec6-c850-4060-9665-f87315e363dd'; -- English Excel Test 31 (current version)
  matter jsonb;
  ref text;
begin
  select working_matter_snapshot into matter from public.excel_efficiency_versions where id = v_version;
  foreach ref in array array['B2','B3','B4','B5','B6'] loop
    matter := jsonb_set(matter, array['cells', ref, 'vAlign'], '"top"');
  end loop;
  perform public.assert_excel_efficiency_working_matter(matter);
  update public.excel_efficiency_versions set working_matter_snapshot = matter where id = v_version;
end $$;

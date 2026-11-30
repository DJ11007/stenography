-- Hindi Word EFFICIENCY TEST 13: switch students to the REAL-EXAM-STYLE paper (RSMSSB LDC 4 Sept 2019 pattern, added
-- by 202611300080) -- run this only when the owner says it is ready (checked, and the editor changes it needs
-- deployed: papers that start already formatted, Page Setup keeping Legal). Undoes 202611300060. Safe to run again.
do $$
declare t record; v record;
begin
  select * into t from public.word_efficiency_tests where language = 'Hindi' and title = 'EFFICIENCY TEST 13';
  select * into v from public.word_efficiency_versions where test_id = t.id and description like 'Real-exam paper%' order by version_number desc limit 1;
  if v.id is null then raise exception 'Apply migration 202611300080 (the real-exam-style paper) first'; end if;
  update public.word_efficiency_tests set current_version_id = v.id, current_version_number = v.version_number, updated_at = now() where id = t.id;
end $$;

select t.title, t.current_version_number, v.description from public.word_efficiency_tests t join public.word_efficiency_versions v on v.id = t.current_version_id
 where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 13';

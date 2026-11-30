-- Hindi Word EFFICIENCY TEST 13: switch students to the NEW paper (version 2, "डिजिटल इंडिया") -- run this only
-- when the owner says it is ready (attempted and checked on localhost, editor changes deployed). Undoes
-- 202611300060. Safe to run again.
update public.word_efficiency_tests t
   set current_version_id = v.id, current_version_number = v.version_number, updated_at = now()
  from public.word_efficiency_versions v
 where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 13'
   and v.test_id = t.id and v.version_number = 2;

select t.title, t.current_version_number from public.word_efficiency_tests t where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 13';

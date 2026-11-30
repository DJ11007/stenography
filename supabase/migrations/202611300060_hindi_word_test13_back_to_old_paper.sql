-- Hindi Word EFFICIENCY TEST 13: students get the OLD paper (version 1) again for now. The new paper (version 2,
-- "डिजिटल इंडिया", migration 202611290113) is not ready for students yet (owner, 30 Nov 2026): it is to be attempted
-- and checked on localhost first, and the editor changes it needs deployed. Version 2 and its questions/checks stay
-- saved; nobody has attempted it. Switch back to it later with 202611300061 (or by running 202611290113's switch).
-- Safe to run again.
update public.word_efficiency_tests t
   set current_version_id = v.id, current_version_number = v.version_number, updated_at = now()
  from public.word_efficiency_versions v
 where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 13'
   and v.test_id = t.id and v.version_number = 1;

select t.title, t.current_version_number from public.word_efficiency_tests t where t.language = 'Hindi' and t.title = 'EFFICIENCY TEST 13';

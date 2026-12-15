-- Home page counters (owner, 15 Dec 2026): add the real total of practice tests submitted (typing/stenography + Word
-- + Excel efficiency) and the number of students who registered in the last 7 days, beside the existing registered
-- students and app downloads. All four are real counts; nothing is inflated.
-- The home page caches this for 60 seconds (lib/home-public-cache.ts), so it runs about once a minute.
-- Safe to run twice.

create or replace function public.public_site_stats()
 returns jsonb
 language sql
 stable
 security definer
 set search_path to 'pg_catalog', 'public'
as $function$
  select jsonb_build_object(
    'students', (select count(*) from public.profiles where role = 'student'),
    'downloads', coalesce((select value from public.site_counters where key = 'offline_app_downloads'), 0),
    'tests', (select count(*) from public.test_attempts where submitted_at is not null)
           + (select count(*) from public.word_efficiency_attempts where submitted_at is not null)
           + (select count(*) from public.excel_efficiency_attempts where submitted_at is not null),
    'joined_7d', (select count(*) from public.profiles where role = 'student' and created_at > now() - interval '7 days')
  );
$function$;
grant execute on function public.public_site_stats() to anon, authenticated;

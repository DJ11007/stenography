-- Home page counters (owner, 15 Dec 2026): add 'tests_today', the real number of practice tests submitted today
-- (India time, from midnight IST): typing/stenography + Word + Excel efficiency. Everything else is unchanged from
-- 202612151700. The home page caches this for 60 seconds. Safe to run twice.

create or replace function public.public_site_stats()
 returns jsonb
 language sql
 stable
 security definer
 set search_path to 'pg_catalog', 'public'
as $function$
  with day_start as (
    select (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata') as at
  )
  select jsonb_build_object(
    'students', (select count(*) from public.profiles where role = 'student'),
    'downloads', coalesce((select value from public.site_counters where key = 'offline_app_downloads'), 0),
    'tests', (select count(*) from public.test_attempts where submitted_at is not null)
           + (select count(*) from public.word_efficiency_attempts where submitted_at is not null)
           + (select count(*) from public.excel_efficiency_attempts where submitted_at is not null),
    'tests_today', (select count(*) from public.test_attempts, day_start where submitted_at >= day_start.at)
                 + (select count(*) from public.word_efficiency_attempts, day_start where submitted_at >= day_start.at)
                 + (select count(*) from public.excel_efficiency_attempts, day_start where submitted_at >= day_start.at),
    'joined_7d', (select count(*) from public.profiles where role = 'student' and created_at > now() - interval '7 days')
  );
$function$;
grant execute on function public.public_site_stats() to anon, authenticated;

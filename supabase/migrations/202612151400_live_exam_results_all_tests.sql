-- /live-exam-results now lists tests in two dropdowns (exam, then test & date) instead of one button per test, so every
-- test whose results are open can be listed: the old limit of 50 would have hidden older tests after ~50 live exams.
-- The page reads this at most once a minute for all visitors (lib/live-exam-results-cache.ts). Same columns and order.
create or replace function public.public_live_exams_with_results()
returns table(test_title text, exam_date timestamptz, batches integer)
language sql
stable security definer
set search_path to 'pg_catalog', 'public'
as $function$
  select o.test_title, min(o.starts_at), count(*)::integer
  from public.live_exams_open_results() o
  group by o.test_title
  order by max(o.ends_at) desc;
$function$;

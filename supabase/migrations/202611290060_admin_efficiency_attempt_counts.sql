-- Admin > Word / Excel Efficiency Tests list each test's attempts. The pages fetched every attempt row to count
-- them, but Supabase returns at most 1,000 rows a request (4,787 Word attempts on 29 Nov 2026), so the counts were
-- wrong ("1 attempt" for a test with 133) and fetching them all in pages was slow. These count them in the database
-- and return one small row per test. Security invoker: the tables' own rules apply (admins see every attempt).
-- Safe to run again.
create or replace function public.admin_word_efficiency_attempt_counts()
returns table (test_id uuid, attempts integer, in_progress integer, results integer)
language sql stable security invoker set search_path = public as $$
  select a.test_id, count(*)::integer,
         count(*) filter (where a.status in ('prepared', 'active', 'paused'))::integer,
         count(*) filter (where a.status in ('submitted', 'completed'))::integer
    from public.word_efficiency_attempts a
   group by a.test_id;
$$;

create or replace function public.admin_excel_efficiency_attempt_counts()
returns table (test_id uuid, attempts integer, in_progress integer, results integer)
language sql stable security invoker set search_path = public as $$
  select a.test_id, count(*)::integer,
         count(*) filter (where a.status in ('prepared', 'active', 'paused'))::integer,
         count(*) filter (where a.status in ('submitted', 'completed'))::integer
    from public.excel_efficiency_attempts a
   group by a.test_id;
$$;

revoke all on function public.admin_word_efficiency_attempt_counts() from public, anon;
revoke all on function public.admin_excel_efficiency_attempt_counts() from public, anon;
grant execute on function public.admin_word_efficiency_attempt_counts() to authenticated;
grant execute on function public.admin_excel_efficiency_attempt_counts() to authenticated;

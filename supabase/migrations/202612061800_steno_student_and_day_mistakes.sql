-- My Improvement Plan changes (owner, 6 Dec 2026).
-- 1. "Steno student": the steno parts of the plan (steno rows, skipped-words advice) are shown only to steno students.
--    A steno student = has (or had) a Stenography plan, OR the admin ticked "Steno student", OR has taken 3+ steno tests.
--    (Every old-rules student has steno access switched on, so access alone can't tell them apart.)
-- 2. The plan drills the mistakes of the student's whole practice day, so the word-by-word details of TODAY's tests
--    (India time) are kept as well, not only the latest 5. They are trimmed on the next day's first test as before.
begin;

alter table public.profiles add column if not exists is_steno_student boolean not null default false;

create or replace function public.admin_set_steno_student(p_student_id uuid, p_steno boolean)
returns void language plpgsql security definer set search_path to 'pg_catalog', 'public' as $function$
begin
  if not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  update public.profiles set is_steno_student = coalesce(p_steno, false), updated_at = now() where id = p_student_id and role = 'student';
  if not found then raise exception 'student not found'; end if;
end $function$;
revoke all on function public.admin_set_steno_student(uuid, boolean) from public, anon;
grant execute on function public.admin_set_steno_student(uuid, boolean) to authenticated;

create or replace function public.is_steno_student(p_student_id uuid default auth.uid())
returns boolean language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $function$
begin
  if p_student_id <> auth.uid() and not public.is_admin() then raise exception 'not authorized'; end if;
  return coalesce((select is_steno_student from public.profiles where id = p_student_id), false)
    or exists (select 1 from public.student_section_access where student_id = p_student_id and section = 'stenography')
    or (select count(*) from public.test_attempts where student_id = p_student_id and submitted_at is not null and snapshot->>'mode' = 'stenography') >= 3;
end $function$;
revoke all on function public.is_steno_student(uuid) from public, anon;
grant execute on function public.is_steno_student(uuid) to authenticated;

create or replace function public.prune_typing_attempt_details(p_student uuid)
returns integer language plpgsql security definer set search_path to 'pg_catalog', 'public' as $function$
declare trimmed integer := 0; n integer; today date := (now() at time zone 'Asia/Kolkata')::date;
begin
 with ranked as (
   select id, coalesce(submitted_at, started_at) at_time, row_number() over (order by coalesce(submitted_at, started_at) desc, id) rn
   from (select id, submitted_at, started_at from public.test_attempts where student_id = p_student and not is_live_attempt
         union all select id, submitted_at, started_at from public.practice_attempts where student_id = p_student) a
 ), old as (select id from ranked where rn > 5 and (at_time at time zone 'Asia/Kolkata')::date < today)
 update public.test_attempts t set
   result = public.typing_result_without_details(t.result),
   snapshot = (t.snapshot - 'passage' - 'configuration') || jsonb_build_object('configuration', jsonb_strip_nulls(jsonb_build_object(
     'audio_path', t.snapshot->'configuration'->'audio_path', 'exam_category', t.snapshot->'configuration'->'exam_category')))
 from old where t.id = old.id and t.student_id = p_student and not t.is_live_attempt and not coalesce((t.result->>'detailsRemoved')::boolean, false);
 get diagnostics n = row_count; trimmed := trimmed + n;

 with ranked as (
   select id, coalesce(submitted_at, started_at) at_time, row_number() over (order by coalesce(submitted_at, started_at) desc, id) rn
   from (select id, submitted_at, started_at from public.test_attempts where student_id = p_student and not is_live_attempt
         union all select id, submitted_at, started_at from public.practice_attempts where student_id = p_student) a
 ), old as (select id from ranked where rn > 5 and (at_time at time zone 'Asia/Kolkata')::date < today)
 update public.practice_attempts p set
   result = public.typing_result_without_details(p.result),
   snapshot = jsonb_strip_nulls(jsonb_build_object('inputSystemId', p.snapshot->'inputSystemId'))
 from old where p.id = old.id and p.student_id = p_student and not coalesce((p.result->>'detailsRemoved')::boolean, false);
 get diagnostics n = row_count; trimmed := trimmed + n;
 return trimmed;
end $function$;

commit;

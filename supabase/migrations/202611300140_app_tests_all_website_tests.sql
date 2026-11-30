-- SCTyping desktop app: every published website typing / stenography test goes to the app, now and from now on.
--
-- The app's tests come from public.app_tests (sent in /offline-app/control). Until now a test reached it only when an
-- admin added it by hand on Admin > App control, so nothing published since 18 Nov 2026 was there: the app showed
-- 232 of 504 English and 204 of 229 Hindi exam tests (owner's report, 30 Nov 2026).
-- 1. Adds every published typing (exam / practice) and stenography test that is not in the app yet.
-- 2. A trigger adds each test the moment it is published (or stops being a live-exam test) from now on.
-- Live-exam tests are left out while they are live, so a live exam's passage never reaches the app early; they
-- are added once the test is no longer live. Tests already in the app are not changed (admins can still edit,
-- hide or remove them on App control; a removed test is not added back by the trigger unless it is published again).
-- Safe to run again.
begin;

create or replace function public.app_test_from_website(t public.tests)
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $$
begin
  if t.status::text <> 'published' or t.archived_at is not null or coalesce(t.is_live, false) then return; end if;
  if not ((t.test_type::text = 'typing' and t.mode::text in ('exam', 'practice')) or t.test_type::text = 'stenography') then return; end if;
  if coalesce(t.settings->>'passage', t.content->>'passage') is null then return; end if;
  insert into public.app_tests (source_test_id, title, language, mode, board, duration_seconds, required_wpm, required_accuracy, backspace_mode, encoding, passage, audio_path)
  values (t.id, t.title, t.language,
    case when t.test_type::text = 'stenography' then 'steno' else t.mode::text end,
    nullif(case when t.test_type::text = 'stenography' then t.settings->>'steno_category' else t.settings->>'exam_category' end, ''),
    coalesce(t.duration_seconds, 600),
    nullif(t.settings->>'required_wpm', '')::numeric, nullif(t.settings->>'required_accuracy', '')::numeric,
    case when t.settings->>'backspace_mode' in ('full', 'word', 'disabled') then t.settings->>'backspace_mode' else 'full' end,
    case when t.input_system_id like '%krutidev%' then 'krutidev' else 'unicode' end,
    coalesce(t.settings->>'passage', t.content->>'passage'),
    case when t.test_type::text = 'stenography' then nullif(t.settings->>'audio_path', '') else null end)
  on conflict (source_test_id) do nothing;
end;
$$;
revoke all on function public.app_test_from_website(public.tests) from public, anon, authenticated;

-- 1. Everything published so far.
create temporary table app_added on commit drop as select count(*) as before from public.app_tests;
do $$
declare t public.tests;
begin
  for t in select * from public.tests order by created_at loop
    perform public.app_test_from_website(t);
  end loop;
end $$;

-- 2. From now on: on publish, and when a live-exam test stops being live.
create or replace function public.tests_send_to_app()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $$
begin
  if tg_op = 'INSERT'
     or new.status is distinct from old.status
     or new.is_live is distinct from old.is_live
     or new.archived_at is distinct from old.archived_at then
    perform public.app_test_from_website(new);
  end if;
  return new;
end;
$$;

drop trigger if exists tests_send_to_app on public.tests;
create trigger tests_send_to_app after insert or update on public.tests
  for each row execute function public.tests_send_to_app();

select (select count(*) from public.app_tests) - (select before from app_added) as tests_added,
       (select count(*) from public.app_tests a join public.tests t on t.id = a.source_test_id where t.language = 'English' and t.mode::text = 'exam') as english_exam_in_app,
       (select count(*) from public.app_tests a join public.tests t on t.id = a.source_test_id where t.language = 'Hindi' and t.mode::text = 'exam') as hindi_exam_in_app;

commit;

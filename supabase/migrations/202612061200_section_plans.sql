begin;

-- Section plans (owner, 6 Dec 2026). Three sections -- Typing, Stenography, Efficiency -- each sold by days, with the
-- amounts below (the admin can change them later). A student may buy one, two or all three; each section has its own
-- end date. The admin activates what was paid for (one click per purchase) until Razorpay arrives.
--
-- Who is affected: ONLY students who sign up from now on (profiles.plan_rules = true). Every existing student keeps the
-- access they have today (owner: "leave them"): typing 50 practice / 20 exam free, stenography + efficiency open.
-- A new student without a plan gets: typing 10 practice + 10 exam tests, stenography the first dictation of each group
-- (Court, Books, Task, ... per language), efficiency the first Word and the first Excel test (per language).
-- A paid section opens fully, except the two Efficiency test-count plans (first 10 / first 20 Word + Excel tests per
-- language). Formula Practice (booklet) is in the complete Efficiency plan only.

-- 1. New students follow the plan rules; existing rows keep the old free access.
alter table public.profiles add column if not exists plan_rules boolean not null default false;
alter table public.profiles alter column plan_rules set default true;
alter table public.profiles alter column free_practice_test_limit set default 10;
alter table public.profiles alter column free_exam_test_limit set default 10;

-- 2. The plans (same list on the website and in the app).
create table if not exists public.section_plans (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('typing', 'stenography', 'efficiency')),
  title text not null check (char_length(title) between 2 and 80),
  days integer not null check (days between 1 and 3660),
  price integer not null check (price between 0 and 1000000),
  is_demo boolean not null default false,
  word_tests integer check (word_tests is null or word_tests between 1 and 1000),
  excel_tests integer check (excel_tests is null or excel_tests between 1 and 1000),
  formula_practice boolean not null default false,
  is_recommended boolean not null default false,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.section_plans (section, title, days, price, is_demo, word_tests, excel_tests, formula_practice, is_recommended, display_order)
select * from (values
  ('typing', '1 day demo (full access)', 1, 5, true, null::int, null::int, false, false, 1),
  ('typing', '15 days', 15, 49, false, null, null, false, false, 2),
  ('typing', '30 days', 30, 149, false, null, null, false, true, 3),
  ('typing', '3 months', 90, 400, false, null, null, false, false, 4),
  ('typing', '6 months', 180, 700, false, null, null, false, false, 5),
  ('stenography', '1 day demo (full access)', 1, 5, true, null, null, false, false, 1),
  ('stenography', '15 days', 15, 299, false, null, null, false, false, 2),
  ('stenography', '30 days', 30, 499, false, null, null, false, true, 3),
  ('stenography', '3 months', 90, 1299, false, null, null, false, false, 4),
  ('efficiency', '1 day demo (full access)', 1, 5, true, null, null, true, false, 1),
  ('efficiency', '10 Word + 10 Excel tests', 10, 499, false, 10, 10, false, false, 2),
  ('efficiency', '20 Word + 20 Excel tests', 30, 999, false, 20, 20, false, false, 3),
  ('efficiency', 'Complete Efficiency + Formula Practice booklet (PDF)', 90, 1499, false, null, null, true, true, 4)
) as seed(section, title, days, price, is_demo, word_tests, excel_tests, formula_practice, is_recommended, display_order)
where not exists (select 1 from public.section_plans);

alter table public.section_plans enable row level security;
drop policy if exists section_plans_read on public.section_plans;
create policy section_plans_read on public.section_plans for select to anon, authenticated using (is_published or public.is_admin());
revoke all on public.section_plans from public, anon, authenticated;
grant select on public.section_plans to anon, authenticated;

-- 3. Each student's current plan per section, and every purchase.
create table if not exists public.student_section_access (
  student_id uuid not null references public.profiles(id) on delete cascade,
  section text not null check (section in ('typing', 'stenography', 'efficiency')),
  plan_id uuid references public.section_plans(id) on delete set null,
  plan_title text not null,
  access_until timestamptz not null,
  word_tests integer,
  excel_tests integer,
  formula_practice boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (student_id, section)
);
create table if not exists public.plan_purchases (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  items jsonb not null,
  total integer not null,
  discount integer not null default 0,
  net integer not null,
  note text,
  activated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists plan_purchases_student_idx on public.plan_purchases (student_id, created_at desc);

alter table public.student_section_access enable row level security;
alter table public.plan_purchases enable row level security;
drop policy if exists student_section_access_read on public.student_section_access;
create policy student_section_access_read on public.student_section_access for select to authenticated using (student_id = (select auth.uid()) or public.is_admin());
drop policy if exists plan_purchases_read on public.plan_purchases;
create policy plan_purchases_read on public.plan_purchases for select to authenticated using (student_id = (select auth.uid()) or public.is_admin());
revoke all on public.student_section_access, public.plan_purchases from public, anon, authenticated;
grant select on public.student_section_access, public.plan_purchases to authenticated;

-- 4. Helpers.
-- The student's running plan in one section (no row = no running plan).
create or replace function public.active_section_plan(p_student_id uuid, p_section text)
returns public.student_section_access language sql stable security definer set search_path = pg_catalog, public as $$
  select * from public.student_section_access where student_id = p_student_id and section = p_section and access_until > now();
$$;

-- Place (1, 2, 3 ...) of a Word / Excel test in its language list, in the order students see it (admin sequence, then
-- the number in the title). Null for a test that is not in the list (draft, archived, live).
create or replace function public.efficiency_test_place(p_kind text, p_test_id uuid)
returns integer language plpgsql stable security definer set search_path = pg_catalog, public as $$
declare v integer;
begin
  if p_kind = 'word' then
    select place into v from (
      select t.id, row_number() over (partition by t.language order by coalesce(t.sequence, 2147483647), nullif(substring(t.title from '\d+'), '')::numeric nulls last, t.title, t.published_at, t.id) place
      from public.word_efficiency_tests t where t.status = 'published' and t.archived_at is null and not coalesce(t.is_live, false)
    ) x where x.id = p_test_id;
  else
    select place into v from (
      select t.id, row_number() over (partition by t.language order by coalesce(t.sequence, 2147483647), nullif(substring(t.title from '\d+'), '')::numeric nulls last, t.title, t.published_at, t.id) place
      from public.excel_efficiency_tests t where t.status = 'published' and t.archived_at is null and not coalesce(t.is_live, false)
    ) x where x.id = p_test_id;
  end if;
  return v;
end $$;

-- Free stenography dictation: the first published (oldest) dictation of each group per language.
create or replace function public.is_free_steno_test(p_test_id uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public as $$
  select exists (
    select 1 from public.tests t where t.id = p_test_id and t.id = (
      select f.id from public.tests f
      where f.mode = 'stenography' and f.status = 'published' and f.visibility = 'public' and not coalesce(f.is_live, false)
        and f.language = t.language and coalesce(f.settings->>'task_category', 'Task') = coalesce(t.settings->>'task_category', 'Task')
      order by f.published_at nulls last, f.id limit 1));
$$;

-- May this student open this test? kind: 'steno' | 'word' | 'excel' | 'formula'. Existing students (plan_rules false)
-- keep today's access; live tests are a separate offering and always pass here.
create or replace function public.plan_allows_test(p_student_id uuid, p_kind text, p_test_id uuid default null)
returns boolean language plpgsql stable security definer set search_path = pg_catalog, public as $$
declare v_rules boolean; v_plan public.student_section_access; v_place integer;
begin
  select plan_rules into v_rules from public.profiles where id = p_student_id and role = 'student';
  if v_rules is null then return true; end if;           -- admins and unknown users: not a plan matter
  if p_kind = 'steno' then
    if not v_rules then return true; end if;
    if exists (select 1 from public.tests where id = p_test_id and (coalesce(is_live, false) or mode <> 'stenography')) then return true; end if;
    if (public.active_section_plan(p_student_id, 'stenography')).student_id is not null then return true; end if;
    return public.is_free_steno_test(p_test_id);
  end if;
  v_plan := public.active_section_plan(p_student_id, 'efficiency');
  if p_kind = 'formula' then
    return not v_rules or coalesce(v_plan.formula_practice, false);
  end if;
  if not v_rules then return true; end if;
  if p_kind = 'word' and exists (select 1 from public.word_efficiency_tests where id = p_test_id and coalesce(is_live, false)) then return true; end if;
  if p_kind = 'excel' and exists (select 1 from public.excel_efficiency_tests where id = p_test_id and coalesce(is_live, false)) then return true; end if;
  v_place := public.efficiency_test_place(p_kind, p_test_id);
  if v_place is null then return true; end if;            -- not in the student list (e.g. a test opened by link)
  if v_plan.student_id is null then return v_place <= 1; end if;
  return v_place <= coalesce(case when p_kind = 'word' then v_plan.word_tests else v_plan.excel_tests end, 2147483647);
end $$;

-- 5. Enforcement in the database (the pages show the lock first; these stop a direct call).
create or replace function public.enforce_plan_on_attempt()
returns trigger language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_kind text := tg_argv[0];
begin
  if coalesce(new.is_live_attempt, false) then return new; end if;
  if not public.plan_allows_test(new.student_id, v_kind, new.test_id) then
    raise exception 'This test is not in your plan. Buy a % plan to open it.', case v_kind when 'steno' then 'Stenography' else 'Efficiency' end;
  end if;
  return new;
end $$;

drop trigger if exists plan_check_word_attempt on public.word_efficiency_attempts;
create trigger plan_check_word_attempt before insert on public.word_efficiency_attempts for each row execute function public.enforce_plan_on_attempt('word');
drop trigger if exists plan_check_excel_attempt on public.excel_efficiency_attempts;
create trigger plan_check_excel_attempt before insert on public.excel_efficiency_attempts for each row execute function public.enforce_plan_on_attempt('excel');
drop trigger if exists plan_check_steno_attempt on public.test_attempts;
create trigger plan_check_steno_attempt before insert on public.test_attempts for each row execute function public.enforce_plan_on_attempt('steno');

create or replace function public.enforce_plan_on_formula_practice()
returns trigger language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if not public.plan_allows_test(new.student_id, 'formula') then raise exception 'Formula Practice is in the complete Efficiency plan.'; end if;
  return new;
end $$;
drop trigger if exists plan_check_formula_practice on public.formula_practice_progress;
create trigger plan_check_formula_practice before insert or update on public.formula_practice_progress for each row execute function public.enforce_plan_on_formula_practice();

-- 6. A paid Typing plan removes the free practice / exam limits while it runs.
create or replace function public.practice_test_free_status(p_student_id uuid default auth.uid())
returns table(student_id uuid, used_count bigint, free_limit integer, remaining integer, blocked boolean)
language plpgsql stable security definer set search_path = pg_catalog, public as $$
declare lim integer; used bigint;
begin
  if p_student_id <> auth.uid() and not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  select p.free_practice_test_limit into lim from public.profiles p where p.id = p_student_id and p.role = 'student';
  if not found then raise exception 'student not found'; end if;
  if (public.active_section_plan(p_student_id, 'typing')).student_id is not null then lim := null; end if;
  select count(*) into used from public.test_attempts ta join public.tests t on t.id = ta.test_id where ta.student_id = p_student_id and t.mode = 'practice';
  return query select p_student_id, used, lim, case when lim is null then null else greatest(0, lim - used::integer) end, lim is not null and used >= lim;
end $$;

create or replace function public.exam_test_free_status(p_student_id uuid default auth.uid())
returns table(student_id uuid, used_count bigint, free_limit integer, remaining integer, blocked boolean)
language plpgsql stable security definer set search_path = pg_catalog, public as $$
declare lim integer; used bigint;
begin
  if p_student_id <> auth.uid() and not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  select p.free_exam_test_limit into lim from public.profiles p where p.id = p_student_id and p.role = 'student';
  if not found then raise exception 'student not found'; end if;
  if (public.active_section_plan(p_student_id, 'typing')).student_id is not null then lim := null; end if;
  select count(*) into used from public.test_attempts ta join public.tests t on t.id = ta.test_id where ta.student_id = p_student_id and t.mode = 'exam' and t.is_live = false;
  return query select p_student_id, used, lim, case when lim is null then null else greatest(0, lim - used::integer) end, lim is not null and used >= lim;
end $$;

-- 7. What the pages need: the student's plan per section (self, or an AAL2 admin for anyone).
create or replace function public.student_plan_status(p_student_id uuid default auth.uid())
returns table(section text, plan_rules boolean, plan_title text, access_until timestamptz, active boolean, word_tests integer, excel_tests integer, formula_practice boolean, demo_used boolean)
language plpgsql stable security definer set search_path = pg_catalog, public as $$
declare v_rules boolean;
begin
  if p_student_id <> auth.uid() and not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  select p.plan_rules into v_rules from public.profiles p where p.id = p_student_id;
  return query
  select s.section, coalesce(v_rules, false), a.plan_title, a.access_until, coalesce(a.access_until > now(), false), a.word_tests, a.excel_tests, coalesce(a.formula_practice, false),
    exists (select 1 from public.plan_purchases pp, jsonb_array_elements(pp.items) i where pp.student_id = p_student_id and i->>'section' = s.section and (i->>'is_demo')::boolean)
  from unnest(array['typing', 'stenography', 'efficiency']) as s(section)
  left join public.student_section_access a on a.student_id = p_student_id and a.section = s.section;
end $$;

-- Free tests the page should mark (for a list page): which steno / Word / Excel tests this student may open.
create or replace function public.my_allowed_tests(p_kind text, p_test_ids uuid[])
returns table(test_id uuid, allowed boolean) language sql stable security definer set search_path = pg_catalog, public as $$
  select id, public.plan_allows_test(auth.uid(), p_kind, id) from unnest(p_test_ids) as id;
$$;

-- 8. Admin: activate what the student paid for (one plan per section). Renewing a running section adds the days to
-- its current end. The 1-day demo: exactly 24 hours, once per section per student. 2+ sections = 5% combo discount.
create or replace function public.admin_activate_section_plans(p_student_id uuid, p_plan_ids uuid[], p_note text default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  v_plan public.section_plans;
  v_cur public.student_section_access;
  v_base timestamptz;
  v_end timestamptz;
  v_items jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_discount integer := 0;
  v_count integer;
begin
  if not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  if not exists (select 1 from public.profiles where id = p_student_id and role = 'student') then raise exception 'student not found'; end if;
  select count(*) into v_count from public.section_plans where id = any(coalesce(p_plan_ids, '{}'));
  if v_count = 0 then raise exception 'Pick at least one plan.'; end if;
  if v_count <> (select count(distinct section) from public.section_plans where id = any(p_plan_ids)) then raise exception 'Pick only one plan per section.'; end if;

  for v_plan in select * from public.section_plans where id = any(p_plan_ids) order by section loop
    if v_plan.is_demo and exists (select 1 from public.plan_purchases pp, jsonb_array_elements(pp.items) i
        where pp.student_id = p_student_id and i->>'section' = v_plan.section and (i->>'is_demo')::boolean) then
      raise exception 'This student already used the % demo.', initcap(v_plan.section);
    end if;
    select * into v_cur from public.student_section_access where student_id = p_student_id and section = v_plan.section for update;
    v_base := greatest(now(), coalesce(v_cur.access_until, now()));
    if v_plan.is_demo then
      v_end := v_base + interval '1 day';
    else
      v_end := ((((v_base + make_interval(days => v_plan.days)) at time zone 'Asia/Kolkata')::date + time '23:59:59') at time zone 'Asia/Kolkata');
    end if;
    insert into public.student_section_access (student_id, section, plan_id, plan_title, access_until, word_tests, excel_tests, formula_practice, updated_at)
    values (p_student_id, v_plan.section, v_plan.id, v_plan.title, v_end, v_plan.word_tests, v_plan.excel_tests, v_plan.formula_practice, now())
    on conflict (student_id, section) do update set plan_id = excluded.plan_id, plan_title = excluded.plan_title, access_until = excluded.access_until,
      word_tests = excluded.word_tests, excel_tests = excluded.excel_tests, formula_practice = excluded.formula_practice, updated_at = now();
    v_items := v_items || jsonb_build_object('plan_id', v_plan.id, 'section', v_plan.section, 'title', v_plan.title, 'days', v_plan.days,
      'price', v_plan.price, 'is_demo', v_plan.is_demo, 'previous_end', v_cur.access_until, 'new_end', v_end);
    v_total := v_total + v_plan.price;
  end loop;

  update public.profiles set
    can_access_typing = can_access_typing or exists (select 1 from jsonb_array_elements(v_items) i where i->>'section' = 'typing'),
    can_access_stenography = can_access_stenography or exists (select 1 from jsonb_array_elements(v_items) i where i->>'section' = 'stenography'),
    can_access_efficiency = can_access_efficiency or exists (select 1 from jsonb_array_elements(v_items) i where i->>'section' = 'efficiency'),
    access_locked = false, updated_at = now()
  where id = p_student_id;

  if v_count >= 2 then v_discount := round(v_total * 0.05); end if;
  insert into public.plan_purchases (student_id, items, total, discount, net, note, activated_by)
  values (p_student_id, v_items, v_total, v_discount, v_total - v_discount, nullif(btrim(coalesce(p_note, '')), ''), auth.uid());
  return jsonb_build_object('items', v_items, 'total', v_total, 'discount', v_discount, 'net', v_total - v_discount);
end $$;

-- Admin: end a section now (a mistake, or a refund).
create or replace function public.admin_end_section_plan(p_student_id uuid, p_section text)
returns void language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  update public.student_section_access set access_until = now(), updated_at = now() where student_id = p_student_id and section = p_section;
end $$;

-- Admin: add or change a plan (Admin > Plans).
create or replace function public.admin_save_section_plan(p_id uuid, p_section text, p_title text, p_days integer, p_price integer,
  p_is_demo boolean, p_word_tests integer, p_excel_tests integer, p_formula_practice boolean, p_is_recommended boolean, p_is_published boolean, p_display_order integer)
returns public.section_plans language plpgsql security definer set search_path = pg_catalog, public as $$
declare v public.section_plans;
begin
  if not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  if p_id is null then
    insert into public.section_plans (section, title, days, price, is_demo, word_tests, excel_tests, formula_practice, is_recommended, is_published, display_order)
    values (p_section, btrim(p_title), p_days, p_price, coalesce(p_is_demo, false), p_word_tests, p_excel_tests, coalesce(p_formula_practice, false), coalesce(p_is_recommended, false), coalesce(p_is_published, true), coalesce(p_display_order, 0))
    returning * into v;
  else
    update public.section_plans set section = p_section, title = btrim(p_title), days = p_days, price = p_price, is_demo = coalesce(p_is_demo, false),
      word_tests = p_word_tests, excel_tests = p_excel_tests, formula_practice = coalesce(p_formula_practice, false), is_recommended = coalesce(p_is_recommended, false),
      is_published = coalesce(p_is_published, true), display_order = coalesce(p_display_order, 0), updated_at = now()
    where id = p_id returning * into v;
    if v.id is null then raise exception 'Plan not found.'; end if;
  end if;
  return v;
end $$;

revoke all on function public.active_section_plan(uuid, text), public.efficiency_test_place(text, uuid), public.is_free_steno_test(uuid),
  public.plan_allows_test(uuid, text, uuid), public.enforce_plan_on_attempt(), public.enforce_plan_on_formula_practice(),
  public.student_plan_status(uuid), public.my_allowed_tests(text, uuid[]), public.admin_activate_section_plans(uuid, uuid[], text),
  public.admin_end_section_plan(uuid, text),
  public.admin_save_section_plan(uuid, text, text, integer, integer, boolean, integer, integer, boolean, boolean, boolean, integer) from public, anon;
grant execute on function public.student_plan_status(uuid), public.my_allowed_tests(text, uuid[]), public.admin_activate_section_plans(uuid, uuid[], text),
  public.admin_end_section_plan(uuid, text),
  public.admin_save_section_plan(uuid, text, text, integer, integer, boolean, integer, integer, boolean, boolean, boolean, integer) to authenticated;

commit;

begin;

-- One-click package activation (owner, 6 Dec 2026): on Admin > Students > student the admin picks a course package
-- and clicks Activate. That one click sets everything the plan gives, so no per-student limits are typed by hand:
--   * website: validity_expires_at = end of the plan (extended from the current end when it is still running),
--     modules = the package's modules, unlocked, free practice/exam limits removed (null = unlimited);
--   * desktop app: app_accounts.access_until moves to the same end date (never shortened), so the app follows.
-- When the end date passes, the existing validity rule locks the website (grace_days, 0 for everyone today) and
-- the app's account check returns "expired". Renewing = Activate again. Razorpay can later call the same code.

-- Days in a package, read from its duration label: "1 month" = 30, "3 months" = 90, "1 year" = 365,
-- "15 days" = 15, "2 weeks" = 14. Null when the label has no number + unit (the admin then fixes the label).
create or replace function public.package_duration_days(p_label text)
returns integer language plpgsql immutable set search_path = pg_catalog, public as $$
declare m text[];
begin
  m := regexp_match(lower(coalesce(p_label, '')), '(\d+)\s*(day|days|week|weeks|month|months|mon|year|years|yr|yrs)\M');
  if m is null then
    -- "monthly" / "yearly" / "one month"
    if lower(coalesce(p_label, '')) ~ '(one\s+)?month' then return 30; end if;
    if lower(coalesce(p_label, '')) ~ '(one\s+)?year' then return 365; end if;
    return null;
  end if;
  return m[1]::integer * case
    when m[2] like 'day%' then 1
    when m[2] like 'week%' then 7
    when m[2] like 'mon%' then 30
    else 365 end;
end $$;

create table if not exists public.package_activations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  package_id uuid references public.course_packages(id) on delete set null,
  package_title text not null,
  days integer not null check (days between 1 and 3660),
  modules text[] not null default '{}',
  previous_end timestamptz,
  new_end timestamptz not null,
  activated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists package_activations_student_idx on public.package_activations (student_id, created_at desc);

alter table public.package_activations enable row level security;
drop policy if exists package_activations_select on public.package_activations;
create policy package_activations_select on public.package_activations for select to authenticated
  using (student_id = (select auth.uid()) or public.is_admin());
revoke all on public.package_activations from public, anon, authenticated;
grant select on public.package_activations to authenticated;

create or replace function public.admin_activate_package(p_student_id uuid, p_package_id uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  v_pkg public.course_packages;
  v_days integer;
  v_prev timestamptz;
  v_base timestamptz;
  v_end timestamptz;
begin
  if not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  select * into v_pkg from public.course_packages where id = p_package_id;
  if v_pkg.id is null then raise exception 'Course package not found.'; end if;
  v_days := public.package_duration_days(v_pkg.duration_label);
  if v_days is null or v_days < 1 then
    raise exception 'Package "%" has duration "%": write it like "1 month", "3 months", "1 year" or "15 days".', v_pkg.title, v_pkg.duration_label;
  end if;
  if coalesce(array_length(v_pkg.modules, 1), 0) = 0 then raise exception 'Package "%" has no modules ticked.', v_pkg.title; end if;

  select validity_expires_at into v_prev from public.profiles where id = p_student_id and role = 'student' for update;
  if not found then raise exception 'student not found'; end if;

  -- Renewing before the end adds the days to the current end; otherwise the plan starts today.
  v_base := greatest(now(), coalesce(v_prev, now()));
  -- The plan ends at the end of that day, India time.
  v_end := ((((v_base + make_interval(days => v_days)) at time zone 'Asia/Kolkata')::date + time '23:59:59') at time zone 'Asia/Kolkata');

  update public.profiles set
    validity_expires_at = v_end,
    access_locked = false,
    access_granted_at = now(),
    can_access_typing = 'typing' = any(v_pkg.modules),
    can_access_stenography = 'stenography' = any(v_pkg.modules),
    can_access_efficiency = 'efficiency' = any(v_pkg.modules),
    free_practice_test_limit = null,
    free_exam_test_limit = null,
    updated_at = now()
  where id = p_student_id;

  insert into public.app_accounts (user_id, access_until, updated_at) values (p_student_id, v_end, now())
  on conflict (user_id) do update
    set access_until = greatest(coalesce(public.app_accounts.access_until, excluded.access_until), excluded.access_until),
        updated_at = now();

  insert into public.package_activations (student_id, package_id, package_title, days, modules, previous_end, new_end, activated_by)
  values (p_student_id, v_pkg.id, v_pkg.title, v_days, v_pkg.modules, v_prev, v_end, auth.uid());

  return jsonb_build_object('package', v_pkg.title, 'days', v_days, 'previous_end', v_prev, 'new_end', v_end);
end $$;

revoke all on function public.admin_activate_package(uuid, uuid), public.package_duration_days(text) from public, anon;
grant execute on function public.admin_activate_package(uuid, uuid) to authenticated;
grant execute on function public.package_duration_days(text) to authenticated;

commit;

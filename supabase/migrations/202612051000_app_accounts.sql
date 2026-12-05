-- B14 (owner, 5 Dec 2026): the SCTyping desktop app unlocks on a student's sctyping.com account.
-- Admin > Students sets "App access until <date>" when a student pays for the app. The student signs in inside the
-- app; the website (/offline-app/account) checks this table and gives that PC a signed activation key that ends on
-- the same date. 1 account = 1 PC: the first PC that signs in is bound, and an admin can reset it.
-- PCs activated earlier with a WhatsApp Device-ID key are not touched by any of this.
-- Kept out of public.profiles on purpose: students may update their own profile row, but nobody except these
-- functions can write here.

create table if not exists public.app_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  access_until timestamptz,
  machine_id text unique,
  bound_at timestamptz,
  last_seen_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.app_accounts enable row level security;
revoke all on public.app_accounts from anon, authenticated;
grant select on public.app_accounts to authenticated;

drop policy if exists "Students see their own app access" on public.app_accounts;
create policy "Students see their own app access" on public.app_accounts for select to authenticated using (user_id = auth.uid());
drop policy if exists "Admins see app access" on public.app_accounts;
create policy "Admins see app access" on public.app_accounts for select to authenticated using (public.is_admin());

-- Admin: set (or clear with null) the last moment the app works for this student.
create or replace function public.admin_set_app_access(p_student_id uuid, p_until timestamptz)
returns void language plpgsql security definer set search_path to 'pg_catalog', 'public' as $$
begin
  if not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  if not exists (select 1 from public.profiles where id = p_student_id and role = 'student') then raise exception 'student not found'; end if;
  insert into public.app_accounts (user_id, access_until, updated_at) values (p_student_id, p_until, now())
  on conflict (user_id) do update set access_until = excluded.access_until, updated_at = now();
end $$;

-- Admin: free the student's PC so they can sign in on a different one.
create or replace function public.admin_reset_app_device(p_student_id uuid)
returns void language plpgsql security definer set search_path to 'pg_catalog', 'public' as $$
begin
  if not public.is_aal2_admin() then raise exception 'not authorized'; end if;
  update public.app_accounts set machine_id = null, bound_at = null, updated_at = now() where user_id = p_student_id;
end $$;

-- Website server only (service role): may this account use the app on this PC? Binds the PC on first use.
-- status: ok (access_until = key end) | no_access | expired | other_pc (account is on another PC)
--         | pc_used (this PC belongs to another account) | inactive
create or replace function public.app_account_activate(p_user_id uuid, p_machine_id text)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public' as $$
declare
  v_row public.app_accounts;
  v_active boolean;
begin
  if p_machine_id is null or length(p_machine_id) not between 8 and 100 then raise exception 'bad machine id'; end if;
  select coalesce(is_active, true) into v_active from public.profiles where id = p_user_id;
  if v_active is null or not v_active then return jsonb_build_object('status', 'inactive'); end if;

  select * into v_row from public.app_accounts where user_id = p_user_id for update;
  if v_row.user_id is null or v_row.access_until is null then return jsonb_build_object('status', 'no_access'); end if;
  if v_row.access_until <= now() then return jsonb_build_object('status', 'expired', 'access_until', v_row.access_until); end if;
  if v_row.machine_id is not null and v_row.machine_id <> p_machine_id then return jsonb_build_object('status', 'other_pc'); end if;
  if exists (select 1 from public.app_accounts where machine_id = p_machine_id and user_id <> p_user_id) then
    return jsonb_build_object('status', 'pc_used');
  end if;

  update public.app_accounts
     set machine_id = p_machine_id, bound_at = coalesce(bound_at, now()), last_seen_at = now(), updated_at = now()
   where user_id = p_user_id;
  return jsonb_build_object('status', 'ok', 'access_until', v_row.access_until);
exception when unique_violation then
  return jsonb_build_object('status', 'pc_used');
end $$;

revoke all on function public.admin_set_app_access(uuid, timestamptz) from public, anon;
revoke all on function public.admin_reset_app_device(uuid) from public, anon;
revoke all on function public.app_account_activate(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_set_app_access(uuid, timestamptz) to authenticated;
grant execute on function public.admin_reset_app_device(uuid) to authenticated;
grant execute on function public.app_account_activate(uuid, text) to service_role;

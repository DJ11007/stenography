begin;

-- The SCTyping app follows the student's section plans (owner, 6 Dec 2026): a student with any running Typing,
-- Stenography or Efficiency plan can sign in on one PC and the app opens those sections until their end dates
-- (app/offline-app/account/route.ts puts each section's date into the key). The older "App access until" date on
-- Admin > Students still works and opens the whole app until that date.
create or replace function public.app_account_activate(p_user_id uuid, p_machine_id text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  v_row public.app_accounts;
  v_active boolean;
  v_sections timestamptz;
  v_until timestamptz;
begin
  if p_machine_id is null or length(p_machine_id) not between 8 and 100 then raise exception 'bad machine id'; end if;
  select coalesce(is_active, true) into v_active from public.profiles where id = p_user_id;
  if v_active is null or not v_active then return jsonb_build_object('status', 'inactive'); end if;

  select max(access_until) into v_sections from public.student_section_access where student_id = p_user_id;
  select * into v_row from public.app_accounts where user_id = p_user_id for update;
  v_until := greatest(v_row.access_until, v_sections);   -- greatest() skips nulls
  if v_until is null then return jsonb_build_object('status', 'no_access'); end if;
  if v_until <= now() then return jsonb_build_object('status', 'expired', 'access_until', v_until); end if;
  if v_row.machine_id is not null and v_row.machine_id <> p_machine_id then return jsonb_build_object('status', 'other_pc'); end if;
  if exists (select 1 from public.app_accounts where machine_id = p_machine_id and user_id <> p_user_id) then
    return jsonb_build_object('status', 'pc_used');
  end if;

  insert into public.app_accounts (user_id, machine_id, bound_at, last_seen_at, updated_at)
  values (p_user_id, p_machine_id, now(), now(), now())
  on conflict (user_id) do update
    set machine_id = excluded.machine_id, bound_at = coalesce(public.app_accounts.bound_at, now()), last_seen_at = now(), updated_at = now();
  return jsonb_build_object('status', 'ok', 'access_until', v_until);
exception when unique_violation then
  return jsonb_build_object('status', 'pc_used');
end $$;

revoke all on function public.app_account_activate(uuid, text) from public, anon, authenticated;
grant execute on function public.app_account_activate(uuid, text) to service_role;

commit;

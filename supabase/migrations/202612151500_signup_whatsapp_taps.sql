-- Counts taps on the "WhatsApp to activate" buttons (after sign-up and on the login page's pending-approval message),
-- so the owner can see whether new students reach WhatsApp (15 Dec 2026: "students do not message me on WhatsApp").
-- Only a time and the page are stored: no student, name or phone. The admin Students page shows the last 7 days.
create table if not exists public.signup_whatsapp_taps (
  id bigint generated always as identity primary key,
  source text not null check (source in ('signup', 'login')),
  created_at timestamptz not null default now()
);
create index if not exists signup_whatsapp_taps_created_idx on public.signup_whatsapp_taps (created_at);
alter table public.signup_whatsapp_taps enable row level security;
revoke all on public.signup_whatsapp_taps from anon, authenticated;

-- Anyone (signed out) can record a tap; at most 300 a minute site-wide, so a script cannot fill the table.
create or replace function public.record_signup_whatsapp_tap(p_source text)
returns void
language plpgsql
security definer
set search_path to 'pg_catalog', 'public'
as $$
begin
  if p_source not in ('signup', 'login') then return; end if;
  if (select count(*) from public.signup_whatsapp_taps where created_at > now() - interval '1 minute') >= 300 then return; end if;
  insert into public.signup_whatsapp_taps (source) values (p_source);
end $$;
revoke all on function public.record_signup_whatsapp_tap(text) from public;
grant execute on function public.record_signup_whatsapp_tap(text) to anon, authenticated;

-- Admin only: taps and new sign-ups in the last p_days days.
create or replace function public.signup_whatsapp_tap_stats(p_days integer default 7)
returns table(taps integer, signup_taps integer, login_taps integer, signups integer)
language sql
stable
security definer
set search_path to 'pg_catalog', 'public'
as $$
  select
    (select count(*)::integer from public.signup_whatsapp_taps t where t.created_at > now() - make_interval(days => p_days)),
    (select count(*)::integer from public.signup_whatsapp_taps t where t.source = 'signup' and t.created_at > now() - make_interval(days => p_days)),
    (select count(*)::integer from public.signup_whatsapp_taps t where t.source = 'login' and t.created_at > now() - make_interval(days => p_days)),
    (select count(*)::integer from public.profiles p where p.role = 'student' and p.created_at > now() - make_interval(days => p_days))
  where public.is_admin();
$$;
revoke all on function public.signup_whatsapp_tap_stats(integer) from public;
grant execute on function public.signup_whatsapp_tap_stats(integer) to authenticated;

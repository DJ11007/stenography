-- Excel Formatting (Efficiency section, /typing/excel-formatting, 12 Dec 2026): which of the 55 formatting tasks of
-- the Samradhi Classes Excel 2013 Formatting booklet each student has solved (E01 .. E55). Same rules as Word Practice
-- (migration 202612071200): students save only through excel_formatting_mark_solved, which allows signed-in students
-- whose access is not locked and who have Efficiency access. The admin reads progress on Admin > Students.
begin;

create table public.excel_formatting_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  task_id text not null check (task_id ~ '^E[0-9]{2}$'),
  tries integer not null default 1 check (tries between 1 and 99),
  solved_at timestamptz not null default now(),
  primary key (student_id, task_id)
);

alter table public.excel_formatting_progress enable row level security;
create policy "Students see their own excel formatting practice; admins see all" on public.excel_formatting_progress
  for select to authenticated using (student_id = auth.uid() or public.is_admin());
revoke all on public.excel_formatting_progress from anon, authenticated;
grant select on public.excel_formatting_progress to authenticated;

create function public.excel_formatting_mark_solved(p_task_id text, p_tries integer default 1)
returns void language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  perform public.assert_student_access_allowed(auth.uid(), 'efficiency');
  insert into public.excel_formatting_progress (student_id, task_id, tries)
  values (auth.uid(), p_task_id, greatest(1, least(coalesce(p_tries, 1), 99)))
  on conflict (student_id, task_id) do nothing;
end $$;

revoke all on function public.excel_formatting_mark_solved(text, integer) from public, anon;
grant execute on function public.excel_formatting_mark_solved(text, integer) to authenticated;

commit;

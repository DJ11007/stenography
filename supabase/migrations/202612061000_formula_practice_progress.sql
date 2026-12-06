-- Formula Practice (Efficiency section, /typing/formula-practice): which booklet questions each student has solved.
-- Students cannot write the table directly. They save through formula_practice_mark_solved, which allows only signed-in
-- students whose access is not locked and who have Efficiency access, the same rule as the Word and Excel tests.
-- The admin reads every student's progress on Admin > Students.
begin;

create table public.formula_practice_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  question_id text not null check (question_id ~ '^[A-Z][0-9]{1,2}$'),
  tries integer not null default 1 check (tries between 1 and 99),
  solved_at timestamptz not null default now(),
  primary key (student_id, question_id)
);

alter table public.formula_practice_progress enable row level security;
create policy "Students see their own formula practice; admins see all" on public.formula_practice_progress
  for select to authenticated using (student_id = auth.uid() or public.is_admin());
revoke all on public.formula_practice_progress from anon, authenticated;
grant select on public.formula_practice_progress to authenticated;

create function public.formula_practice_mark_solved(p_question_id text, p_tries integer default 1)
returns void language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  perform public.assert_student_access_allowed(auth.uid(), 'efficiency');
  insert into public.formula_practice_progress (student_id, question_id, tries)
  values (auth.uid(), p_question_id, greatest(1, least(coalesce(p_tries, 1), 99)))
  on conflict (student_id, question_id) do nothing;
end $$;

revoke all on function public.formula_practice_mark_solved(text, integer) from public, anon;
grant execute on function public.formula_practice_mark_solved(text, integer) to authenticated;

commit;

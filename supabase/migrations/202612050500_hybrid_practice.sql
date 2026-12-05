-- Hybrid practice (owner, 5 Dec 2026, B27 a): any closed RSMSSB live exam can be taken again as practice, any time,
-- as often as a student likes (Hindi + English typing, Word, Excel in one sitting, 100 marks).
--
-- How: "Practise again" makes a PRIVATE copy of the closed exam for that one student (live_exams.practice_of = the
-- source exam, practice_student_id = the student) with the same parts and tests, open for its own length + 1 hour,
-- results shown at once. The copy is an ordinary live exam to every existing piece (exam login, timeline, typing /
-- Word / Excel parts, Final Submit, own result), so none of the live exam code changes. The copies are kept out of
-- everything public or shared: other students' lists (RLS), the home page list, the public results and rankers.
-- Safe to run again.
begin;

alter table public.live_exams add column if not exists practice_of uuid references public.live_exams(id) on delete cascade;
alter table public.live_exams add column if not exists practice_student_id uuid references auth.users(id) on delete cascade;
create index if not exists live_exams_practice_idx on public.live_exams(practice_student_id, practice_of) where practice_student_id is not null;

-- A practice copy shows its result at once (0 minutes); a real live exam still needs 1 to 1440.
alter table public.live_exams drop constraint if exists live_exams_results_delay_minutes_check;
alter table public.live_exams add constraint live_exams_results_delay_minutes_check
  check (results_delay_minutes between (case when practice_student_id is null then 1 else 0 end) and 1440);

-- A student sees the real exams and only their OWN practice copies.
drop policy if exists "Students read published live exams" on public.live_exams;
create policy "Students read published live exams" on public.live_exams for select
  using (status = 'published' and (practice_student_id is null or practice_student_id = auth.uid()));
drop policy if exists "Students read published live exam sections" on public.live_exam_sections;
create policy "Students read published live exam sections" on public.live_exam_sections for select
  using (exists (select 1 from public.live_exams e where e.id = live_exam_sections.exam_id and e.status = 'published'
                 and (e.practice_student_id is null or e.practice_student_id = auth.uid())));

-- Home page list: real exams only.
create or replace function public.public_live_exams_upcoming(p_limit integer default 5)
 returns table(id uuid, title text, starts_at timestamp with time zone, ends_at timestamp with time zone, parts integer, part_names text)
 language sql stable security definer set search_path to 'pg_catalog', 'public'
as $function$
  select e.id, e.title, e.starts_at, greatest(t.ends_at, e.available_until) as ends_at, t.parts, t.part_names
  from public.live_exams e
  cross join lateral (
    select max(tl.ends_at) as ends_at, count(*)::integer as parts, string_agg(s.label, ' · ' order by s.seq) as part_names
    from public.live_exam_timeline(e.id) tl join public.live_exam_sections s on s.id = tl.section_id
  ) t
  where e.status = 'published' and e.practice_student_id is null and greatest(t.ends_at, e.available_until) > now()
  order by e.starts_at
  limit least(greatest(coalesce(p_limit, 5), 1), 100);
$function$;

-- Public results and top rankers: real exams only (practice marks never enter a ranking).
create or replace function public.live_exams_open_results()
 returns table(id uuid, title text, test_title text, starts_at timestamp with time zone, ends_at timestamp with time zone)
 language sql stable security definer set search_path to 'pg_catalog', 'public'
as $function$
  select e.id, e.title, public.live_exam_result_group(e.title), e.starts_at, t.ends_at
  from public.live_exams e
  cross join lateral (select max(tl.ends_at) as ends_at from public.live_exam_timeline(e.id) tl) t
  where e.status = 'published' and e.practice_student_id is null and coalesce(e.results_at, t.ends_at) <= now()
    and exists (select 1 from public.live_exam_section_attempts a where a.exam_id = e.id);
$function$;

-- Start (or carry on with) a practice try of a closed live exam. Returns the practice copy's id.
create or replace function public.start_practice_exam(p_source_exam_id uuid)
 returns uuid
 language plpgsql security definer set search_path to 'pg_catalog', 'public'
as $function$
declare
  src public.live_exams%rowtype;
  v_id uuid;
  v_length integer;
  v_today integer;
begin
  if auth.uid() is null or not public.is_active_word_efficiency_student() then raise exception 'active student account required'; end if;
  select * into src from public.live_exams where id = p_source_exam_id and status = 'published' and practice_student_id is null;
  if not found then raise exception 'this exam is not available for practice'; end if;
  if now() < coalesce(src.available_until, src.starts_at + interval '1 day') then
    raise exception 'this exam is still live: practice opens after it closes';
  end if;
  select sum(duration_seconds + gap_after_seconds) into v_length from public.live_exam_sections where exam_id = src.id;
  if v_length is null then raise exception 'this exam is not available for practice'; end if;

  -- A try of this exam that is not over yet (not started, or its parts still running) is carried on, so pressing
  -- the button twice or coming back to the list never makes a second copy.
  select e.id into v_id
    from public.live_exams e
   where e.practice_of = src.id and e.practice_student_id = auth.uid() and e.status = 'published' and e.available_until > now()
     and (not exists (select 1 from public.live_exam_student_starts st where st.exam_id = e.id and st.student_id = auth.uid())
          or (select max(tl.ends_at) from public.live_exam_timeline_for_student(e.id, auth.uid()) tl) > now())
   order by e.created_at desc
   limit 1;
  if v_id is not null then return v_id; end if;

  select count(*) into v_today from public.live_exams where practice_student_id = auth.uid() and created_at > now() - interval '1 day';
  if v_today >= 20 then raise exception 'You can start 20 practice tries a day. Try again tomorrow.'; end if;

  insert into public.live_exams(title, pattern, starts_at, results_at, status, instructions, created_by, available_until, results_delay_minutes, practice_of, practice_student_id)
  values (left('Practice: ' || src.title, 160), src.pattern, now(), null, 'published', src.instructions, auth.uid(),
          now() + make_interval(secs => v_length) + interval '1 hour', 0, src.id, auth.uid())
  returning id into v_id;
  insert into public.live_exam_sections(exam_id, seq, kind, language, label, test_id, duration_seconds, gap_after_seconds, max_marks)
  select v_id, seq, kind, language, label, test_id, duration_seconds, gap_after_seconds, max_marks
    from public.live_exam_sections where exam_id = src.id;
  return v_id;
end
$function$;

revoke all on function public.start_practice_exam(uuid) from public, anon;
grant execute on function public.start_practice_exam(uuid) to authenticated;

commit;

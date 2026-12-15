-- Home page Live Exam section (owner, 15 Dec 2026): a signed-in student sees their own rank in the latest live exam
-- whose results are open ("Your rank: #23 · 78.40 / 100"). Same test, batches and ranking as
-- public_live_exam_results(null) (migration 202611022000): all batches together, a student's better batch counts.
-- Returns nothing when the student did not sit that exam.
create or replace function public.my_latest_live_exam_rank()
returns table(test_title text, rank integer, total numeric, max_total numeric, takers integer)
language sql stable security definer set search_path = pg_catalog, public as $$
  with chosen as (
    select x.test_title from public.public_live_exams_with_results() x limit 1
  ),
  exams as (
    select o.* from public.live_exams_open_results() o join chosen c on c.test_title = o.test_title
  ),
  first_exam as (select e.id from exams e order by e.starts_at limit 1),
  parts as (
    select sum(s.max_marks) as max_total from public.live_exam_sections s join first_exam f on f.id = s.exam_id
  ),
  per_exam as (
    select a.student_id, sum(coalesce(a.marks, 0)) as total
    from public.live_exam_section_attempts a join exams e on e.id = a.exam_id
    group by a.student_id, e.id
  ),
  best as (select p.student_id, max(p.total) as total from per_exam p join public.profiles pr on pr.id = p.student_id group by p.student_id),
  ranked as (
    select b.student_id, b.total, (rank() over (order by b.total desc))::integer as rnk, (count(*) over ())::integer as takers from best b
  )
  select c.test_title, r.rnk, round(r.total, 2), pa.max_total, r.takers
  from ranked r cross join chosen c cross join parts pa
  where auth.uid() is not null and r.student_id = auth.uid();
$$;
revoke all on function public.my_latest_live_exam_rank() from public;
grant execute on function public.my_latest_live_exam_rank() to authenticated;

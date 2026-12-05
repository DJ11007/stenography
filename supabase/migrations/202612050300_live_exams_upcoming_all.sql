-- Home page "Upcoming live exams" (owner, 5 Dec 2026): show ALL upcoming exams in a scroll box (was at most 10), and
-- keep an exam that is open per student (available_until) listed until it closes. Before, an exam opening 5:00 am
-- dropped off the list at 5:49 am (end of its fixed timeline) although students could still sit it until the next
-- morning, so the exam running today was missing from the home page.
create or replace function public.public_live_exams_upcoming(p_limit integer default 5)
returns table(id uuid, title text, starts_at timestamptz, ends_at timestamptz, parts integer, part_names text)
language sql
stable security definer
set search_path to 'pg_catalog', 'public'
as $function$
  select e.id, e.title, e.starts_at, greatest(t.ends_at, e.available_until) as ends_at, t.parts, t.part_names
  from public.live_exams e
  cross join lateral (
    select max(tl.ends_at) as ends_at, count(*)::integer as parts, string_agg(s.label, ' · ' order by s.seq) as part_names
    from public.live_exam_timeline(e.id) tl join public.live_exam_sections s on s.id = tl.section_id
  ) t
  where e.status = 'published' and greatest(t.ends_at, e.available_until) > now()
  order by e.starts_at
  limit least(greatest(coalesce(p_limit, 5), 1), 100);
$function$;

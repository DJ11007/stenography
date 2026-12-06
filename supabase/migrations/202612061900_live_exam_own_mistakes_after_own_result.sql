-- Live exam Word / Excel: a student sees "Why marks were cut" and "How to do it" on their OWN answer copy as soon as
-- their own result opens (all parts of the exam handed in + the exam's results delay), not only after the exam has
-- closed for every student (owner, 6 Dec 2026: "the students who has attempted the test now they should be able to
-- see the result copy ... only their copy not other student"). Only the attempt's own student (or an admin) ever
-- gets the reasons -- unchanged.
begin;

create or replace function public.efficiency_reasons_visible(p_kind text, p_attempt_id uuid)
returns boolean language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $function$
declare v_student uuid; v_published timestamptz; v_live boolean; v_starts timestamptz; v_ends timestamptz; v_exam record;
begin
  if public.is_aal2_admin() then return true; end if;
  if p_kind = 'word' then
    select a.student_id, a.result_published_at, t.is_live, t.live_starts_at, t.live_ends_at into v_student, v_published, v_live, v_starts, v_ends
      from public.word_efficiency_attempts a join public.word_efficiency_tests t on t.id = a.test_id where a.id = p_attempt_id;
  else
    select a.student_id, a.result_published_at, t.is_live, t.live_starts_at, t.live_ends_at into v_student, v_published, v_live, v_starts, v_ends
      from public.excel_efficiency_attempts a join public.excel_efficiency_tests t on t.id = a.test_id where a.id = p_attempt_id;
  end if;
  if v_student is null or v_student is distinct from auth.uid() or v_published is null then return false; end if;
  if coalesce(v_live, false) and now() >= v_starts and now() < v_ends then return false; end if;
  -- A live exam that used this attempt: open once THIS student's own result is open -- every part handed in, plus
  -- the exam's results delay (the same moment the exam page shows them their marks).
  for v_exam in
    select e.id, e.results_delay_minutes from public.live_exam_section_attempts sa join public.live_exams e on e.id = sa.exam_id
     where sa.attempt_id = p_attempt_id and sa.student_id = v_student
  loop
    if exists (select 1 from public.live_exam_sections s
                where s.exam_id = v_exam.id
                  and not exists (select 1 from public.live_exam_section_attempts x where x.section_id = s.id and x.student_id = v_student)) then
      return false;
    end if;
    if now() < (select max(x.submitted_at) from public.live_exam_section_attempts x where x.exam_id = v_exam.id and x.student_id = v_student)
               + make_interval(mins => coalesce(v_exam.results_delay_minutes, 0)) then
      return false;
    end if;
  end loop;
  return true;
end;
$function$;

commit;

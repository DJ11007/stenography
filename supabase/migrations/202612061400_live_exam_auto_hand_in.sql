begin;

-- Live exams: Word / Excel parts are handed in by the website itself (owner, 6 Dec 2026, after Lokendra's power cut in
-- Live Exam 21 left his autosaved Excel sheet unsubmitted).
-- Before: a part was handed in only from the student's own screen (time up, Submit, or Final Submit within 15 minutes
-- of the last part). A power or internet cut near the end left the autosaved answer unsubmitted and the part unmarked.
-- Now: once a part's time is over, the student's attempt of that part (started during the part) is submitted from its
-- last autosave -- the same submit functions and marking as a normal hand-in -- and linked to the part.
-- Runs when the exam is opened: the student's exam page, the admin results page / CSV and the public live results
-- (no scheduler in this database). p_exam_id null = every exam that started in the last 3 days.
create or replace function public.hand_in_overdue_live_efficiency(p_exam_id uuid default null)
returns integer language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  r record;
  v_attempt record;
  v_marks numeric;
  v_claims text := current_setting('request.jwt.claims', true);
  v_done integer := 0;
begin
  for r in
    select st.exam_id, st.student_id, tl.section_id, tl.kind, tl.test_id, tl.max_marks, tl.starts_at, tl.ends_at
    from public.live_exams e
    join public.live_exam_student_starts st on st.exam_id = e.id
    cross join lateral public.live_exam_timeline_for_student(e.id, st.student_id) tl
    where (p_exam_id is null and e.starts_at > now() - interval '3 days' and e.starts_at < now() or e.id = p_exam_id)
      and e.status = 'published'
      and tl.kind in ('word', 'excel')
      and now() > tl.ends_at + interval '2 minutes'
      and not exists (select 1 from public.live_exam_section_attempts la where la.section_id = tl.section_id and la.student_id = st.student_id)
  loop
    if r.kind = 'word' then
      select a.id, a.status, a.started_at, a.selected_duration_seconds, a.document_autosave into v_attempt
      from public.word_efficiency_attempts a
      where a.student_id = r.student_id and a.test_id = r.test_id and a.started_at between r.starts_at - interval '1 minute' and r.ends_at
      order by a.started_at desc limit 1;
      continue when not found;
    else
      select a.id, a.status, a.started_at, a.selected_duration_seconds, a.document_autosave into v_attempt
      from public.excel_efficiency_attempts a
      where a.student_id = r.student_id and a.test_id = r.test_id and a.started_at between r.starts_at - interval '1 minute' and r.ends_at
      order by a.started_at desc limit 1;
    end if;
    continue when not found;

    if v_attempt.status = 'active' then
      -- Only past the attempt's own time (+ the submit functions' 90 s grace), where they take the last autosave.
      continue when now() <= v_attempt.started_at + make_interval(secs => v_attempt.selected_duration_seconds) + interval '91 seconds';
      begin
        -- The submit functions act for the signed-in student (auth.uid()); act as this student for this one call.
        perform set_config('request.jwt.claims', jsonb_build_object('sub', r.student_id, 'role', 'authenticated')::text, true);
        if r.kind = 'word' then
          perform public.submit_word_efficiency_document(v_attempt.id, coalesce(v_attempt.document_autosave, '{}'::jsonb));
        else
          perform public.submit_excel_efficiency_document(v_attempt.id, coalesce(v_attempt.document_autosave, '{}'::jsonb));
        end if;
        perform set_config('request.jwt.claims', coalesce(v_claims, ''), true);
      exception when others then
        perform set_config('request.jwt.claims', coalesce(v_claims, ''), true);
        continue;
      end;
    end if;

    if r.kind = 'word' then
      select nullif(a.result->>'marks', '')::numeric into v_marks from public.word_efficiency_attempts a where a.id = v_attempt.id and a.status in ('submitted', 'completed');
    else
      select nullif(a.result->>'marks', '')::numeric into v_marks from public.excel_efficiency_attempts a where a.id = v_attempt.id and a.status in ('submitted', 'completed');
    end if;
    continue when not found;
    insert into public.live_exam_section_attempts (exam_id, section_id, student_id, attempt_id, marks)
    values (r.exam_id, r.section_id, r.student_id, v_attempt.id, least(v_marks, r.max_marks))
    on conflict (section_id, student_id) do nothing;
    if found then v_done := v_done + 1; end if;
  end loop;
  perform set_config('request.jwt.claims', coalesce(v_claims, ''), true);
  return v_done;
end $$;

revoke all on function public.hand_in_overdue_live_efficiency(uuid) from public;
grant execute on function public.hand_in_overdue_live_efficiency(uuid) to anon, authenticated, service_role;

commit;

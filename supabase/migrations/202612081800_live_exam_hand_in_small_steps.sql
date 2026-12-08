begin;

-- Live exams: the automatic Word / Excel hand-in works in small steps (Live Exam 23, 8 Dec 2026).
-- Before: one call handed in every overdue part of the exam in one go. When the database was slow, the call ran past
-- the request's statement timeout; a cancelled statement is not caught by "exception when others", so the WHOLE call
-- was undone -- every student's hand-in, every time a page was opened -- and 8 Excel parts stayed unmarked for 5 minutes.
-- Now:
--  * at most 3 parts are submitted per call, and no new one is started after 4 seconds, so a call always finishes and
--    keeps what it handed in (the next page open / poll does the rest);
--  * the calling student's own parts come first;
--  * two calls never work on the same student's part at once (a per-part advisory lock; the other call skips it).
-- Same submit functions and marking as before (marks come from the last autosave, as before).
create or replace function public.hand_in_overdue_live_efficiency(p_exam_id uuid default null)
returns integer language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  r record;
  v_attempt record;
  v_marks numeric;
  v_claims text := current_setting('request.jwt.claims', true);
  v_me uuid := auth.uid();
  v_done integer := 0;
  v_submits integer := 0;
  v_began timestamptz := clock_timestamp();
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
    order by (st.student_id = v_me) desc nulls last, tl.ends_at
  loop
    exit when v_submits >= 3 or clock_timestamp() - v_began > interval '4 seconds';
    -- Another call is already handing in this part: leave it to that one.
    continue when not pg_try_advisory_xact_lock(hashtextextended(r.section_id::text || ':' || r.student_id::text, 0));

    if r.kind = 'word' then
      select a.id, a.status, a.started_at, a.selected_duration_seconds, a.document_autosave into v_attempt
      from public.word_efficiency_attempts a
      where a.student_id = r.student_id and a.test_id = r.test_id and a.started_at between r.starts_at - interval '1 minute' and r.ends_at
      order by a.started_at desc limit 1;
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
      v_submits := v_submits + 1;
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

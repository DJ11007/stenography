begin;

-- Live exam health report (8 Dec 2026): after an exam, show the admin every part that may have gone wrong for a student
-- BEFORE students complain (Live Exam 23: late-opening parts, lost last-minute work, missing parts were only found from
-- complaints and server logs).
--
-- 1. Word / Excel attempts now record, on the server's clock (the lab PCs' clocks are wrong):
--      last_autosave_at  when the last autosave reached the database;
--      submit_source     'student' = the sheet the student's Submit sent was marked,
--                        'autosave' = the Submit came too late, so the last autosave was marked.
-- 2. live_exam_health(exam): one row per possible problem (admins only).

alter table public.excel_efficiency_attempts add column if not exists last_autosave_at timestamptz, add column if not exists submit_source text;
alter table public.word_efficiency_attempts add column if not exists last_autosave_at timestamptz, add column if not exists submit_source text;

-- Each function is patched in place (only the UPDATE gains a column); the migration fails if a line is not found.
do $$
declare
  f record;
  v_def text;
begin
  for f in select * from (values
    ('public.autosave_excel_efficiency_document(uuid,jsonb)',
     'set document_autosave=p_document,updated_at=now() where',
     'set document_autosave=p_document,updated_at=now(),last_autosave_at=now() where'),
    ('public.autosave_word_efficiency_document(uuid,jsonb)',
     'set document_autosave=p_document,updated_at=now()where',
     'set document_autosave=p_document,updated_at=now(),last_autosave_at=now() where'),
    ('public.submit_excel_efficiency_document(uuid,jsonb)',
     'status = ''submitted'', submitted_at = now(), updated_at = now()',
     'status = ''submitted'', submitted_at = now(), updated_at = now(), submit_source = case when now() <= attempt_record.started_at + make_interval(secs => attempt_record.selected_duration_seconds) + interval ''180 seconds'' then ''student'' else ''autosave'' end'),
    ('public.submit_word_efficiency_document(uuid,jsonb)',
     'status=''submitted'',submitted_at=now(),updated_at=now()where',
     'status=''submitted'',submitted_at=now(),updated_at=now(),submit_source=case when now()<=attempt_record.started_at+make_interval(secs=>attempt_record.selected_duration_seconds)+interval ''180 seconds'' then ''student'' else ''autosave'' end where')
  ) as t(fn, old_text, new_text) loop
    v_def := pg_get_functiondef(f.fn::regprocedure);
    if position(f.old_text in v_def) = 0 then raise exception 'line not found in %', f.fn; end if;
    execute replace(v_def, f.old_text, f.new_text);
  end loop;
end $$;

-- The report. Issues, most serious first:
--   missing        the part's time is over (+4 min) and it has no marks (opened = an attempt exists but was not handed in)
--   lost_work      Word / Excel marked from the last autosave, which reached the server 30+ s before the part's end
--   opened_late    typing: the student had 30+ s less than the part's time (and did not finish early);
--                  Word / Excel: the attempt started 60+ s after the part began
--   changed        marks were changed by an admin (a backup row exists) or awarded without an attempt
create or replace function public.live_exam_health(p_exam_id uuid)
returns table(student_id uuid, student_name text, seq integer, part text, kind text, issue text, detail text, marks numeric, max_marks numeric)
language plpgsql stable security definer set search_path = pg_catalog, public as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
  with slots as (
    select st.student_id, tl.section_id, tl.seq, tl.label, tl.kind, tl.test_id, tl.duration_seconds, tl.max_marks, tl.starts_at, tl.ends_at
    from public.live_exam_student_starts st
    cross join lateral public.live_exam_timeline_for_student(st.exam_id, st.student_id) tl
    where st.exam_id = p_exam_id
  ), parts as (
    select s.*, la.attempt_id, la.marks as live_marks,
      ta.result as typing_result, ta.submitted_at as typing_submitted,
      coalesce(xa.started_at, wa.started_at) as eff_started,
      coalesce(xa.selected_duration_seconds, wa.selected_duration_seconds) as eff_duration,
      coalesce(xa.submit_source, wa.submit_source) as eff_source,
      coalesce(xa.last_autosave_at, wa.last_autosave_at) as eff_last_save,
      (la.section_id is not null) as has_marks,
      exists (select 1 from public.zz_live_exam_reset_backup b where b.exam_id = p_exam_id and b.row_data->>'section_id' = s.section_id::text and b.row_data->>'student_id' = s.student_id::text) as was_changed,
      case when s.kind = 'excel' then exists (select 1 from public.excel_efficiency_attempts a where a.student_id = s.student_id and a.test_id = s.test_id and a.started_at between s.starts_at - interval '1 minute' and s.ends_at)
           when s.kind = 'word' then exists (select 1 from public.word_efficiency_attempts a where a.student_id = s.student_id and a.test_id = s.test_id and a.started_at between s.starts_at - interval '1 minute' and s.ends_at)
           else false end as eff_opened
    from slots s
    left join public.live_exam_section_attempts la on la.section_id = s.section_id and la.student_id = s.student_id
    left join public.test_attempts ta on s.kind = 'typing' and ta.id = la.attempt_id
    left join public.excel_efficiency_attempts xa on s.kind = 'excel' and xa.id = la.attempt_id
    left join public.word_efficiency_attempts wa on s.kind = 'word' and wa.id = la.attempt_id
  ), found as (
    select p.*, 1 as rank, 'missing'::text as issue,
      case when p.eff_opened then 'Opened but never handed in or marked' else 'No marks for this part' end as detail
    from parts p where not p.has_marks and now() > p.ends_at + interval '4 minutes'
    union all
    select p.*, 2, 'lost_work',
      'Marked from the last autosave' || coalesce(' at ' || to_char(p.eff_last_save at time zone 'Asia/Kolkata', 'HH24:MI:SS') || ', '
        || greatest(0, extract(epoch from (least(p.ends_at, p.eff_started + make_interval(secs => p.eff_duration)) - p.eff_last_save)))::int || ' s before the part ended', ' (no autosave time recorded)')
    from parts p where p.has_marks and p.eff_source = 'autosave'
      and (p.eff_last_save is null or p.eff_last_save < least(p.ends_at, p.eff_started + make_interval(secs => p.eff_duration)) - interval '30 seconds')
    union all
    select p.*, 3, 'opened_late',
      'Had ' || (p.typing_result->>'elapsedSeconds') || ' s of ' || p.duration_seconds || ' s'
    from parts p where p.kind = 'typing' and p.has_marks
      and (p.typing_result->>'elapsedSeconds') ~ '^[0-9]+(\.[0-9]+)?$'
      and (p.typing_result->>'elapsedSeconds')::numeric < p.duration_seconds - 30
      and p.typing_submitted >= p.ends_at - interval '15 seconds'
    union all
    select p.*, 3, 'opened_late',
      'Opened ' || extract(epoch from (p.eff_started - p.starts_at))::int || ' s after the part began'
    from parts p where p.kind in ('word', 'excel') and p.has_marks and p.eff_started > p.starts_at + interval '60 seconds'
    union all
    select p.*, 4, 'changed',
      case when p.attempt_id = '00000000-0000-0000-0000-000000000000'::uuid then 'Marks awarded (no attempt)' else 'Marks changed by an admin' end
    from parts p where p.has_marks and (p.was_changed or p.attempt_id = '00000000-0000-0000-0000-000000000000'::uuid)
  )
  select f.student_id, coalesce(nullif(trim(pr.full_name), ''), 'Student'), f.seq, f.label, f.kind, f.issue, f.detail, f.live_marks, f.max_marks
  from found f left join public.profiles pr on pr.id = f.student_id
  order by f.rank, f.seq, 2;
end $$;

revoke all on function public.live_exam_health(uuid) from public, anon;
grant execute on function public.live_exam_health(uuid) to authenticated;

commit;

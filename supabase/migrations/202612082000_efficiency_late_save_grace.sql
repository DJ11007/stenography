begin;

-- Word / Excel: a save or Submit that the student sent in time is no longer thrown away when it reaches the database
-- late (Live Exam 23, 8 Dec 2026).
-- Before: the autosave was refused if the database got to it even one second after the attempt's time ran out, and
-- Submit kept the student's sheet only within 90 seconds; past that it fell back to the last autosave. During the
-- 4:53-5:11 PM slowdown requests took up to 141 seconds to reach the database, so saves sent before the end were
-- refused and papers were marked on a copy from a minute earlier (Q11-Q15 "done but gone").
-- Now: autosave and Submit are both accepted up to 3 minutes past the attempt's time. The editor stops editing at the
-- deadline itself, so this only lets in what was sent in time. The automatic hand-in waits the same 3 minutes
-- before it falls back to the last autosave.
-- Each function is patched in place (only the time check changes); the migration fails if a check is not found.
do $$
declare
  f record;
  v_def text;
  v_new text;
begin
  for f in select * from (values
    ('public.autosave_excel_efficiency_document(uuid,jsonb)',
     'if now()>attempt_record.started_at+make_interval(secs=>attempt_record.selected_duration_seconds) then raise exception ''autosave deadline expired''',
     'if now()>attempt_record.started_at+make_interval(secs=>attempt_record.selected_duration_seconds)+interval ''180 seconds'' then raise exception ''autosave deadline expired'''),
    ('public.autosave_word_efficiency_document(uuid,jsonb)',
     'if now()>attempt_record.started_at+make_interval(secs=>attempt_record.selected_duration_seconds)then raise exception''autosave deadline expired''',
     'if now()>attempt_record.started_at+make_interval(secs=>attempt_record.selected_duration_seconds)+interval ''180 seconds''then raise exception''autosave deadline expired'''),
    ('public.submit_excel_efficiency_document(uuid,jsonb)',
     'make_interval(secs => attempt_record.selected_duration_seconds) + interval ''90 seconds''',
     'make_interval(secs => attempt_record.selected_duration_seconds) + interval ''180 seconds'''),
    ('public.submit_word_efficiency_document(uuid,jsonb)',
     'make_interval(secs=>attempt_record.selected_duration_seconds)+interval ''90 seconds''',
     'make_interval(secs=>attempt_record.selected_duration_seconds)+interval ''180 seconds'''),
    ('public.hand_in_overdue_live_efficiency(uuid)',
     'make_interval(secs => v_attempt.selected_duration_seconds) + interval ''91 seconds''',
     'make_interval(secs => v_attempt.selected_duration_seconds) + interval ''181 seconds''')
  ) as t(fn, old_text, new_text) loop
    v_def := pg_get_functiondef(f.fn::regprocedure);
    if position(f.old_text in v_def) = 0 then
      raise exception 'time check not found in %', f.fn;
    end if;
    v_new := replace(v_def, f.old_text, f.new_text);
    execute v_new;
  end loop;
end $$;

commit;

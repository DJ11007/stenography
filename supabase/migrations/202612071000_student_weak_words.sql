-- My Improvement Plan: weak words that are remembered until they are strong (owner, 7 Dec 2026).
-- Every word a student types wrong in the Improvement Plan drill is kept here. A word is "strong" once it has been
-- typed right on 3 different days (India time) since it was last typed wrong; typing it wrong again starts it over.
-- Words not yet strong come back in the next days' drills. Students read their own rows; only the drill's
-- record_drill_words() writes them. Admins (AAL2) read every student's, for the admin copy of the plan.

create table if not exists public.student_weak_words (
  student_id uuid not null references auth.users(id) on delete cascade,
  language text not null check (language in ('Hindi', 'English')),
  word text not null check (char_length(word) between 1 and 60),
  typed text check (typed is null or char_length(typed) <= 80),
  wrong_count integer not null default 0,
  right_count integer not null default 0,
  right_days integer not null default 0,
  last_right_day date,
  last_wrong_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (student_id, language, word)
);

alter table public.student_weak_words enable row level security;

drop policy if exists "student_weak_words read own" on public.student_weak_words;
create policy "student_weak_words read own" on public.student_weak_words
  for select to authenticated using (student_id = (select auth.uid()) or public.is_aal2_admin());

revoke all on public.student_weak_words from anon;
revoke insert, update, delete on public.student_weak_words from authenticated;
grant select on public.student_weak_words to authenticated;

-- p_wrong: [{ "word": "...", "typed": "..." }]; p_right: words typed right (only the student's mistake words are sent).
create or replace function public.record_drill_words(p_language text, p_wrong jsonb, p_right text[])
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public' as $function$
declare
  v_student uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_item jsonb;
  v_word text;
begin
  if v_student is null then raise exception 'sign in required'; end if;
  if p_language not in ('Hindi', 'English') then raise exception 'unknown language'; end if;
  if jsonb_typeof(coalesce(p_wrong, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_wrong, '[]'::jsonb)) > 500 or coalesce(array_length(p_right, 1), 0) > 500 then
    raise exception 'too many words';
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_wrong, '[]'::jsonb)) loop
    v_word := btrim(v_item->>'word');
    continue when v_word is null or v_word = '' or char_length(v_word) > 60;
    insert into public.student_weak_words as w (student_id, language, word, typed, wrong_count, right_days, last_wrong_at)
    values (v_student, p_language, v_word, left(v_item->>'typed', 80), 1, 0, now())
    on conflict (student_id, language, word) do update
      set wrong_count = w.wrong_count + 1, right_days = 0, typed = coalesce(excluded.typed, w.typed), last_wrong_at = now(), updated_at = now();
  end loop;

  foreach v_word in array coalesce(p_right, '{}'::text[]) loop
    v_word := btrim(v_word);
    continue when v_word is null or v_word = '' or char_length(v_word) > 60;
    insert into public.student_weak_words as w (student_id, language, word, right_count, right_days, last_right_day)
    values (v_student, p_language, v_word, 1, 1, v_today)
    on conflict (student_id, language, word) do update
      set right_count = w.right_count + 1,
          right_days = w.right_days + case when w.last_right_day is distinct from v_today then 1 else 0 end,
          last_right_day = v_today, updated_at = now();
  end loop;

  return (select jsonb_build_object(
    'weak', count(*) filter (where right_days = 0),
    'improving', count(*) filter (where right_days between 1 and 2),
    'strong', count(*) filter (where right_days >= 3))
    from public.student_weak_words where student_id = v_student and language = p_language);
end;
$function$;

revoke all on function public.record_drill_words(text, jsonb, text[]) from public, anon;
grant execute on function public.record_drill_words(text, jsonb, text[]) to authenticated;

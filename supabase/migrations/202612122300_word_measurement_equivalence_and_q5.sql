-- Word grading: spacing / indent / line-spacing values are compared as MEASUREMENTS, not as text.
-- "0.58in" = "41.76pt" = "1.4732cm" (PAGE LAYOUT > Indent stores cm), "0.0pt" = "0pt", line spacing "3.1" = "3.10".
-- Applies to every Word test, now and later. Both ways of removing space after a paragraph (Home > Line Spacing >
-- Remove Space After Paragraph, or Paragraph dialog > After 0) save "0pt" and were already accepted; the dry run found
-- no past answer that was marked wrong only because of its unit, so no other marks change from this.
--
-- Live Exam 27 Word Q5 (remove space after paragraph 2 + first line indent 0.58): the owner gave Q5 to Lokesh Kumar
-- Meena, Lokesh Kharol and Meenu Verma (12 Dec 2026), who say they removed the space after. Raise-only, backed up,
-- logged; results and section marks updated.
-- Dry run (12 Dec, rolled back): 3 students, Q5 0 -> 1.66 each.
begin;

create or replace function public.word_efficiency_values_equivalent(actual jsonb, expected jsonb, ignore_case boolean)
returns boolean language plpgsql immutable set search_path to 'pg_catalog', 'public' as $fn$
declare a text; e text;
begin
  if actual is not distinct from expected
     or (public.word_efficiency_zeroish(actual) and public.word_efficiency_zeroish(expected))
     or (jsonb_typeof(actual) = 'string' and jsonb_typeof(expected) = 'string' and (
          replace(actual#>>'{}', chr(160), ' ') = replace(expected#>>'{}', chr(160), ' ')
          or (coalesce(ignore_case, false) and lower(replace(actual#>>'{}', chr(160), ' ')) = lower(replace(expected#>>'{}', chr(160), ' '))))) then
    return true;
  end if;
  if jsonb_typeof(actual) not in ('string', 'number') or jsonb_typeof(expected) not in ('string', 'number') then return false; end if;
  a := replace(btrim(actual#>>'{}'), ' ', ''); e := replace(btrim(expected#>>'{}'), ' ', '');
  -- Two lengths (spacing / indent): the same measurement in any unit counts, within half a point.
  -- "0.58in" = "41.76pt" = "1.4732cm"; "0.0pt" = "0pt" (Live Exam 27, 12 Dec 2026).
  if a ~* '^-?([0-9]+(\.[0-9]+)?|\.[0-9]+)(pt|px|in|cm|mm)?$' and e ~* '^-?([0-9]+(\.[0-9]+)?|\.[0-9]+)(pt|px|in|cm|mm)$' then
    if a !~* '[a-z]$' then return false; end if;  -- a bare number is not a length
    return abs(public.word_efficiency_canonical_measurement(to_jsonb(lower(a)), 'length')
             - public.word_efficiency_canonical_measurement(to_jsonb(lower(e)), 'length')) <= 0.5;
  end if;
  -- Two plain numbers (line spacing "3.1" = "3.10" = 3.1).
  if a ~ '^-?([0-9]+(\.[0-9]+)?|\.[0-9]+)$' and e ~ '^-?([0-9]+(\.[0-9]+)?|\.[0-9]+)$' then
    return abs(a::numeric - e::numeric) < 0.0005;
  end if;
  return false;
exception when others then
  return false;
end
$fn$;

create table if not exists public.zz_word_q5_fix_backup (
  question_score_id uuid primary key, attempt_id uuid, old_awarded numeric, old_comment text, backed_up_at timestamptz default now());
alter table public.zz_word_q5_fix_backup enable row level security;

create temporary table remarked (student text, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare a record; v_total numeric; maximum numeric; passing numeric;
begin
  for a in
    select x.id, x.result, q.id score_id, q.question_id, q.awarded_marks, q.maximum_marks, q.teacher_comment,
           coalesce(p.full_name, x.student_id::text) name
      from public.word_efficiency_attempts x
      join public.word_efficiency_question_scores q on q.attempt_id = x.id and q.question_number = 5
      left join public.profiles p on p.id = x.student_id
     where x.id in ('3a23bdbe-a739-4515-92d3-d8323066d62c',   -- Lokesh Kumar Meena, Live Exam 27 Word
                    'd7fc5bdd-dd45-4749-bf96-1802f4a67ff8',   -- Lokesh Kharol, Live Exam 27 Word
                    'ca281fc8-09fe-414c-a5cd-4b071631d06d')   -- Meenu Verma, Live Exam 27 Word
       and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005
  loop
    insert into public.zz_word_q5_fix_backup (question_score_id, attempt_id, old_awarded, old_comment)
      values (a.score_id, a.id, a.awarded_marks, a.teacher_comment) on conflict (question_score_id) do nothing;
    update public.word_efficiency_question_scores
       set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
             else 'Full marks: given by the teacher for Q5 (space after removed). (Re-marked)' end
     where id = a.score_id;
    insert into public.word_efficiency_grade_changes (attempt_id, question_id, old_awarded, new_awarded, source, reason)
      values (a.id, a.question_id, a.awarded_marks, a.maximum_marks, 'regrade',
              'Q5 space after: owner gave full marks (Live Exam 27, 12 Dec 2026)');
    select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.id;
    insert into remarked values (a.name, a.awarded_marks, a.maximum_marks, v_total);
  end loop;
end $$;

select student, old_marks || ' -> ' || new_marks as q5, total as new_word_marks from remarked order by student;

commit;

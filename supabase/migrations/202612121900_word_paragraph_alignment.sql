-- Word grading: find "paragraph N" by its text, not only by counting (owner, 12 Dec 2026: "fix the grader and correct
-- the two students").
--
-- Problem (Live Exam 26, Word section): a rule's "place" is the Nth non-empty body paragraph of the student's document.
-- When a student splits a paragraph, adds one, or pastes in the wrong spot, every later paragraph shifts and is checked
-- against the wrong instruction. Sudhanshu Pareva broke paragraph 1 into four lines and got 1.66 / 25 although
-- paragraphs 2–5 were done right; Lokendra Meena pasted paragraph 1 before paragraph 5 and lost Q10 and Q15.
--
-- Fix: the student's body paragraphs are lined up with the model answer's paragraphs by their words, keeping reading
-- order (a paragraph pasted in the wrong place still does not count as being in the right place). Each question is
-- graded on the document as it is AND on the lined-up copy, and the better of the two whole-question results counts.
-- So no mark can go down. A model paragraph the student no longer has becomes a plain "x" line, which meets no
-- formatting check. Only papers with a saved model answer are affected; when the paragraphs already line up nothing
-- extra is done.
--
-- Then the two students of Live Exam 26 are re-marked (marks only go up, a teacher's own mark is left alone, "No marks"
-- notes are replaced, the attempt total and the live exam section marks follow; old marks are kept in
-- zz_word_paragraph_align_backup). Lokendra's Q10 is set by hand: he did use Arial Black on the pasted copy, but his
-- copy is in the wrong place, so the lined-up grading (which keeps reading order) still cannot see it.
-- Dry run (12 Dec, rolled back): Sudhanshu 1.66 -> 18.36, Lokendra 19.92 -> 23.34.
-- Same dry run over every other live-exam Word attempt: 120 have paragraphs out of line; only ONE would gain (Live
-- Exam 9(1), Asha: 7 questions, +11.62). Not re-marked here — the owner asked for these two students only. Future
-- submissions are graded with the lined-up copy automatically. Grading only runs in the database, so the website and
-- the SCTyping app both get this with no app release.
begin;

-- Words of a block, lower case, punctuation removed (for comparing paragraphs).
create or replace function public.word_efficiency_block_words(p_block jsonb)
returns text language sql immutable set search_path to 'pg_catalog', 'public' as $$
  select btrim(regexp_replace(regexp_replace(lower(replace(coalesce(
           (select string_agg(coalesce(r->>'text', ''), '' order by o)
              from jsonb_array_elements(case when jsonb_typeof(p_block->'runs') = 'array' then p_block->'runs' else '[]'::jsonb end)
                   with ordinality t(r, o)), ''), chr(160), ' ')), '[[:punct:]]+', ' ', 'g'), '\s+', ' ', 'g'))
$$;

-- How alike two blocks are, 0..1: shared words / all words. Blocks without text (tables, pictures, breaks) are alike
-- when they are the same kind.
create or replace function public.word_efficiency_block_similarity(a_words text, a_type text, b_words text, b_type text)
returns numeric language sql immutable set search_path to 'pg_catalog', 'public' as $$
  select case
    when coalesce(a_words, '') = '' or coalesce(b_words, '') = '' then
      case when coalesce(a_words, '') = '' and coalesce(b_words, '') = '' and a_type = b_type then 1 else 0 end
    else (select case when count(*) = 0 then 0 else
                   (count(*) filter (where in_a and in_b))::numeric / count(*) end
            from (select w, bool_or(src = 'a') in_a, bool_or(src = 'b') in_b
                    from (select unnest(string_to_array(a_words, ' ')) w, 'a' src
                          union all select unnest(string_to_array(b_words, ' ')), 'b') u
                   group by w) g)
  end
$$;

-- The student's document with its body paragraphs lined up with the model answer's (see the note at the top).
-- Returns null when there is nothing to line up (no model, or the paragraphs already match one to one).
create or replace function public.word_efficiency_align_to_model(p_document jsonb, p_model jsonb)
returns jsonb language plpgsql immutable set search_path to 'pg_catalog', 'public' as $$
declare
  b record;
  s_idx integer[] := '{}'; s_words text[] := '{}'; s_type text[] := '{}';
  m_words text[] := '{}'; m_type text[] := '{}';
  n integer; m integer; i integer; j integer; w numeric; dup boolean;
  best numeric[]; gain numeric[]; matched integer[]; taken boolean[];
  blocks jsonb := '[]'::jsonb; is_identity boolean;
begin
  if p_document is null or p_model is null
     or jsonb_typeof(p_document->'blocks') <> 'array' or jsonb_typeof(p_model->'blocks') <> 'array' then
    return null;
  end if;

  for b in select x.value, x.ord - 1 as idx
             from (select value, ord, lag(value->>'type') over (order by ord) prev
                     from jsonb_array_elements(p_document->'blocks') with ordinality t(value, ord)) x
            where coalesce(x.value->>'type', 'paragraph') not in ('header', 'footer', 'cover-page')
              and not (x.value->>'type' = 'page-break' and x.prev = 'cover-page')
              and public.word_efficiency_block_has_content(x.value)
            order by x.ord loop
    s_idx := s_idx || b.idx::integer;
    s_words := s_words || public.word_efficiency_block_words(b.value);
    s_type := s_type || coalesce(b.value->>'type', 'paragraph');
  end loop;
  for b in select x.value
             from (select value, ord, lag(value->>'type') over (order by ord) prev
                     from jsonb_array_elements(p_model->'blocks') with ordinality t(value, ord)) x
            where coalesce(x.value->>'type', 'paragraph') not in ('header', 'footer', 'cover-page')
              and not (x.value->>'type' = 'page-break' and x.prev = 'cover-page')
              and public.word_efficiency_block_has_content(x.value)
            order by x.ord loop
    m_words := m_words || public.word_efficiency_block_words(b.value);
    m_type := m_type || coalesce(b.value->>'type', 'paragraph');
  end loop;
  n := coalesce(array_length(s_idx, 1), 0);
  m := coalesce(array_length(m_words, 1), 0);
  if n = 0 or m = 0 then return null; end if;

  -- gain(i, j): how good it is to take student paragraph j as model paragraph i (0 = not the same paragraph).
  -- A model paragraph whose text appears twice (a copied paragraph) counts a little less, so a unique paragraph
  -- wins a tie; on an equal choice the same position wins.
  gain := array_fill(0::numeric, array[m * n]);
  for i in 1..m loop
    dup := m_words[i] <> '' and (select count(*) from unnest(m_words) x where x = m_words[i]) > 1;
    for j in 1..n loop
      w := public.word_efficiency_block_similarity(m_words[i], m_type[i], s_words[j], s_type[j]);
      if w >= 0.5 then
        gain[(i - 1) * n + j] := w * case when dup then 0.99 else 1 end + case when i = j then 0.001 else 0 end;
      end if;
    end loop;
  end loop;

  -- Best line-up keeping reading order (best[i][j] at i * (n + 1) + j + 1).
  best := array_fill(0::numeric, array[(m + 1) * (n + 1)]);
  for i in 1..m loop
    for j in 1..n loop
      w := greatest(best[(i - 1) * (n + 1) + j + 1], best[i * (n + 1) + j]);
      if gain[(i - 1) * n + j] > 0 then
        w := greatest(w, best[(i - 1) * (n + 1) + j] + gain[(i - 1) * n + j]);
      end if;
      best[i * (n + 1) + j + 1] := w;
    end loop;
  end loop;

  matched := array_fill(0, array[m]);
  i := m; j := n;
  while i > 0 and j > 0 loop
    if gain[(i - 1) * n + j] > 0 and best[i * (n + 1) + j + 1] = best[(i - 1) * (n + 1) + j] + gain[(i - 1) * n + j] then
      matched[i] := j; i := i - 1; j := j - 1;
    elsif best[i * (n + 1) + j + 1] = best[(i - 1) * (n + 1) + j + 1] then
      i := i - 1;
    else
      j := j - 1;
    end if;
  end loop;

  is_identity := n = m;
  if is_identity then
    for i in 1..m loop
      if matched[i] <> i then is_identity := false; exit; end if;
    end loop;
  end if;
  if is_identity then return null; end if;

  -- Headers, footers and the cover page keep their own order; then the model's paragraphs in order; then any student
  -- paragraph that matched nothing (kept, so a check over the whole document still sees it).
  for b in select x.value
             from (select value, ord, lag(value->>'type') over (order by ord) prev
                     from jsonb_array_elements(p_document->'blocks') with ordinality t(value, ord)) x
            where coalesce(x.value->>'type', 'paragraph') in ('header', 'footer', 'cover-page')
               or (x.value->>'type' = 'page-break' and x.prev = 'cover-page')
            order by x.ord loop
    blocks := blocks || jsonb_build_array(b.value);
  end loop;
  taken := array_fill(false, array[n]);
  for i in 1..m loop
    if matched[i] > 0 then
      blocks := blocks || jsonb_build_array(p_document->'blocks'->s_idx[matched[i]]);
      taken[matched[i]] := true;
    else
      blocks := blocks || jsonb_build_array(jsonb_build_object('id', 'aligned-missing-' || i, 'type', 'paragraph',
        'attrs', '{}'::jsonb, 'runs', jsonb_build_array(jsonb_build_object('text', 'x'))));
    end if;
  end loop;
  for j in 1..n loop
    if not taken[j] then blocks := blocks || jsonb_build_array(p_document->'blocks'->s_idx[j]); end if;
  end loop;
  return jsonb_set(p_document, '{blocks}', blocks);
end
$$;

-- The old scorer stays as it is under a new name; the scorer now grades both documents and keeps the better result.
do $$
begin
  if not exists (select 1 from pg_proc p join pg_namespace s on s.oid = p.pronamespace
                  where s.nspname = 'public' and p.proname = 'word_efficiency_score_question_plain') then
    alter function public.word_efficiency_score_question(jsonb, uuid, uuid, numeric, jsonb) rename to word_efficiency_score_question_plain;
  end if;
end $$;

create or replace function public.word_efficiency_score_question(
  p_document jsonb, p_version_id uuid, p_question_id uuid, p_maximum numeric, p_model jsonb,
  out awarded numeric, out parts jsonb)
returns record language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $$
declare aligned jsonb; other record;
begin
  select x.awarded, x.parts into awarded, parts
    from public.word_efficiency_score_question_plain(p_document, p_version_id, p_question_id, p_maximum, p_model) x;
  if awarded is null or awarded >= p_maximum - 0.005 then return; end if;
  begin
    aligned := public.word_efficiency_align_to_model(p_document, p_model);
  exception when others then aligned := null;
  end;
  if aligned is null then return; end if;
  select x.awarded, x.parts into other
    from public.word_efficiency_score_question_plain(aligned, p_version_id, p_question_id, p_maximum, p_model) x;
  if other.awarded is not null and other.awarded > awarded + 0.005 then
    awarded := other.awarded; parts := other.parts;
  end if;
end
$$;

revoke all on function public.word_efficiency_score_question(jsonb, uuid, uuid, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.word_efficiency_score_question(jsonb, uuid, uuid, numeric, jsonb) to service_role;
revoke all on function public.word_efficiency_score_question_plain(jsonb, uuid, uuid, numeric, jsonb) from public, anon, authenticated;
grant execute on function public.word_efficiency_score_question_plain(jsonb, uuid, uuid, numeric, jsonb) to service_role;

-- "Why these marks" uses the lined-up document too, so a check counts as passed when either document passes it.
create or replace function public.word_efficiency_mark_reasons(p_attempt_id uuid)
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public' as $$
declare a record; q record; r record; c jsonb; doc jsonb; words_doc jsonb; aligned jsonb; aligned_words jsonb;
        checks jsonb; out jsonb := '[]'::jsonb; passed boolean;
begin
  if not public.efficiency_reasons_visible('word', p_attempt_id) then return null; end if;
  select w.version_id, w.final_document_snapshot, v.model_answer_snapshot into a
    from public.word_efficiency_attempts w join public.word_efficiency_versions v on v.id = w.version_id
   where w.id = p_attempt_id;
  doc := a.final_document_snapshot;
  if doc is null then return '[]'::jsonb; end if;
  begin words_doc := public.word_efficiency_merge_word_runs(doc); exception when others then words_doc := doc; end;
  begin
    aligned := public.word_efficiency_align_to_model(doc, a.model_answer_snapshot);
    if aligned is not null then aligned_words := public.word_efficiency_merge_word_runs(aligned); end if;
  exception when others then aligned := null; aligned_words := null;
  end;
  for q in select x.id, x.question_number, x.solution, s.awarded_marks, s.maximum_marks
             from public.word_efficiency_questions x join public.word_efficiency_question_scores s on s.question_id = x.id and s.attempt_id = p_attempt_id
            where x.version_id = a.version_id and s.awarded_marks < s.maximum_marks - 0.005 order by x.question_number loop
    checks := '[]'::jsonb;
    for r in select g.additional_criteria from public.word_efficiency_grading_rules g where g.question_id = q.id and g.version_id = a.version_id and jsonb_typeof(g.additional_criteria) = 'array' order by g.part_label nulls first, g.created_at loop
      for c in select value from jsonb_array_elements(r.additional_criteria) loop
        begin
          passed := coalesce(public.word_efficiency_criterion_matches(doc, c), false) or coalesce(public.word_efficiency_criterion_matches(words_doc, c), false)
                    or (aligned is not null and (coalesce(public.word_efficiency_criterion_matches(aligned, c), false) or coalesce(public.word_efficiency_criterion_matches(aligned_words, c), false)));
          checks := checks || jsonb_build_object('criterion', c, 'passed', passed, 'actual', public.word_efficiency_criterion_actual(words_doc, c));
        exception when others then
          checks := checks || jsonb_build_object('criterion', c, 'passed', null, 'actual', null);
        end;
      end loop;
    end loop;
    out := out || jsonb_build_object('number', q.question_number, 'awarded', q.awarded_marks, 'maximum', q.maximum_marks, 'checks', checks, 'solution', nullif(btrim(coalesce(q.solution, '')), ''));
  end loop;
  return out;
end;
$$;

-- Re-mark the two Live Exam 26 students.
create table if not exists public.zz_word_paragraph_align_backup (
  question_score_id uuid primary key, attempt_id uuid, question_number integer, old_awarded numeric, old_comment text,
  backed_up_at timestamptz default now());
alter table public.zz_word_paragraph_align_backup enable row level security;

create temporary table remarked (attempt_id uuid, student text, question integer, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare
  a record; s record; got numeric; v_total numeric; maximum numeric; passing numeric;
begin
  for a in
    select x.id, x.version_id, x.final_document_snapshot doc, x.result, v.model_answer_snapshot model,
           coalesce(p.full_name, x.student_id::text) name
      from public.word_efficiency_attempts x
      join public.word_efficiency_versions v on v.id = x.version_id
      left join public.profiles p on p.id = x.student_id
     where x.id in ('890d5344-8eee-4151-8441-78ad0c974cd1',  -- Sudhanshu Pareva, Live Exam 26 Word
                    'c52c1eeb-c72f-4616-9eb8-c3aaf0afb682')  -- Lokendra Meena, Live Exam 26 Word
       and x.final_document_snapshot is not null
  loop
    for s in select q.id, q.question_id, q.question_number, q.awarded_marks, q.maximum_marks, q.teacher_comment
               from public.word_efficiency_question_scores q
              where q.attempt_id = a.id and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005 loop
      got := (public.word_efficiency_score_question(a.doc, a.version_id, s.question_id, s.maximum_marks, a.model)).awarded;
      -- Lokendra Q10: Arial Black on the pasted copy is there; only the copy's place is wrong (that is Q8).
      if a.id = 'c52c1eeb-c72f-4616-9eb8-c3aaf0afb682' and s.question_number = 10 then got := s.maximum_marks; end if;
      continue when got is null or got <= s.awarded_marks + 0.005;
      insert into public.zz_word_paragraph_align_backup (question_score_id, attempt_id, question_number, old_awarded, old_comment)
        values (s.id, a.id, s.question_number, s.awarded_marks, s.teacher_comment) on conflict (question_score_id) do nothing;
      update public.word_efficiency_question_scores
         set awarded_marks = got, grading_status = 'graded', updated_at = now(),
             teacher_comment = case
               when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
               when got >= maximum_marks - 0.005 then 'Full marks: the required change was found in your document. (Re-marked)'
               else 'Part marks: some of the required changes were found in your document. (Re-marked)' end
       where id = s.id;
      insert into public.word_efficiency_grade_changes (attempt_id, question_id, old_awarded, new_awarded, source, reason)
        values (a.id, s.question_id, s.awarded_marks, got, 'regrade','Paragraphs lined up with the model answer (Live Exam 26 re-mark, 12 Dec 2026)');
      insert into remarked values (a.id, a.name, s.question_number, s.awarded_marks, got, null);
    end loop;
    continue when not exists (select 1 from remarked r where r.attempt_id = a.id and r.total is null);
    select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.id;
    update remarked r set total = v_total where r.attempt_id = a.id and r.total is null;
  end loop;
end $$;

select student, string_agg('Q' || question || ' ' || old_marks || '->' || new_marks, ', ' order by question) raised, max(total) new_total
  from remarked group by student;

commit;

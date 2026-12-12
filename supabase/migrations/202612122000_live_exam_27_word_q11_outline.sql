-- Live Exam 27, Word section, Q11 ("paragraph 5: red Outline text effect").
-- Editor bug: Text Effects > Outline > Red, then Font dialog (Advanced > Expanded 1.15 = Q13) on the same paragraph
-- REMOVED the outline when OK was pressed (rich-document-editor.tsx, fixed 12 Dec 2026). So 16 of 17 students lost Q11
-- although they had done it; the one who kept it (Lokesh Kharol) did Q13 first. The owner confirmed the students did it.
-- Every student re-marked here used the Font dialog's character spacing on paragraph 5 (the trace of the bug).
-- Raise-only; a teacher's own mark is left alone; old marks backed up; changes logged; results and section marks updated.
-- Dry run (12 Dec, rolled back): 16 students, Q11 0 -> 1.66 each.
begin;

create table if not exists public.zz_word_outline_fix_backup (
  question_score_id uuid primary key, attempt_id uuid, question_number integer, old_awarded numeric, old_comment text,
  backed_up_at timestamptz default now());
alter table public.zz_word_outline_fix_backup enable row level security;

create temporary table remarked (attempt_id uuid, student text, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare
  a record; v_total numeric; maximum numeric; passing numeric;
begin
  for a in
    with para as (
      select x.id, blk, row_number() over (partition by x.id order by ord) rn
        from public.live_exam_sections s
        join public.live_exam_section_attempts l on l.section_id = s.id
        join public.word_efficiency_attempts x on x.id = l.attempt_id,
             jsonb_array_elements(x.final_document_snapshot->'blocks') with ordinality t(blk, ord)
       where s.exam_id = '7a83bd68-928c-4f96-9581-017928a74537' and s.seq = 3   -- Live Exam 27, Word
         and public.word_efficiency_block_has_content(blk)
         and coalesce(blk->>'type', 'paragraph') not in ('header', 'footer', 'cover-page'))
    select x.id, x.result, q.id score_id, q.question_id, q.awarded_marks, q.maximum_marks, q.teacher_comment,
           coalesce(p.full_name, x.student_id::text) name
      from para
      join public.word_efficiency_attempts x on x.id = para.id
      join public.word_efficiency_question_scores q on q.attempt_id = x.id and q.question_number = 11
      left join public.profiles p on p.id = x.student_id
     where para.rn = 5
       and q.graded_by is null and q.awarded_marks < q.maximum_marks - 0.005
       and exists (select 1 from jsonb_array_elements(para.blk->'runs') r where r->>'charSpacing' is not null and btrim(r->>'text') <> '')
  loop
    insert into public.zz_word_outline_fix_backup (question_score_id, attempt_id, question_number, old_awarded, old_comment)
      values (a.score_id, a.id, 11, a.awarded_marks, a.teacher_comment) on conflict (question_score_id) do nothing;
    update public.word_efficiency_question_scores
       set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now(),
           teacher_comment = case when teacher_comment is not null and teacher_comment not ilike 'No marks:%' then teacher_comment
             else 'Full marks: the outline was removed by an editor fault when the Font dialog was used on this paragraph. (Re-marked)' end
     where id = a.score_id;
    insert into public.word_efficiency_grade_changes (attempt_id, question_id, old_awarded, new_awarded, source, reason)
      values (a.id, a.question_id, a.awarded_marks, a.maximum_marks, 'regrade',
              'Q11 outline lost to an editor fault (Font dialog removed it), Live Exam 27 re-mark, 12 Dec 2026');
    select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = a.id;
    maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
    passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
    update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
        'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
      updated_at = now()
     where id = a.id;
    update public.live_exam_section_attempts set marks = v_total where attempt_id = a.id;
    insert into remarked values (a.id, a.name, a.awarded_marks, a.maximum_marks, v_total);
  end loop;
end $$;

select student, old_marks || ' -> ' || new_marks as q11, total as new_word_marks from remarked order by student;

commit;

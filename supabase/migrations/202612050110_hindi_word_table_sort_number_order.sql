-- Hindi Word Test 17 Q8 (sort the table by "Price", ascending) and Test 20 Q9 (sort by "Accidents", ascending).
-- Until the editor fix of 1 Dec 2026, our table Sort put numbers in TEXT order (1200, 399, 650, 7200, 8500 /
-- 1320, 1850, 2400, 710, 960) where Word sorts them as numbers. Students who sorted by the right column, keeping
-- every row together, got 0 from the (number-aware) check through no fault of their own. Found 5 Dec: 29 attempts.
--
-- A lost Q8 / Q9 gets full marks back when, in the student's first table:
--   * the sorted column still has its heading (Price / Accidents),
--   * every row is still whole (each Item / State still has its own Price / Accidents), and
--   * that column is in ascending TEXT order (exactly what the old Sort produced; a table left unsorted does not pass).
-- Marks only go up, a teacher's own mark is left alone, the "No marks" note is replaced, and the attempt total and
-- any live exam section marks follow. The check itself is unchanged (already number-aware). Safe to run again.
begin;

create temporary table remarked (student text, test text, old_marks numeric, new_marks numeric, total numeric) on commit drop;

do $$
declare
  q record; a record; v_rows jsonb; v_pairs text; v_order text; v_text_order text; v_total numeric; maximum numeric; passing numeric;
begin
  for q in select * from (values
      ('Test 17', '4e4ae391-cb8f-49af-957b-e262027b2b26'::uuid, 3, 'price',     'Keyboard=650,Monitor=8500,Mouse=399,Printer=7200,Speaker=1200'),
      ('Test 20', 'cec7e14b-bb8e-4586-b267-95a0259f978d'::uuid, 2, 'accidents', 'Delhi=710,Gujarat=1850,Haryana=1320,Punjab=960,Rajasthan=2400')
    ) t(test, question_id, col, heading, pairs) loop
    for a in select s.id score_id, s.awarded_marks, s.maximum_marks, w.id attempt_id, w.result, w.final_document_snapshot doc,
                    coalesce(p.full_name, w.student_id::text) name
               from public.word_efficiency_question_scores s
               join public.word_efficiency_attempts w on w.id = s.attempt_id
               left join public.profiles p on p.id = w.student_id
              where s.question_id = q.question_id and s.graded_by is null and s.awarded_marks < s.maximum_marks - 0.005
                and w.status in ('submitted', 'completed') and w.final_document_snapshot is not null loop
      select b->'attrs'->'rows' into v_rows from public.word_efficiency_rule_blocks(a.doc, 'table', 0) b limit 1;
      continue when v_rows is null or jsonb_typeof(v_rows) <> 'array' or lower(btrim(v_rows->0->>q.col)) is distinct from q.heading;
      select string_agg(btrim(e.value->>1) || '=' || btrim(e.value->>q.col), ',' order by btrim(e.value->>1)),
             string_agg(btrim(e.value->>q.col), '|' order by e.ord),
             string_agg(btrim(e.value->>q.col), '|' order by btrim(e.value->>q.col) collate "C")
        into v_pairs, v_order, v_text_order
        from jsonb_array_elements(v_rows) with ordinality e(value, ord) where e.ord > 1;
      continue when v_pairs is distinct from q.pairs or v_order is distinct from v_text_order;

      update public.word_efficiency_question_scores
         set awarded_marks = maximum_marks, grading_status = 'graded', updated_at = now(),
             teacher_comment = 'Full marks: the table was sorted by the right column. (Re-marked: our old Sort put numbers in text order.)'
       where id = a.score_id;
      select coalesce(sum(awarded_marks), 0) into v_total from public.word_efficiency_question_scores where attempt_id = a.attempt_id;
      maximum := coalesce(nullif(a.result->>'maximum_marks', '')::numeric, 25);
      passing := coalesce(nullif(a.result->>'passing_marks', '')::numeric, 9);
      update public.word_efficiency_attempts set result = coalesce(result, '{}'::jsonb) || jsonb_build_object(
          'marks', v_total, 'percentage', case when maximum > 0 then round(v_total * 100 / maximum, 2) else 0 end, 'passed', v_total >= passing),
        updated_at = now()
       where id = a.attempt_id;
      update public.live_exam_section_attempts set marks = v_total where attempt_id = a.attempt_id;
      insert into remarked values (a.name, q.test, a.awarded_marks, a.maximum_marks, v_total);
    end loop;
  end loop;
end $$;

select student, test, old_marks, new_marks, total from remarked order by test, student;

commit;

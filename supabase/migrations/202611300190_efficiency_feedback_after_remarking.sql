-- Word / Excel results: the automatic note under a question still said "No marks: the required change was not found"
-- after a fix re-marked it to full (or part) marks -- 243 full-mark and 24 part-mark questions (Live Exam 13-15 and
-- earlier fixes; found 30 Nov 2026 on the admin attempt page). The marks are right; only the note is changed, so it
-- matches them. A teacher's own note is never touched (only notes that start "No marks:"). Safe to run again.
begin;

create temporary table renoted (kind text, notes integer) on commit drop;

with w as (
  update public.word_efficiency_question_scores
     set teacher_comment = case when awarded_marks >= maximum_marks - 0.005
                                then 'Full marks: the required change was found in your document. (Re-marked)'
                                else 'Part marks: some of the required changes were found in your document. (Re-marked)' end,
         updated_at = now()
   where teacher_comment ilike 'No marks:%' and awarded_marks > 0
  returning 1)
insert into renoted select 'word', count(*) from w;

with x as (
  update public.excel_efficiency_question_scores
     set teacher_comment = case when awarded_marks >= maximum_marks - 0.005
                                then 'Full marks: the required change was found in your sheet. (Re-marked)'
                                else 'Part marks: some of the required changes were found in your sheet. (Re-marked)' end,
         updated_at = now()
   where teacher_comment ilike 'No marks:%' and awarded_marks > 0
  returning 1)
insert into renoted select 'excel', count(*) from x;

select kind, notes from renoted;

commit;

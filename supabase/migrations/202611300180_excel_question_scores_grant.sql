-- Admin > Excel Efficiency > an attempt showed no question list ("permission denied for table
-- excel_efficiency_question_scores"): the table was granted to anon instead of authenticated (the Word table is
-- granted to authenticated). Row level security already limits it to AAL2 admins ("AAL2 admins manage Excel scores"),
-- so this only lets the signed-in admin's own requests reach that policy -- now the same as Word. Found 30 Nov 2026
-- while adding "Why marks were cut" to the admin attempt page. Safe to run again.
begin;
grant select, insert, update, delete on public.excel_efficiency_question_scores to authenticated;
revoke all on public.excel_efficiency_question_scores from anon;
commit;

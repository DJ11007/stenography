-- Excel Formatting grows from 55 to 250 tasks (owner, 12 Dec 2026): task ids now run E01 .. E99 and E100 .. E250,
-- so the check on task_id allows two or three digits. Nothing else changes; saved progress stays as it is.
begin;

alter table public.excel_formatting_progress drop constraint excel_formatting_progress_task_id_check;
alter table public.excel_formatting_progress add constraint excel_formatting_progress_task_id_check
  check (task_id ~ '^E[0-9]{2,3}$');

commit;

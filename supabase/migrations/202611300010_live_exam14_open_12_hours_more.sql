-- RSMSSB LDC Live Exam 14: open for about 12 more hours, until 30 Nov 2026, 7:30 PM IST (14:00 UTC), for students
-- who have not attempted it yet (owner's request, 30 Nov 2026). It had closed at 07:17 IST. Each student still gets
-- their own timed attempt; students who already submitted keep their attempt and result (one attempt per student),
-- and new students' results join the same exam results after the usual results delay. Only the closing time
-- changes. Safe to run again (it never moves the closing time earlier).
update public.live_exams
   set available_until = greatest(available_until, timestamptz '2026-11-30 14:00:00+00'), updated_at = now()
 where id = '4cba2ac1-6b40-4541-a647-c406c0241e33' and title = 'RSMSSB LDC Live Exam 14';

select title, available_until at time zone 'Asia/Kolkata' as open_until_ist from public.live_exams where id = '4cba2ac1-6b40-4541-a647-c406c0241e33';

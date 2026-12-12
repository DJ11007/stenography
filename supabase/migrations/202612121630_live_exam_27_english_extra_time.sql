-- Live Exam 27 (12 Dec 2026): the 4:03 PM batch lost about 2 minutes of the English typing to an internet problem.
-- The 12 students who had not yet handed in English get 2 extra minutes: their own exam start moves 2 minutes later,
-- so English (and the break, Word and Excel after it) each end 2 minutes later for them only. Their saved Hindi marks
-- are not touched; the 5 students who had already finished are not touched.
--
-- This was done on the live database at 4:22 PM IST so it would help during the exam; this file records it. It is
-- safe to run again: each row moves only while it still has its original start time.

update public.live_exam_student_starts st
   set started_at = st.started_at + interval '2 minutes'
  from (values
    ('00c03fc4-a0cf-4d88-8048-92369dbca902'::uuid, '2026-12-12 10:33:04.379469+00'::timestamptz),
    ('06ddc9c0-1aa6-425a-b609-d44d3919f6ac', '2026-12-12 10:33:05.378423+00'),
    ('1504fa6b-0843-4e02-9373-114da665385f', '2026-12-12 10:33:33.758454+00'),
    ('299fede1-f15f-4996-a12f-48baff24d5c5', '2026-12-12 10:33:00.663548+00'),
    ('32a91c53-89cf-42c8-83ba-e4ddfd3229b2', '2026-12-12 10:33:04.987512+00'),
    ('3fe5cdee-25d2-4d55-a8d5-09852b3bd6d2', '2026-12-12 10:33:01.353384+00'),
    ('49dadc90-39d3-4042-a789-fc40e15eb27b', '2026-12-12 10:33:02.872894+00'),
    ('5876a42e-30f5-49d6-b895-174a6577f664', '2026-12-12 10:33:18.890589+00'),
    ('5bcbe1da-9b53-4928-bf46-c526998f7329', '2026-12-12 10:33:03.148934+00'),
    ('6fdd64b4-77de-4546-80d1-bec84f985b96', '2026-12-12 10:36:07.922569+00'),
    ('cc2a45e6-77bc-484f-8a4c-2409c419aece', '2026-12-12 10:33:05.384438+00'),
    ('dffea588-3df6-4621-a566-d6eeeaddc437', '2026-12-12 10:33:02.051145+00')
  ) as moved(student_id, original_start)
 where st.exam_id = '7a83bd68-928c-4f96-9581-017928a74537'
   and st.student_id = moved.student_id
   and st.started_at = moved.original_start;

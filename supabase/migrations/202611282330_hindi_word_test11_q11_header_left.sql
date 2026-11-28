-- Hindi Word EFFICIENCY TEST 11, Q11: "write "Rajasthan Tourism" in the header and put the page number on the left
-- of the footer" did not say where the header text goes (owner's report, 28 Nov 2026). The question and its solution
-- now say Left, as the Model Answer has it (and 49 of 66 saved answers; Word's Blank header puts it there). The check is
-- unchanged: the header text in any alignment is still accepted, so no student loses marks for what the question
-- did not say. Text only: no marks change. Safe to run again.
update public.word_efficiency_questions
   set instruction = 'हेडर में बाईं ओर (Left) "Rajasthan Tourism" लिखिए एवं फूटर में बाईं ओर (Left) पेज नंबर लगाइए।',
       solution = 'Insert → Header → Blank → Rajasthan Tourism लिखें (बाईं ओर / Left); Insert → Page Number → Bottom of Page → Plain Number 1 (बाईं ओर / Left).'
 where id = (select q.id from public.word_efficiency_questions q
              where q.version_id = 'aa45d050-74ec-427f-b5a0-716d0bf179e1' and q.question_number = 11);

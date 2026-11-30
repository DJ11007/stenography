-- URGENT fix (30 Nov 2026): Hindi Word Test 13's real-exam paper (202611300080) could not be started -- students got
-- "Working Matter contains unknown fields". Every attempt checks its paper's practice document first
-- (assert_word_efficiency_working_matter), and that check allowed only a fixed list of fields; the new "startDocument"
-- (a paper that starts already formatted, 202611300070) was not on it. It is now allowed, when it is an editor
-- document (schema 2); the attempt then checks that document fully as its starting document. Nothing else changes.
-- Safe to run again.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.assert_word_efficiency_working_matter(jsonb)'::regprocedure);
  if position('startDocument' in d) > 0 then return; end if; -- already done
  if position('''formattingSummary'',''warnings''])' in d) = 0 then raise exception 'assert_word_efficiency_working_matter is not as expected; not changed'; end if;
  d := replace(d, '''formattingSummary'',''warnings''])', '''formattingSummary'',''warnings'',''startDocument''])');
  d := replace(d, 'raise exception ''Working Matter contains unknown fields'';end if;',
    'raise exception ''Working Matter contains unknown fields'';end if;' || E'\n' ||
    ' if p_snapshot?''startDocument'' and (jsonb_typeof(p_snapshot->''startDocument'')<>''object'' or p_snapshot->''startDocument''->>''schemaVersion''<>''2'') then raise exception ''Working Matter start document is invalid'';end if;');
  execute d;
end $$;

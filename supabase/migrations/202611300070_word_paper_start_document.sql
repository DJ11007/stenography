-- Word papers that start already formatted (owner's request, 30 Nov 2026): the real RSMSSB LDC papers (3 and 4 Sept
-- 2019) ask to REMOVE formatting the paper already has -- the watermark, the header, the page colour, the page
-- border, the page number, an emboss/double strikethrough. A paper's practice document (working_matter_snapshot) may
-- now carry "startDocument": a complete editor document (schema 2) with that formatting, built in the real editor.
-- It is then every attempt's starting document (a new attempt opens it) and the "untouched paper" every check is
-- tested against. Papers without startDocument -- every paper so far -- are unchanged. Safe to run again.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.word_efficiency_initial_editor_document(jsonb)'::regprocedure);
  if position('startDocument' in d) > 0 then return; end if; -- already done
  if d !~ 'declare editor_blocks jsonb;\s*begin' then raise exception 'word_efficiency_initial_editor_document is not as expected; not changed'; end if;
  execute regexp_replace(d, 'declare editor_blocks jsonb;(\s*)begin',
    E'declare editor_blocks jsonb;\\1begin\n -- A paper that starts already formatted: its own complete starting document.\n if jsonb_typeof(m->''startDocument'')=''object'' and m->''startDocument''->>''schemaVersion''=''2'' then return m->''startDocument'';end if;');
end $$;

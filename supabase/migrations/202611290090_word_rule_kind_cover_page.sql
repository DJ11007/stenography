-- Word marking: a check may now name kind "cover-page" (e.g. {"rule":"run","kind":"cover-page","props":{}} -- the
-- student added a Cover Page). Migration 202611290080 taught the marking to find the cover page, but the rule-shape
-- check (assert_word_efficiency_rule_criterion, used by the grading_rules check constraint) still allowed only
-- header/footer/body/table/any, so the new Hindi Word Test 13 paper was refused (29 Nov 2026). Only adds one allowed
-- word; every saved rule stays valid and no mark changes. Safe to run again.
do $$
declare d text;
begin
  d := pg_get_functiondef('public.assert_word_efficiency_rule_criterion'::regproc);
  if position('''cover-page''' in d) > 0 then return; end if; -- already done
  if position('not in(''header'',''footer'',''body'',''table'',''any'')' in d) = 0 then
    raise exception 'assert_word_efficiency_rule_criterion is not as expected; not changed';
  end if;
  execute replace(d, 'not in(''header'',''footer'',''body'',''table'',''any'')', 'not in(''header'',''footer'',''body'',''table'',''any'',''cover-page'')');
end $$;

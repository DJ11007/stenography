-- Word marking: a Cover Page (INSERT > Cover Page) is not body text. Checks find "the 2nd paragraph" by counting the
-- body's blocks that hold text, and the cover page (it has a title) and the page break it adds after itself were
-- counted as the first two -- so a student who rightly added a cover page had every paragraph check moved (found
-- building the new Hindi Word Test 13, 29 Nov 2026). Both are now left out of the body: the cover page, and a page
-- break directly after it. Every other page break counts exactly as before (the "Page Break before the table" checks
-- of Hindi Tests 5-20 count it as a block). A check can ask for the cover page with kind "cover-page"
-- (e.g. {"rule":"run","kind":"cover-page","props":{}}: a cover page with any text). No saved answer, rule or test used a
-- cover page before (checked), so no mark changes. Safe to run again.
create or replace function public.word_efficiency_rule_blocks(document jsonb, block_kind text, block_place integer)
returns setof jsonb language sql immutable set search_path to 'pg_catalog', 'public' as $function$
 select ranked.value from (
  select listed.value,row_number() over (order by listed.ord)-1 as place
  from (
   select block_item.value,block_item.ord,lag(block_item.value->>'type') over (order by block_item.ord) as previous_type
   from jsonb_array_elements(case when jsonb_typeof(document->'blocks')='array' then document->'blocks' else '[]'::jsonb end) with ordinality as block_item(value,ord)
  ) listed
  where case coalesce(block_kind,'body')
   when 'header' then listed.value->>'type'='header'
   when 'footer' then listed.value->>'type'='footer'
   when 'table' then listed.value->>'type'='table'
   when 'cover-page' then listed.value->>'type'='cover-page'
   when 'any' then true
   else coalesce(listed.value->>'type','paragraph') not in ('header','footer','cover-page')
     and not (listed.value->>'type'='page-break' and listed.previous_type='cover-page')
     and public.word_efficiency_block_has_content(listed.value)
  end) as ranked
 where block_place is null or ranked.place=block_place
 order by ranked.place
$function$;

create or replace function public.word_efficiency_kind_rank_target(document jsonb, target text, block_kind text, block_place integer)
returns text language plpgsql immutable set search_path to 'pg_catalog', 'public' as $function$
declare parts text[];found_index integer;
begin
 parts:=string_to_array(coalesce(target,''),'.');
 if parts[1]<>'blocks' or coalesce(array_length(parts,1),0)<3 or parts[2] !~ '^[0-9]+$' then return target;end if;
 select ranked.ord-1 into found_index from(
  select listed.ord,row_number()over(order by listed.ord)as place
  from (
   select block_item.value,block_item.ord,lag(block_item.value->>'type') over (order by block_item.ord) as previous_type
   from jsonb_array_elements(coalesce(document->'blocks','[]'::jsonb))with ordinality as block_item(value,ord)
  ) listed
  where case block_kind
   when 'header' then listed.value->>'type'='header'
   when 'footer' then listed.value->>'type'='footer'
   when 'cover-page' then listed.value->>'type'='cover-page'
   else coalesce(listed.value->>'type','paragraph') not in('header','footer','cover-page')
     and not (listed.value->>'type'='page-break' and listed.previous_type='cover-page')
     and public.word_efficiency_block_has_content(listed.value)
  end)as ranked where ranked.place=block_place+1;
 if found_index is null then return null;end if;
 parts[2]:=found_index::text;
 return array_to_string(parts,'.');
end $function$;

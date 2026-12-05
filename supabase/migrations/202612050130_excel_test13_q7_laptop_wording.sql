-- English Excel Test 13 Q7: the question said "Laptops sold", but the sheet's Product column says "Laptop"; 5 students
-- wrote "Laptops" in their SUMIFS and got 0. Owner's decision (5 Dec 2026): reword the question so it names the exact
-- product; no marks change for earlier attempts. The check (N2 = 10592.5 with a formula) is unchanged. Safe to run again.
begin;

update public.excel_efficiency_questions
   set instruction = 'In cell N2 find the total Net Amount of the product "Laptop" sold in the North region using SUMIFS.'
 where id = 'cd26ad64-c2d2-45e1-b5db-50e88328184b'
   and instruction = 'In cell N2 find the total Net Amount of Laptops sold in the North region using SUMIFS.';

select question_number, instruction from public.excel_efficiency_questions where id = 'cd26ad64-c2d2-45e1-b5db-50e88328184b';

commit;

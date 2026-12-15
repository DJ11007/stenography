-- Selected students ("success stories") managed from Admin > Selected students instead of being written into the code
-- (owner, 15 Dec 2026: "when new students get a job I will upload their pictures and details"). Shown in the home page
-- carousel and on the "Account created" page (running photo strip + floating reviews). Photos go to the public
-- success-story-photos bucket; the first eight students keep their photos in the website's own /public folder.
create table if not exists public.success_stories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  image_url text not null check (char_length(image_url) between 2 and 500),
  image_alt text not null default '' check (char_length(image_alt) <= 200),
  selection text not null default '' check (char_length(selection) <= 160),
  badge text not null default '' check (char_length(badge) <= 60),
  stats jsonb not null default '[]'::jsonb check (jsonb_typeof(stats) = 'array' and jsonb_array_length(stats) <= 8),
  review text not null default '' check (char_length(review) <= 1200),
  sort_order integer not null default 100,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists success_stories_order_idx on public.success_stories (is_published, sort_order, created_at);
alter table public.success_stories enable row level security;

drop policy if exists "Anyone reads published success stories" on public.success_stories;
create policy "Anyone reads published success stories" on public.success_stories for select to anon, authenticated using (is_published);
drop policy if exists "AAL2 admins manage success stories" on public.success_stories;
create policy "AAL2 admins manage success stories" on public.success_stories for all to authenticated using (public.is_aal2_admin()) with check (public.is_aal2_admin());
grant select on public.success_stories to anon, authenticated;
grant insert, update, delete on public.success_stories to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('success-story-photos', 'success-story-photos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "AAL2 admins manage success story photos" on storage.objects;
create policy "AAL2 admins manage success story photos" on storage.objects for all to authenticated
  using (bucket_id = 'success-story-photos' and public.is_aal2_admin()) with check (bucket_id = 'success-story-photos' and public.is_aal2_admin());

-- The eight students the website showed until now, in the same order (only when the list is still empty).
insert into public.success_stories (name, image_url, image_alt, selection, badge, stats, review, sort_order)
select * from (values
  ('Anil Bairwa', '/student-anil-bairwa.jpeg', 'Anil Bairwa, selected in Rajasthan High Court LDC 2022 Re-exam', 'Selected in Rajasthan High Court LDC 2022 Re-exam', 'High Court LDC', '[["Final marks", "309"], ["Efficiency", "45 out of 50"], ["Posting", "District and Sessions Judge Court, Bundi"]]'::jsonb, 'नंबर 1—बस उम्मीदवार मेहनत करने वाला होना चाहिए।', 10),
  ('Dharmendra Verma', '/student-dharmendra-verma.png', 'Dharmendra Verma, ICDS Jaipur UDC', '2018 Vacancy · Joined ICDS Jaipur in June 2020', 'Promoted to UDC in 2025', '[["Paper 1", "63 marks"], ["Paper 2", "65 marks"], ["Skill test", "92 marks"], ["Department", "ICDS, Jaipur"]]'::jsonb, 'यह टाइपिंग इंस्टीट्यूट सीखने के लिए एक बेहतरीन जगह है। यहाँ का माहौल बहुत अच्छा और पढ़ाई के लिए अनुकूल है। ट्यूटर का पढ़ाने का तरीका सरल, प्रभावी और समझने में आसान है। वे हर विद्यार्थी पर व्यक्तिगत ध्यान देते हैं और गलतियों को धैर्यपूर्वक सुधारते हैं। सही मार्गदर्शन और नियमित अभ्यास से मेरी टाइपिंग स्पीड और एक्यूरेसी में काफी सुधार हुआ। मैं इस इंस्टीट्यूट और ट्यूटर की जरूर सिफारिश करूँगा।', 20),
  ('Deepak', '/student-deepak.jpeg', 'Deepak at the Sub-Registrar office in Sikar', 'Informatics Assistant (IA), 2023 Batch', 'Posted in home district', '[["Final marks", "78.32 out of 100"], ["Typing test", "Qualified"], ["Department", "Registration and Stamps"], ["Posting", "Sub-Registrar, Sikar Collectorate"]]'::jsonb, 'मैंने 3–4 टाइपिंग क्लासेज जॉइन कीं, लेकिन फीस से लेकर मार्गदर्शन और मोटिवेशन तक आपके जैसा शिक्षक नहीं मिला। आप मेरे लिए बड़े भाई जैसे हैं। आपके साथ बिताया समय जीवनभर याद रहेगा, सर/भैया।', 30),
  ('Mansingh Meena', '/student-mansingh-meena.jpeg', 'Mansingh Meena at the Chief Minister Office, Rajasthan', 'RSSB Clerk Grade II & Junior Assistant, 2024', 'Joined September 2025', '[["Final marks", "216"], ["Paper", "142 marks"], ["Skill test", "74 marks"], ["Post", "Clerk Grade II"], ["Department", "CMO Secretariat"], ["District", "Sawai Madhopur"]]'::jsonb, 'Great coaching with excellent faculty and proper guidance. The study material and test series were very helpful. Highly recommended!', 40),
  ('Neeraj Verma', '/student-neeraj-verma-enhanced.png', 'Neeraj Verma, UDC at Government Girls College Tonk', 'Junior Assistant Recruitment, 2018', 'Currently UDC', '[["Total marks", "197"], ["Written", "110 marks"], ["Skill typing", "87 marks"], ["Department", "College Education"], ["Office", "Government Girls College, Tonk"]]'::jsonb, 'किताबों से निकालकर, दुनिया की समझ दिलाई; आपकी ही सीख ने हमें ये मंजिल दिलाई। आज लग गई नौकरी, तो झुकता है सिर मेरा; गुरु Ajay Sir के आशीर्वाद से रोशन हुआ सवेरा।', 50),
  ('Pushpendra', '/student-pushpendra.jpeg', 'Pushpendra, selected from the 2018 recruitment', '2018 Recruitment · Posted in 2020', 'Selected', '[["Written marks", "100+"], ["Typing efficiency", "92"]]'::jsonb, 'आप तो बेस्ट हो ही, सर। मैं शुरुआत में टाइपिंग छोड़ देता, लेकिन आपने ही हिम्मत दी थी। आपका बहुत धन्यवाद। उस समय अगर हिम्मत हार जाता तो चयन नहीं हो पाता।', 60),
  ('Rakesh Meena', '/student-rakesh-meena-enhanced.png', 'Rakesh Meena, Informatics Assistant at SDM Office Sirohi', 'Informatics Assistant, 2023', 'Joined 18 August 2025', '[["Final marks", "68.66%"], ["Department", "SDM Office, Sirohi"], ["Posting district", "Sirohi"]]'::jsonb, 'सर, 15 अगस्त का झंडारोहण आज भी नहीं भूल सकता। चीफ गेस्ट भी आपने मुझे ही बनाया और मुझसे झंडारोहण करवाया। आपने उस समय जो साथ दिया, वह हमेशा याद रहेगा।', 70),
  ('Vishal Lodwal', '/student-vishal-lodwal-enhanced.png', 'Vishal Lodwal, Informatics Assistant at Karauli Collectorate', 'Informatics Assistant, 2025 Batch', 'Revenue Department', '[["Final marks", "82.83 out of 100"], ["Department", "Revenue Department"], ["Posting", "Karauli Collectorate"]]'::jsonb, 'Thank you so much, Sir. आपने टाइपिंग टेस्ट के लिए मेरी बहुत मदद की। मैं Samradhi Classes का बहुत आभारी हूँ।', 80)
) as seed(name, image_url, image_alt, selection, badge, stats, review, sort_order)
where not exists (select 1 from public.success_stories);

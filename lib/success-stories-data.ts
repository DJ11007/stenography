// The selected students shown on the home page carousel and the "Account created" page. Since 15 Dec 2026 they are
// managed in Admin > Selected students (table success_stories, migration 202612151600); this list is the fallback
// used until that migration is applied or if the database cannot be read.
export type SuccessStory = { id?: string; name: string; image: string; imageAlt: string; selection: string; badge: string; stats: readonly (readonly [string, string])[]; review: string };

export const FALLBACK_SUCCESS_STORIES: readonly SuccessStory[] = [
  {
    name: "Anil Bairwa",
    image: "/student-anil-bairwa.jpeg",
    imageAlt: "Anil Bairwa, selected in Rajasthan High Court LDC 2022 Re-exam",
    selection: "Selected in Rajasthan High Court LDC 2022 Re-exam",
    badge: "High Court LDC",
    stats: [["Final marks", "309"], ["Efficiency", "45 out of 50"], ["Posting", "District and Sessions Judge Court, Bundi"]],
    review: "नंबर 1—बस उम्मीदवार मेहनत करने वाला होना चाहिए।",
  },
  {
    name: "Dharmendra Verma",
    image: "/student-dharmendra-verma.png",
    imageAlt: "Dharmendra Verma, ICDS Jaipur UDC",
    selection: "2018 Vacancy · Joined ICDS Jaipur in June 2020",
    badge: "Promoted to UDC in 2025",
    stats: [["Paper 1", "63 marks"], ["Paper 2", "65 marks"], ["Skill test", "92 marks"], ["Department", "ICDS, Jaipur"]],
    review: "यह टाइपिंग इंस्टीट्यूट सीखने के लिए एक बेहतरीन जगह है। यहाँ का माहौल बहुत अच्छा और पढ़ाई के लिए अनुकूल है। ट्यूटर का पढ़ाने का तरीका सरल, प्रभावी और समझने में आसान है। वे हर विद्यार्थी पर व्यक्तिगत ध्यान देते हैं और गलतियों को धैर्यपूर्वक सुधारते हैं। सही मार्गदर्शन और नियमित अभ्यास से मेरी टाइपिंग स्पीड और एक्यूरेसी में काफी सुधार हुआ। मैं इस इंस्टीट्यूट और ट्यूटर की जरूर सिफारिश करूँगा।",
  },
  {
    name: "Deepak",
    image: "/student-deepak.jpeg",
    imageAlt: "Deepak at the Sub-Registrar office in Sikar",
    selection: "Informatics Assistant (IA), 2023 Batch",
    badge: "Posted in home district",
    stats: [["Final marks", "78.32 out of 100"], ["Typing test", "Qualified"], ["Department", "Registration and Stamps"], ["Posting", "Sub-Registrar, Sikar Collectorate"]],
    review: "मैंने 3–4 टाइपिंग क्लासेज जॉइन कीं, लेकिन फीस से लेकर मार्गदर्शन और मोटिवेशन तक आपके जैसा शिक्षक नहीं मिला। आप मेरे लिए बड़े भाई जैसे हैं। आपके साथ बिताया समय जीवनभर याद रहेगा, सर/भैया।",
  },
  {
    name: "Mansingh Meena",
    image: "/student-mansingh-meena.jpeg",
    imageAlt: "Mansingh Meena at the Chief Minister Office, Rajasthan",
    selection: "RSSB Clerk Grade II & Junior Assistant, 2024",
    badge: "Joined September 2025",
    stats: [["Final marks", "216"], ["Paper", "142 marks"], ["Skill test", "74 marks"], ["Post", "Clerk Grade II"], ["Department", "CMO Secretariat"], ["District", "Sawai Madhopur"]],
    review: "Great coaching with excellent faculty and proper guidance. The study material and test series were very helpful. Highly recommended!",
  },
  {
    name: "Neeraj Verma",
    image: "/student-neeraj-verma-enhanced.png",
    imageAlt: "Neeraj Verma, UDC at Government Girls College Tonk",
    selection: "Junior Assistant Recruitment, 2018",
    badge: "Currently UDC",
    stats: [["Total marks", "197"], ["Written", "110 marks"], ["Skill typing", "87 marks"], ["Department", "College Education"], ["Office", "Government Girls College, Tonk"]],
    review: "किताबों से निकालकर, दुनिया की समझ दिलाई; आपकी ही सीख ने हमें ये मंजिल दिलाई। आज लग गई नौकरी, तो झुकता है सिर मेरा; गुरु Ajay Sir के आशीर्वाद से रोशन हुआ सवेरा।",
  },
  {
    name: "Pushpendra",
    image: "/student-pushpendra.jpeg",
    imageAlt: "Pushpendra, selected from the 2018 recruitment",
    selection: "2018 Recruitment · Posted in 2020",
    badge: "Selected",
    stats: [["Written marks", "100+"], ["Typing efficiency", "92"]],
    review: "आप तो बेस्ट हो ही, सर। मैं शुरुआत में टाइपिंग छोड़ देता, लेकिन आपने ही हिम्मत दी थी। आपका बहुत धन्यवाद। उस समय अगर हिम्मत हार जाता तो चयन नहीं हो पाता।",
  },
  {
    name: "Rakesh Meena",
    image: "/student-rakesh-meena-enhanced.png",
    imageAlt: "Rakesh Meena, Informatics Assistant at SDM Office Sirohi",
    selection: "Informatics Assistant, 2023",
    badge: "Joined 18 August 2025",
    stats: [["Final marks", "68.66%"], ["Department", "SDM Office, Sirohi"], ["Posting district", "Sirohi"]],
    review: "सर, 15 अगस्त का झंडारोहण आज भी नहीं भूल सकता। चीफ गेस्ट भी आपने मुझे ही बनाया और मुझसे झंडारोहण करवाया। आपने उस समय जो साथ दिया, वह हमेशा याद रहेगा।",
  },
  {
    name: "Vishal Lodwal",
    image: "/student-vishal-lodwal-enhanced.png",
    imageAlt: "Vishal Lodwal, Informatics Assistant at Karauli Collectorate",
    selection: "Informatics Assistant, 2025 Batch",
    badge: "Revenue Department",
    stats: [["Final marks", "82.83 out of 100"], ["Department", "Revenue Department"], ["Posting", "Karauli Collectorate"]],
    review: "Thank you so much, Sir. आपने टाइपिंग टेस्ट के लिए मेरी बहुत मदद की। मैं Samradhi Classes का बहुत आभारी हूँ।",
  },
];

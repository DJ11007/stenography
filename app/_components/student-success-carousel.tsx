"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

// Also the running strip on the "Account created" page (app/signup/pending-approval/signup-showcase.tsx).
export const SUCCESS_STUDENTS = [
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
] as const;
const students = SUCCESS_STUDENTS;

export function StudentSuccessCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const student = students[active];
  const show = (index: number) => setActive((index + students.length) % students.length);

  useEffect(() => {
    if (paused || students.length < 2) return;
    const timer = window.setInterval(() => setActive((current) => (current + 1) % students.length), 5000);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section aria-label="Student success stories" className="h-full overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-sm">
      {/* Real bug found live while verifying the reorg below: the prev/
          next arrows sit at the card's vertical center (top-1/2), which
          used to land on the photo (harmless to overlap slightly) but
          now lands on the stats grid, cutting off "Final marks" text
          under the button. Left/right padding widened (p-5/p-7 ->
          separate px-14/16, py unchanged) so no text content reaches
          under either 44px arrow circle at any card height. */}
      <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }} className="relative min-w-0 h-full px-14 py-5 sm:px-16 sm:py-7">
        <button type="button" onClick={() => show(active - 1)} aria-label="Previous student" className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-blue-700/90 text-white shadow-lg transition hover:scale-110 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>
        <button type="button" onClick={() => show(active + 1)} aria-label="Next student" className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-blue-700/90 text-white shadow-lg transition hover:scale-110 hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"><svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg></button>
        {/* Real requested follow-up: the card used to grow/shrink to fit
            whichever student's testimonial happened to be showing, so the
            whole row (this card + the Top Rankers columns beside it, see
            app/page.tsx) visibly resized every time the carousel
            auto-rotated. Fixed by no longer letting the testimonial's own
            length affect this card's height at all: the header row and
            stats stay their natural size, and the blockquote is `flex-1
            min-h-0 overflow-y-auto` -- it fills whatever space is left
            (which is now constant, since nothing here still varies by
            slide) and only scrolls internally in the rare case a
            testimonial doesn't fit, rather than resizing the card around
            it. min-h-0 matters here for the same reason min-w-0 mattered
            for the leaderboard row's name truncation -- a flex child
            can't shrink below its content's intrinsic size (here, the
            full unwrapped text height) without it, so overflow-y-auto
            would otherwise never actually engage. */}
        <article key={student.name} aria-live="polite" className="student-slide flex h-full flex-col">
          {/* Real requested reorganization: the photo moves to the
              top-right corner at its same visual size (w-44/aspect-[4/5],
              unchanged) instead of a left-hand column, freeing the area
              to its left and below for the heading/name/course info,
              with the full stats grid and testimonial spanning the whole
              card width beneath. `flex-col-reverse` + `sm:flex-row` is a
              deliberate trick: on mobile (single column) the LAST DOM
              child renders visually first, so the photo still appears
              above the text exactly like before; at `sm:` it becomes a
              normal left-to-right row (text left, photo right) --
              achieving "top-right on desktop, stacks cleanly on mobile"
              without two different layouts to maintain. object-cover
              keeps every student's photo cropped to the same frame
              regardless of their source image's own proportions. */}
          <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-black uppercase tracking-widest text-green-700">Student success story</p>
              <h2 className="mt-2 text-2xl font-black text-slate-950">{student.name}</h2>
              <p className="mt-1 font-bold text-blue-700">{student.selection}</p>
              <span className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800">{student.badge}</span>
            </div>
            <Image src={student.image} alt={student.imageAlt} width={1024} height={1280} className="mx-auto aspect-[4/5] w-44 shrink-0 rounded-2xl object-cover object-top shadow-md sm:mx-0"/>
          </div>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">{student.stats.map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-black text-slate-950">{value}</dd></div>)}</dl>
          <blockquote className="mt-4 min-h-0 w-full flex-1 overflow-y-auto rounded-xl border-l-4 border-amber-400 bg-amber-50 p-4 text-sm font-semibold leading-7 text-slate-800">“{student.review}”</blockquote>
        </article>
      </div>
      <style jsx>{`@keyframes student-slide-in{from{opacity:0;transform:translateX(48px)}to{opacity:1;transform:translateX(0)}}.student-slide{animation:student-slide-in .45s ease-out}@media(prefers-reduced-motion:reduce){.student-slide{animation:none}}`}</style>
    </section>
  );
}

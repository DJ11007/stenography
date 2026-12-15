import Link from "next/link";
import Image from "next/image";
import { LiveResultsByLanguage } from "./_components/live-results-by-language";
import { LiveTestTopRankers } from "./_components/live-test-top-rankers";
import { SiteFooter } from "./_components/site-footer";
import { SiteHeader } from "./_components/site-header";
import { getSuccessStories } from "@/lib/success-stories";
import { FeedbackSection } from "./_components/feedback-section";
import { WhatsAppButton } from "./_components/whatsapp-button";
import type { Metadata } from "next";
import { JsonLd } from "./_components/json-ld";
import { BASE_OPEN_GRAPH, HOME_FAQS, SITE_DESCRIPTION, SITE_TAGLINE, SITE_TITLE_BRAND, coursesJsonLd, faqJsonLd } from "@/lib/seo";
import { ALL_EXAMS } from "@/lib/seo-exams";
import { liveExamRunningNow } from "@/lib/live-exam";
import { HomeNextExam } from "./_components/home-next-exam";
import { HomeTabs } from "./_components/home-tabs";
import { ExamFinder } from "./_components/exam-finder";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getHomePublicData } from "@/lib/home-public-cache";

const COURSES = [
  {
    title: "Hindi & English Typing",
    icon: "keyboard",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-700",
    description: "Learn English typing, Kruti Dev and Unicode Hindi with speed and accuracy.",
    points: ["Kruti Dev, Mangal & DevLys fonts", "Remington Gail & InScript layouts", "Timed speed & accuracy drills"],
    href: "/typing/learn",
    cta: "Start learning",
  },
  {
    title: "Efficiency",
    icon: "gauge",
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-700",
    description: "Build practical computer efficiency skills for competitive examinations.",
    points: ["MS Word document editing tests", "Exam-format working matter", "Instant accuracy scoring"],
    href: "/typing/word-efficiency",
    cta: "Practice efficiency",
  },
  {
    title: "Stenography",
    icon: "mic",
    iconBg: "bg-violet-100",
    iconColor: "text-violet-700",
    description: "Complete shorthand and transcription training.",
    points: ["Dictation at exam speeds", "Hindi & English transcription", "SSC, RSSB & High Court patterns"],
    href: "/typing/stenography",
    cta: "Practice stenography",
  },
] as const;

type IconName = (typeof COURSES)[number]["icon"];

const POPULAR_EXAMS = ["/typing-test/rajasthan-ldc", "/typing-test/rajasthan-high-court-ldc", "/typing-test/rajasthan-deo", "/typing-test/rssb-informatics-assistant", "/typing-test/ssc-chsl", "/typing-test/ssc-cgl", "/typing-test/dsssb-ldc", "/typing-test/delhi-police-hcm", "/typing-test/supreme-court-jca", "/stenography-test/rsmssb-steno", "/stenography-test/rajasthan-hc-steno", "/stenography-test/ssc-steno-c", "/stenography-test/ssc-steno-cd", "/typing-test/mp-cpct"];
const istDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });
const istDateTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const RESULT_CARD_TONES = { blue: "border-blue-200 bg-blue-50 text-blue-900", violet: "border-violet-200 bg-violet-50 text-violet-900", emerald: "border-emerald-200 bg-emerald-50 text-emerald-900" } as const;
function MyResultCard({ label, tone, href, title, metrics }: { label: string; tone: keyof typeof RESULT_CARD_TONES; href: string; title: string; metrics: [string, string][] }) {
  return (
    <Link href={href} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 transition hover:shadow-sm ${RESULT_CARD_TONES[tone]}`}>
      <div>
        <p className="text-xs font-black uppercase tracking-wide opacity-70">{label}</p>
        <p className="mt-0.5 font-black text-slate-950">{title}</p>
      </div>
      <div className="flex flex-wrap gap-4">
        {metrics.map(([metricLabel, value]) => (
          <div key={metricLabel} className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wide opacity-70">{metricLabel}</p>
            <p className="font-black text-slate-950">{value}</p>
          </div>
        ))}
      </div>
    </Link>
  );
}
function Icon({ name, className }: { name: IconName; className: string }) {
  const common = {
    "aria-hidden": true,
    focusable: false,
    viewBox: "0 0 24 24",
    className: `h-6 w-6 ${className}`,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (name === "keyboard") return <svg {...common}><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6 14h12"/></svg>;
  if (name === "gauge") return <svg {...common}><path d="M4 15a8 8 0 1 1 16 0"/><path d="M12 15l4-5"/><circle cx="12" cy="15" r="1" fill="currentColor" stroke="none"/></svg>;
  if (name === "mic") return <svg {...common}><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/></svg>;
  if (name === "flag") return <svg {...common}><path d="M5 21V4"/><path d="M5 4h13l-2.5 4L18 12H5"/></svg>;
  return <svg {...common}><path d="M12 21s7-6.5 7-11a7 7 0 1 0-14 0c0 4.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>;
}

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { ...BASE_OPEN_GRAPH, title: `${SITE_TITLE_BRAND} – ${SITE_TAGLINE}`, description: SITE_DESCRIPTION, url: "/" },
};

export default async function Home() {
  const supabase = await createClient();
  // The public lists are cached for everyone (lib/home-public-cache.ts); only the visitor's own data is read per visit.
  const [{ liveResults, topRankersEnglish, topRankersHindi, feedback, upcomingLiveExams, liveExamRankers, siteStats }, user, successStories] = await Promise.all([
    getHomePublicData(),
    getCurrentUser(),
    getSuccessStories(),
  ]);

  // Personalized "my latest result" cards, in the requested Typing ->
  // Stenography -> Efficiency order -- distinct from the anonymized
  // LiveResultsTicker below (everyone's recent live-test results); these
  // show only the CURRENT visitor's own most recent attempt in each
  // category, each linking to that attempt's full passage-vs-typed result
  // (typing/stenography: the new /typing/attempts/[id] page; efficiency:
  // the existing /typing/word-efficiency or excel-efficiency results
  // page, which already withholds marks until the teacher publishes
  // grading). Nothing renders here for a logged-out visitor.
  let typingResult: { href: string; title: string; netWpm: number; grossWpm: number } | null = null;
  let stenographyResult: { href: string; title: string; netWpm: number; passed: boolean } | null = null;
  let efficiencyResult: { href: string; title: string; subject: "Word" | "Excel"; marks: number; maximumMarks: number; passed: boolean | null } | null = null;
  if (user) {
    const [{ data: attempts }, { data: wordAttempt }, { data: excelAttempt }] = await Promise.all([
      supabase.from("test_attempts").select("id,test_id,test_version_id,result,submitted_at").eq("student_id", user.id).not("submitted_at", "is", null).order("submitted_at", { ascending: false }).limit(30),
      supabase.from("word_efficiency_attempts").select("id,result,submitted_at").eq("student_id", user.id).eq("evaluation_status", "published").order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("excel_efficiency_attempts").select("id,result,submitted_at").eq("student_id", user.id).eq("evaluation_status", "published").order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    const testIds = [...new Set((attempts ?? []).map((attempt) => attempt.test_id))];
    const { data: tests } = testIds.length ? await supabase.from("tests").select("id,mode,title").in("id", testIds) : { data: [] };
    const testMap = new Map((tests ?? []).map((test) => [test.id, test]));
    const typingAttempt = (attempts ?? []).find((attempt) => testMap.get(attempt.test_id)?.mode !== "stenography");
    const stenographyAttempt = (attempts ?? []).find((attempt) => testMap.get(attempt.test_id)?.mode === "stenography");
    if (typingAttempt) {
      const r = (typingAttempt.result ?? {}) as Record<string, unknown>;
      typingResult = { href: `/typing/attempts/${typingAttempt.id}`, title: testMap.get(typingAttempt.test_id)?.title ?? "Typing test", netWpm: Number(r.marksNetWpm ?? r.netWpm ?? 0), grossWpm: Number(r.grossWpm ?? 0) };
    }
    if (stenographyAttempt) {
      const r = (stenographyAttempt.result ?? {}) as Record<string, unknown>;
      const { data: version } = stenographyAttempt.test_version_id ? await supabase.from("test_versions").select("required_wpm,required_accuracy").eq("id", stenographyAttempt.test_version_id).maybeSingle() : { data: null };
      const netWpm = Number(r.marksNetWpm ?? r.netWpm ?? 0);
      const passed = r.marksQualified != null ? Boolean(r.marksQualified) : version ? netWpm >= Number(version.required_wpm) && Number(r.accuracy ?? 0) >= Number(version.required_accuracy) : false;
      stenographyResult = { href: `/typing/attempts/${stenographyAttempt.id}`, title: testMap.get(stenographyAttempt.test_id)?.title ?? "Stenography test", netWpm, passed };
    }
    const latestEfficiency = [wordAttempt ? { ...wordAttempt, subject: "Word" as const } : null, excelAttempt ? { ...excelAttempt, subject: "Excel" as const } : null].filter((attempt): attempt is NonNullable<typeof attempt> => attempt !== null).sort((a, b) => new Date(b.submitted_at ?? 0).getTime() - new Date(a.submitted_at ?? 0).getTime())[0];
    if (latestEfficiency) {
      const r = (latestEfficiency.result ?? {}) as Record<string, unknown>;
      efficiencyResult = { href: `/typing/${latestEfficiency.subject === "Word" ? "word-efficiency" : "excel-efficiency"}/results/${latestEfficiency.id}`, title: latestEfficiency.subject === "Word" ? "Word Efficiency" : "Excel Efficiency", subject: latestEfficiency.subject, marks: Number(r.marks ?? 0), maximumMarks: Number(r.maximum_marks ?? 0), passed: r.passed == null ? null : Boolean(r.passed) };
    }
  }
  const hasPersonalizedResults = Boolean(typingResult || stenographyResult || efficiencyResult);
  const examLinks = ALL_EXAMS.map((exam) => ({ name: exam.name, fullName: exam.fullName, path: exam.path, steno: exam.kind === "stenography" }));
  const stats: [string, string][] = [
    ...(siteStats ? [[`${siteStats.students.toLocaleString("en-IN")}+`, "Registered students"] as [string, string]] : []),
    ...(siteStats && siteStats.downloads > 0 ? [[`${siteStats.downloads.toLocaleString("en-IN")}+`, "App downloads"] as [string, string]] : []),
    [`${successStories.length}+`, "Students selected"],
    [String(ALL_EXAMS.length), "Exams covered"],
  ];
  const examRankers = liveExamRankers;
  const latestExam = examRankers[0];

  // Home page redesign (owner, 15 Dec 2026: "not looking professional, like an AI design, too much space, everything
  // too big, page very long"). One container width, left-aligned section headings, flat cards with thin borders, one
  // brand blue, smaller type and half the spacing; related lists share one tabbed box; the full lists live on their
  // own pages (/live-exam, /live-test, /exams, /courses).
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      {/* Hero: who we are + the two main actions + trust numbers, and the next live exam beside it. */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-blue-50/80 to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_.8fr] lg:gap-12 lg:py-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-800">
              <Image src="/samradhi-classes-logo.png" alt="" width={18} height={18} className="h-[18px] w-[18px] rounded-full" />
              Samradhi Classes · Sanganer, Jaipur
            </p>
            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-[2.6rem]">
              Typing, Stenography &amp; Computer Efficiency for <span className="text-blue-700">Government Exams</span>
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600">
              RSMSSB LDC, High Court, SSC — असली exam जैसे typing test, Word &amp; Excel efficiency paper और live exam, एक ही जगह।
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/typing" className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800">
                Start free typing test <span aria-hidden>→</span>
              </Link>
              {/* Opens the download page, where the student picks Windows 10 / 11 or Windows 7 / 8. */}
              <Link href="/offline-app" className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-bold text-slate-800 shadow-sm transition hover:border-blue-400 hover:text-blue-800">
                <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16" /></svg>
                Download SCTyping App
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">Windows</span>
              </Link>
            </div>
            <dl className="mt-8 grid max-w-xl grid-cols-2 gap-y-4 border-t border-slate-200 pt-5 sm:grid-cols-4">
              {stats.map(([value, label], index) => (
                <div key={label} className={index ? "sm:border-l sm:border-slate-200 sm:pl-4" : ""}>
                  <dt className="sr-only">{label}</dt>
                  <dd className="text-2xl font-bold tabular-nums text-slate-900">{value}</dd>
                  <dd className="text-xs text-slate-500">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
          <HomeNextExam upcoming={upcomingLiveExams} rankers={liveExamRankers} />
        </div>
      </section>

      {hasPersonalizedResults && (
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Your latest results</p>
            <div className="mt-3 grid gap-3 md:grid-cols-3">
              {typingResult && <MyResultCard label="Typing" tone="blue" href={typingResult.href} title={typingResult.title} metrics={[["Net WPM", String(typingResult.netWpm)], ["Gross WPM", String(typingResult.grossWpm)]]} />}
              {stenographyResult && <MyResultCard label="Stenography" tone="violet" href={stenographyResult.href} title={stenographyResult.title} metrics={[["Net WPM", String(stenographyResult.netWpm)], ["Result", stenographyResult.passed ? "Pass" : "Fail"]]} />}
              {efficiencyResult && <MyResultCard label={`Efficiency · ${efficiencyResult.subject}`} tone="emerald" href={efficiencyResult.href} title={efficiencyResult.title} metrics={[["Marks", `${efficiencyResult.marks} / ${efficiencyResult.maximumMarks}`], ["Result", efficiencyResult.passed == null ? "Not graded" : efficiencyResult.passed ? "Pass" : "Fail"]]} />}
            </div>
          </div>
        </section>
      )}

      {/* Live exams, toppers and results in one tabbed box. */}
      <section aria-labelledby="live-heading" className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <SectionHeading id="live-heading" eyebrow="Live exams & results" title="Practise with everyone, see where you stand" link={{ href: "/live-exam", label: "All live exams" }} />
          <div className="mt-5 rounded-xl border border-slate-200 bg-white px-4 pb-4 sm:px-5">
            <HomeTabs label="Live exams and results" tabs={[
              { id: "upcoming", label: `Upcoming live exams${upcomingLiveExams.length ? ` (${upcomingLiveExams.length})` : ""}`, content: (
                upcomingLiveExams.length ? (
                  <ul className="max-h-[22rem] divide-y divide-slate-100 overflow-y-auto">
                    {upcomingLiveExams.map((item) => {
                      const live = liveExamRunningNow(item.starts_at, item.ends_at);
                      return (
                        <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
                          <div className="min-w-0 flex-1">
                            <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                              {live && <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Live now</span>}
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-sm text-slate-500">{istDateTime(item.starts_at)} – {istDateTime(item.ends_at)} · <span className="text-slate-400">{item.part_names}</span></p>
                          </div>
                          <Link href={`/live-exam/${item.id}`} className={`inline-flex h-9 shrink-0 items-center rounded-lg px-4 text-sm font-bold ${live ? "bg-red-600 text-white hover:bg-red-700" : "border border-slate-300 text-slate-800 hover:border-blue-400 hover:text-blue-800"}`}>{live ? "Join now" : "Open"}</Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : <p className="py-4 text-sm text-slate-500">No live exam is scheduled right now. Check back soon.</p>
              ) },
              { id: "exam-toppers", label: "Live exam toppers", content: (
                latestExam ? (
                  <div>
                    <p className="text-sm text-slate-500">{latestExam.exam_title} · {istDate(latestExam.exam_date)} · all batches</p>
                    <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                      {examRankers.map((ranker, index) => (
                        <li key={`${ranker.rank}-${ranker.student_name}-${index}`} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                          <span className="flex min-w-0 items-center gap-2 font-medium text-slate-800"><span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${ranker.rank <= 3 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{ranker.rank}</span><span className="truncate">{ranker.student_name}</span></span>
                          <span className="shrink-0 font-semibold tabular-nums text-slate-900">{Number(ranker.total).toFixed(2)} / {Number(ranker.max_total)}</span>
                        </li>
                      ))}
                    </ol>
                    <Link href={`/live-exam-results?test=${encodeURIComponent(latestExam.exam_title)}`} className="mt-3 inline-block text-sm font-semibold text-blue-700 hover:underline">View all results · Download PDF →</Link>
                  </div>
                ) : <p className="py-4 text-sm text-slate-500">Results appear here after the live exam&apos;s results are open.</p>
              ) },
              { id: "typing-toppers", label: "Typing test toppers", content: <div className="max-h-[26rem] overflow-y-auto"><LiveTestTopRankers english={topRankersEnglish} hindi={topRankersHindi} /></div> },
              { id: "typing-results", label: "Latest typing results", content: <><LiveResultsByLanguage results={liveResults} /><Link href="/live-test" className="mt-3 inline-block text-sm font-semibold text-blue-700 hover:underline">Open live-test centre →</Link></> },
            ]} />
          </div>
        </div>
      </section>

      {/* Courses */}
      <section aria-labelledby="courses-heading" className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <SectionHeading id="courses-heading" eyebrow="What we teach" title="Courses" link={{ href: "/courses", label: "Plans & prices" }} />
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {COURSES.map((course) => (
              <article key={course.title} className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm">
                <div className="flex items-center gap-3">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${course.iconBg}`}><Icon name={course.icon} className={course.iconColor} /></span>
                  <h3 className="text-lg font-bold text-slate-900">{course.title}</h3>
                </div>
                <p className="mt-3 text-sm text-slate-600">{course.description}</p>
                <ul className="mt-3 flex-1 space-y-1 text-sm text-slate-600">
                  {course.points.map((point) => <li key={point} className="flex gap-2"><span aria-hidden className="text-blue-600">✓</span>{point}</li>)}
                </ul>
                <Link href={course.href} className="mt-4 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-blue-700 text-sm font-bold text-blue-700 transition hover:bg-blue-700 hover:text-white">
                  {course.cta} <span aria-hidden>→</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Selected students + student feedback, together (they were two separate sections). */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <FeedbackSection feedback={feedback} stories={successStories} canSubmit={Boolean(user)} />
        </div>
      </section>

      {/* Exams: search + popular exams; the full grouped list stays on /exams. */}
      <section aria-labelledby="exams-heading" className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <SectionHeading id="exams-heading" eyebrow="Central & state level" title={`Typing & steno tests for ${ALL_EXAMS.length} government exams`} link={{ href: "/exams", label: "All exams" }} />
          <p className="mt-1 text-sm text-slate-600">Exam pattern and online practice for SSC, Railway, Supreme Court &amp; High Courts, police and state exams.</p>
          <div className="mt-5"><ExamFinder exams={examLinks} popular={POPULAR_EXAMS} /></div>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <SectionHeading id="faq-heading" eyebrow="Questions students ask" title="Frequently asked questions" />
          <div className="mt-5 grid items-start gap-3 md:grid-cols-2">
            {HOME_FAQS.map((faq) => (
              <details key={faq.question} className="group rounded-lg border border-slate-200 bg-white px-4 py-3">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
                  <h3 className="text-sm font-semibold text-slate-900">{faq.question}</h3>
                  <span aria-hidden className="text-lg leading-none text-slate-400 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <JsonLd data={coursesJsonLd()} />
      <SiteFooter />
      <WhatsAppButton />
    </main>
  );
}

function SectionHeading({ id, eyebrow, title, link }: { id: string; eyebrow: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">{eyebrow}</p>
        <h2 id={id} className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]">{title}</h2>
      </div>
      {link && <Link href={link.href} className="text-sm font-semibold text-blue-700 hover:underline">{link.label} →</Link>}
    </div>
  );
}

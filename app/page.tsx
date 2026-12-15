import Link from "next/link";
import Image from "next/image";
import { LiveTestTopRankers } from "./_components/live-test-top-rankers";
import { EqualHeightRow } from "./_components/equal-height-row";
import { Reveal } from "./_components/reveal";
import { SiteFooter } from "./_components/site-footer";
import { SiteHeader } from "./_components/site-header";
import { StudentSuccessCarousel } from "./_components/student-success-carousel";
import { getSuccessStories } from "@/lib/success-stories";
import { FeedbackSection } from "./_components/feedback-section";
import { WhatsAppButton } from "./_components/whatsapp-button";
import type { Metadata } from "next";
import { JsonLd } from "./_components/json-ld";
import { BASE_OPEN_GRAPH, HOME_FAQS, SITE_DESCRIPTION, SITE_TAGLINE, SITE_TITLE_BRAND, coursesJsonLd, faqJsonLd } from "@/lib/seo";
import { ALL_EXAMS, examsByGroup } from "@/lib/seo-exams";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { getHomePublicData } from "@/lib/home-public-cache";
import { LiveExamHomeSection, type MyLiveExamRank } from "./_components/live-exam-home-section";
import { displayName } from "@/lib/display-name";
import { HeroSuccessCards, type HeroCard } from "./_components/hero-success-cards";

const COURSES = [
  {
    title: "Hindi & English Typing",
    icon: "keyboard",
    iconBg: "bg-blue-100",
    iconColor: "text-blue-700",
    band: "from-blue-600 to-indigo-700",
    section: "typing",
    hindi: "Hindi और English typing — speed और accuracy दोनों",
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
    band: "from-emerald-500 to-teal-600",
    section: "efficiency",
    hindi: "Word और Excel — exam जैसे computer tests",
    description: "Build practical computer efficiency skills for competitive examinations.",
    points: ["MS Word document editing tests", "MS Excel tests & formula practice", "Exam-format working matter, instant marks"],
    href: "/typing/word-efficiency",
    cta: "Practice efficiency",
  },
  {
    title: "Stenography",
    icon: "mic",
    iconBg: "bg-violet-100",
    iconColor: "text-violet-700",
    band: "from-violet-600 to-fuchsia-600",
    section: "stenography",
    hindi: "Dictation और transcription — exam की speed पर",
    description: "Complete shorthand and transcription training.",
    points: ["Dictation at exam speeds", "Hindi & English transcription", "SSC, RSSB & High Court patterns"],
    href: "/typing/stenography",
    cta: "Practice stenography",
  },
] as const;

type IconName = (typeof COURSES)[number]["icon"];

const RESULT_CARD_TONES = { blue: "border-blue-200 bg-blue-50 text-blue-900", violet: "border-violet-200 bg-violet-50 text-violet-900", emerald: "border-emerald-200 bg-emerald-50 text-emerald-900" } as const;
function MyResultCard({ label, tone, href, title, metrics }: { label: string; tone: keyof typeof RESULT_CARD_TONES; href: string; title: string; metrics: [string, string][] }) {
  return (
    <Link href={href} className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${RESULT_CARD_TONES[tone]}`}>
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
// Home page counters (owner, 15 Dec 2026): only numbers that are big and grow every day -- all tests practised and
// tests taken today. Registered students and app downloads are shown to the admin only.
function SiteStat({ value, label, href, plus = true, live = false }: { value: number; label: string; href?: string; plus?: boolean; live?: boolean }) {
  const body = (
    <>
      <span className="block text-2xl font-black tabular-nums text-white sm:text-3xl">{value.toLocaleString("en-IN")}{plus ? "+" : ""}</span>
      <span className="mt-1 flex items-center justify-center gap-1.5 whitespace-nowrap text-[10px] font-bold uppercase tracking-wide text-blue-100 sm:text-[11px] sm:tracking-wider">
        {live && <span aria-hidden className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" /></span>}
        {label}
      </span>
    </>
  );
  const className = "min-w-[8.5rem] flex-1 rounded-2xl border border-white/25 bg-white/10 px-3 py-3 text-center backdrop-blur-sm sm:max-w-[13rem]";
  return href ? <Link href={href} className={`${className} transition hover:bg-white/20`}>{body}</Link> : <div className={className}>{body}</div>;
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

// Home exams section (owner, 15 Dec 2026).
const GROUP_ICON: Record<string, string> = { "SSC & Central Government": "🏛️", Railway: "🚆", "Police & Armed Forces": "🛡️", "Supreme Court & High Courts": "⚖️", "State Government": "🗺️" };
const GROUP_STYLE = ["border-t-blue-500", "border-t-emerald-500", "border-t-rose-500", "border-t-violet-500", "border-t-amber-500"];
const examLabel = (exam: { name: string; kind: string }) => `${exam.name}${exam.kind === "stenography" && !/steno|reporter|PA/i.test(exam.name) ? " Steno" : ""}`;
const SHOWN_PER_GROUP = 10;
const SHOWN_ON_PHONE = 6;
const HOME_EXAM_GROUPS = [...examsByGroup()].sort((a, b) => Number(b.group === "State Government") - Number(a.group === "State Government"));
const rajasthanExams = ALL_EXAMS.filter((exam) => /rajasthan|rsmssb|rssb/i.test(`${exam.name} ${exam.fullName}`));

export default async function Home() {
  const supabase = await createClient();
  // The public lists are cached for everyone (lib/home-public-cache.ts); only the visitor's own data is read per visit.
  const [{ topRankersEnglish, topRankersHindi, feedback, upcomingLiveExams, liveExamRankers, liveExamTakers, planFromPrice, siteStats }, user, successStories] = await Promise.all([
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
  // The signed-in student's own rank in the latest live exam (migration 202612151900). Nothing when it fails or the
  // student did not sit it.
  const myLiveExamRank = user && liveExamRankers.length
    ? await supabase.rpc("my_latest_live_exam_rank").then(({ data, error }) => (error ? null : ((data ?? [])[0] as MyLiveExamRank | undefined) ?? null), () => null)
    : null;
  // Today's best Hindi / English live-test speed, from the leaderboard's "Today" lists.
  const bestToday = ([["English", topRankersEnglish.day[0]], ["Hindi", topRankersHindi.day[0]]] as const)
    .filter(([, top]) => top).map(([name, top]) => [name, Number(top!.net_wpm).toFixed(0)] as const);
  const hasPersonalizedResults = Boolean(typingResult || stenographyResult || efficiencyResult);
  const heroCards: HeroCard[] = [
    ...successStories.map((story) => ({ key: `s-${story.id ?? story.name}`, icon: "🎉", title: story.name, line: `✔ ${[story.badge, story.selection].find((text) => text && !/^selected$/i.test(text.trim())) ?? "Selected"}`, photo: story.image })),
    ...liveExamRankers.slice(0, 3).map((ranker) => ({ key: `r-${ranker.rank}-${ranker.student_name}`, icon: "🏆", title: displayName(ranker.student_name), line: `Rank ${ranker.rank} · ${ranker.exam_title} · ${Number(ranker.total).toFixed(2)}/${Number(ranker.max_total)}` })),
  ];
  return (
    <main className="min-h-screen bg-white">
      <SiteHeader />
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-blue-700 via-blue-900 to-[#0b1f4d] py-8 text-white sm:py-10">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.15]"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        />
        <div
          aria-hidden
          className="animate-blob-float absolute -left-24 -top-24 h-72 w-72 rounded-full bg-cyan-400/30 blur-3xl"
        />
        <div
          aria-hidden
          className="animate-blob-float absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl"
          style={{ animationDelay: "-5s" }}
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-6 xl:grid-cols-[15rem_1fr_18rem]">
          {/* Left: the teacher (big screens only). */}
          <div className="hidden xl:block">
            <div className="relative mx-auto w-56">
              <div aria-hidden className="absolute inset-x-4 bottom-0 top-10 rounded-t-full bg-gradient-to-b from-sky-300/40 to-blue-500/10" />
              <Image src="/teacher-hero.webp" alt="Ajay Sir, Samradhi Classes" width={440} height={486} priority className="relative h-auto w-56" />
              <div className="relative -mt-6 rounded-xl bg-white px-3 py-2 text-center shadow-xl">
                <p className="text-sm font-black text-slate-900">Ajay Sir</p>
                <p className="text-[11px] font-bold text-blue-700">Typing · Steno · Efficiency Expert</p>
              </div>
            </div>
          </div>
        <div className="text-center">
          <span className="animate-fade-in-up inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-50 sm:px-4 sm:text-xs sm:tracking-widest ring-1 ring-white/25 backdrop-blur-sm">
            Typing · Efficiency · Stenography Coaching
          </span>

          <Image
            src="/samradhi-classes-logo.png"
            alt="Samradhi Classes"
            width={72}
            height={72}
            priority
            className="animate-fade-in-up mx-auto mt-3 hidden h-14 w-14 rounded-full xl:block bg-white object-contain shadow-xl ring-2 ring-white/80"
            style={{ animationDelay: "40ms" }}
          />
          {/* Below big screens: Ajay Sir badge instead of a second logo (big screens show his photo on the left). */}
          <div className="mx-auto mt-3 flex w-fit items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 ring-1 ring-white/20 xl:hidden">
            <Image src="/teacher-hero.webp" alt="" width={36} height={40} className="h-9 w-9 rounded-full bg-sky-200/60 object-cover object-top" />
            <span className="text-left text-xs font-bold leading-tight text-blue-50"><b className="block text-sm text-white">Ajay Sir</b>Typing · Steno · Efficiency Expert</span>
          </div>
          <h1
            className="animate-fade-in-up mt-4 text-4xl font-black tracking-tight sm:text-6xl"
            style={{ animationDelay: "80ms" }}
          >
            SAMRADHI CLASSES
            <span className="mt-2 block text-base font-bold tracking-normal text-blue-100 sm:text-xl">
              {SITE_TAGLINE}
            </span>
            <span className="mt-1 block text-sm font-bold tracking-normal text-blue-200 sm:text-base">सरकारी परीक्षा की Typing, Steno और Computer Efficiency की तैयारी</span>
          </h1>

          <div
            className="animate-fade-in-up mt-6 flex flex-wrap justify-center gap-3 sm:gap-4"
            style={{ animationDelay: "200ms" }}
          >
            {/* Visitors go to Sign up (the Typing Hub needs an account, so /typing showed them a login form); signed-in
                students go straight to the Typing Hub. Owner, 15 Dec 2026. */}
            <Link
              href={user ? "/typing" : "/signup"}
              className="practice-glow group inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-white px-5 py-3 sm:w-auto sm:px-6 font-black text-white transition-all hover:-translate-y-0.5 hover:bg-white hover:text-blue-700"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="2.5" y="6" width="19" height="12" rx="2" /><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M6 14h12" /></svg>
              Start Free Practice
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
            {/* Opens the download page, where the student picks Windows 10 / 11 or Windows 7 / 8. */}
            <Link
              href="/offline-app"
              className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-5 py-3 sm:w-auto sm:px-6 font-black text-emerald-950 shadow-lg shadow-emerald-900/30 transition-all hover:-translate-y-0.5 hover:brightness-105"
            >
              <span aria-hidden>⬇</span>
              Download SCTyping App
              <span className="hidden rounded-md bg-white/50 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide sm:inline">Windows</span>
            </Link>
          </div>
          <p className="animate-fade-in-up mt-3 text-xs text-blue-100/80" style={{ animationDelay: "220ms" }}>
            {!user && <>Free account · 1 मिनट में शुरू करें · </>}Free app trial · works offline · <Link href="/offline-app" className="font-bold underline">what&apos;s inside the app</Link>
          </p>

          {siteStats && siteStats.tests > 0 && (
            <div className="animate-fade-in-up mx-auto mt-6 flex max-w-2xl flex-wrap justify-center gap-3" style={{ animationDelay: "240ms" }}>
              {siteStats.tests > 0 && <SiteStat value={siteStats.tests} label="Tests practised" />}
              {siteStats.testsToday > 0 && <SiteStat value={siteStats.testsToday} label="Tests taken today" plus={false} live />}
            </div>
          )}
          {/* Phones and tablets: one success card at a time (the right-hand column shows only on big screens). */}
          <div className="mx-auto mt-4 max-w-sm xl:hidden">
            <HeroSuccessCards cards={heroCards} count={1} />
          </div>
        </div>
          {/* Right: real selections and toppers, changing one by one (big screens only). */}
          <div className="hidden xl:block">
            <p className="mb-2 text-xs font-black uppercase tracking-widest text-blue-100">🎉 Recent success</p>
            <HeroSuccessCards cards={heroCards} />
          </div>
        </div>
      </section>


      <LiveExamHomeSection upcoming={upcomingLiveExams} rankers={liveExamRankers} takers={liveExamTakers} signedIn={Boolean(user)} myRank={myLiveExamRank} />

      <section aria-labelledby="top-rankers-heading" className="border-b border-blue-100 bg-white px-4 py-12">
        <div className="mx-auto max-w-7xl">
          {/* Owner, 15 Dec 2026: a heading for the leaderboard, and one line of today's real numbers instead of the two
              moving strips of every latest result (they showed very low scores publicly and repeated the rankers). */}
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-blue-700">Live Test Leaderboard</p>
              <h2 id="top-rankers-heading" className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl">Typing Top Rankers</h2>
              <p className="mt-1 text-sm font-semibold text-slate-700">Live test के सबसे तेज़ students — रोज़ अपडेट</p>
            </div>
            <Link href="/live-test" className="rounded-xl border-2 border-blue-700 px-4 py-2 text-sm font-black text-blue-700 hover:bg-blue-50">Open live-test centre →</Link>
          </div>
          {(siteStats?.testsToday || bestToday.length > 0) ? (
            <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-900">
              <span className="font-black">📊 Today:</span>
              {siteStats?.testsToday ? <span>{siteStats.testsToday} tests taken</span> : null}
              {bestToday.map(([name, wpm]) => <span key={name}>· best {name} <b>{wpm} WPM</b></span>)}
            </p>
          ) : null}
          {hasPersonalizedResults ? (
            <Reveal>
              <p className="text-xs font-black uppercase tracking-widest text-blue-700">Your latest results</p>
              {/* Real reported problem: each result card was a full-width
                  stacked row, leaving a lot of empty space below them
                  (shorter than the success-story column beside it) once
                  Top Rankers moved out of its own separate section below.
                  Nesting Top Rankers into this same left column -- right
                  under the result cards -- fills that space instead of
                  leaving it blank; the success-story card stays the
                  right column. This nested placement only happens when
                  the visitor actually has a result to show -- otherwise
                  Top Rankers stays a full-width standalone section (see
                  the else branch) so every visitor still sees it.

                  Real reported regression: pairing the success-story
                  carousel with the results column made it disappear
                  entirely for a logged-out visitor or one with no
                  personalized result yet (the else branch below used to
                  render Top Rankers alone, full-width). It must always be
                  visible on the homepage -- so the else branch now pairs
                  it with Top Rankers in this same two-column layout
                  instead, rather than going back to duplicating it in
                  both branches or dropping this balanced layout.

                  Real requested follow-up: the two columns used to be a
                  plain CSS grid relying on default "stretch" alignment,
                  which visibly resized every ~5 seconds as the carousel
                  rotated through students with different testimonial
                  lengths. EqualHeightRow (app/_components/equal-height-
                  row.tsx) replaces that -- it measures this LEFT column's
                  own real height (result cards + Top Rankers, neither of
                  which depends on the carousel) and locks the whole row
                  to that, so it only changes when this column's real
                  content changes, never just because the carousel
                  advanced. See that file's own comment for why a plain
                  CSS fix (flex-1/min-h-0/overflow-y-auto on the
                  testimonial alone) wasn't enough on its own. */}
              <div className="mt-3">
                <EqualHeightRow
                  left={<>
                    {typingResult && <MyResultCard label="Typing" tone="blue" href={typingResult.href} title={typingResult.title} metrics={[["Net WPM", String(typingResult.netWpm)], ["Gross WPM", String(typingResult.grossWpm)]]} />}
                    {stenographyResult && <MyResultCard label="Stenography" tone="violet" href={stenographyResult.href} title={stenographyResult.title} metrics={[["Net WPM", String(stenographyResult.netWpm)], ["Result", stenographyResult.passed ? "Pass" : "Fail"]]} />}
                    {efficiencyResult && <MyResultCard label={`Efficiency · ${efficiencyResult.subject}`} tone="emerald" href={efficiencyResult.href} title={efficiencyResult.title} metrics={[["Marks", `${efficiencyResult.marks} / ${efficiencyResult.maximumMarks}`], ["Result", efficiencyResult.passed == null ? "Not graded" : efficiencyResult.passed ? "Pass" : "Fail"]]} />}
                    {/* Real requested change: the shared header row above
                        both columns (a "Top Rankers" label plus a
                        leaderboard-naming heading) was removed -- "Top
                        Rankers" reads as the Hindi column's own heading now
                        (it sat visually above Hindi anyway), and the other
                        heading text no longer appears anywhere (see
                        LiveTestTopRankers' own Hindi Podium heading). */}
                    <div className="mt-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-3">
                      <LiveTestTopRankers english={topRankersEnglish} hindi={topRankersHindi} />
                    </div>
                  </>}
                  right={<StudentSuccessCarousel stories={successStories} />}
                />
              </div>
            </Reveal>
          ) : (
            <Reveal>
              <EqualHeightRow left={<LiveTestTopRankers english={topRankersEnglish} hindi={topRankersHindi} />} right={<StudentSuccessCarousel stories={successStories} />} />
            </Reveal>
          )}
        </div>
      </section>

      <section className="border-b border-blue-100 bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-7xl">
          {/* Vacancy / admit-card / result notices removed from the home page (owner, 15 Dec 2026); /vacancies stays. */}
          <Reveal>
            <FeedbackSection feedback={feedback} stories={successStories} canSubmit={Boolean(user)} />
          </Reveal>
        </div>
      </section>

      {/* Courses */}
      <section aria-labelledby="exams-heading" className="border-b border-blue-100 bg-white px-4 py-14">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-black uppercase tracking-widest text-blue-700">Central &amp; state level</p>
            <h2 id="exams-heading" className="mt-1 text-3xl font-black text-slate-950 sm:text-4xl">Typing &amp; Steno Tests for Every Government Exam</h2>
            <p className="mt-2 text-sm font-semibold text-slate-700 sm:text-base">अपनी परीक्षा चुनें — उसी pattern और speed पर online practice करें।</p>
            <p className="mt-1 hidden text-sm text-slate-600 sm:block sm:text-base">Exam pattern and online practice for {ALL_EXAMS.length} exams: SSC, Railway, Supreme Court &amp; High Courts, police &amp; central forces and state exams.</p>
          </div>
          {/* Owner, 15 Dec 2026: Rajasthan exams first (most students sit them); the groups flow in columns so no box
              is left half empty; typing and steno exams in different colours; State first; 10 per group (6 on phones) with "+N more"
              (the rest stay on the page as links for search engines, only hidden until tapped). */}
          <div className="mt-6 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 p-4 sm:p-5">
            <h3 className="font-black text-amber-900">⭐ Rajasthan exams — सबसे ज़्यादा students यही तैयारी करते हैं</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {rajasthanExams.map((exam) => (
                <li key={exam.path}>
                  <Link href={exam.path} className="inline-block rounded-full border-2 border-amber-300 bg-white px-2.5 py-1 text-xs font-black text-amber-900 sm:px-3.5 sm:py-1.5 sm:text-sm transition hover:-translate-y-0.5 hover:border-amber-500">
                    {exam.kind === "stenography" ? "✍️" : "⌨️"} {examLabel(exam)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-slate-600">
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-full bg-blue-600" /> Typing test</span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-3 w-3 rounded-full bg-violet-600" /> Steno test</span>
          </p>
          <div className="mt-4 gap-5 md:columns-2 lg:columns-3">
            {HOME_EXAM_GROUPS.map(({ group, exams }, groupIndex) => (
              <div key={group} className={`mb-5 break-inside-avoid rounded-2xl border border-blue-100 border-t-4 bg-slate-50/60 p-5 ${GROUP_STYLE[groupIndex % GROUP_STYLE.length]}`}>
                <h3 className="flex items-center gap-2 font-black text-slate-900"><span aria-hidden>{GROUP_ICON[group] ?? "📋"}</span>{group} <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[11px] font-black text-slate-500 ring-1 ring-slate-200">{exams.length}</span></h3>
                <input type="checkbox" id={`exams-more-${groupIndex}`} className="peer sr-only" />
                <ul className="mt-3 flex flex-wrap gap-2 peer-checked:[&>li]:inline-block">
                  {exams.map((exam, index) => (
                    <li key={exam.path} className={index >= SHOWN_PER_GROUP ? "hidden" : index >= SHOWN_ON_PHONE ? "hidden md:inline-block" : "inline-block"}>
                      <Link href={exam.path} className={`inline-block rounded-full border bg-white px-3 py-1 text-xs font-bold transition ${exam.kind === "stenography" ? "border-violet-200 text-violet-800 hover:border-violet-400" : "border-blue-100 text-slate-700 hover:border-blue-300 hover:text-blue-800"}`}>
                        {examLabel(exam)}
                      </Link>
                    </li>
                  ))}
                </ul>
                {exams.length > SHOWN_ON_PHONE && (
                  <label htmlFor={`exams-more-${groupIndex}`} className={`mt-3 inline-block cursor-pointer text-xs font-black text-blue-700 hover:underline peer-checked:hidden ${exams.length > SHOWN_PER_GROUP ? "" : "md:hidden"}`}>
                    <span className="md:hidden">+ {exams.length - SHOWN_ON_PHONE}</span><span className="hidden md:inline">+ {exams.length - SHOWN_PER_GROUP}</span> more ▾
                  </label>
                )}
              </div>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/exams" className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-3 font-black text-white transition hover:bg-blue-800">
              See all exam typing tests <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-7xl">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-black uppercase tracking-widest text-blue-700">What we teach</p>
            <h2 className="mt-1 text-3xl font-black text-slate-950 sm:text-4xl">Our Courses</h2>
            <p className="mt-2 text-sm font-semibold text-slate-700 sm:text-base">Typing, Steno और Efficiency — सरकारी परीक्षा की पूरी तैयारी एक जगह</p>
            <p className="mt-1 text-sm text-slate-500">
              Everything you need to clear typing, efficiency and stenography exams.
            </p>
          </Reveal>

          {/* Owner, 15 Dec 2026: coloured cards, a Hindi line, the real "plans from" price (Admin > Plans), and a
              second button to the plans. Visitors' Practice button goes to Sign up (the practice pages need an account). */}
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {COURSES.map((course, index) => {
              const fromPrice = planFromPrice[course.section];
              return (
              <Reveal key={course.title} delay={index * 120} className="h-full">
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-900/10">
                <div className={`flex items-center gap-3 bg-gradient-to-r ${course.band} px-6 py-4 text-white`}>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 transition-transform duration-300 group-hover:scale-110">
                    <Icon name={course.icon} className={course.iconColor} />
                  </span>
                  <span className="min-w-0">
                    <h3 className="text-xl font-black">{course.title}</h3>
                    <p className="text-xs font-semibold text-white/90">{course.hindi}</p>
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6 pt-4">
                  <p className="text-sm text-slate-600">{course.description}</p>
                  <ul className="mt-3 flex-1 space-y-1.5 text-sm text-slate-700">
                    {course.points.map((point) => (
                      <li key={point} className="flex gap-2">
                        <span aria-hidden className="font-black text-emerald-600">✓</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  {fromPrice != null && (
                    <p className="mt-4 flex flex-wrap items-baseline gap-x-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-900 ring-1 ring-amber-200">
                      Plans from <span className="text-lg font-black">₹{fromPrice.toLocaleString("en-IN")}</span>
                      <span className="text-xs font-semibold">· ₹5 trial</span>
                    </p>
                  )}
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Link href={user ? course.href : "/signup"} className="inline-flex items-center justify-center gap-1 rounded-xl bg-blue-700 px-3 py-2.5 text-sm font-black text-white transition-colors hover:bg-blue-800">
                      Free practice <span aria-hidden>→</span>
                    </Link>
                    <Link href="/courses" className="inline-flex items-center justify-center rounded-xl border-2 border-slate-300 px-3 py-2 text-sm font-black text-slate-800 transition-colors hover:border-blue-700 hover:text-blue-700">
                      View plans
                    </Link>
                  </div>
                </div>
              </article>
              </Reveal>
              );
            })}
          </div>
        </div>
      </section>
      <section aria-labelledby="faq-heading" className="border-t border-blue-100 bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-4xl">
          <Reveal className="text-center">
            <p className="text-xs font-black uppercase tracking-widest text-blue-700">Questions students ask</p>
            <h2 id="faq-heading" className="mt-1 text-3xl font-black text-slate-950 sm:text-4xl">Frequently Asked Questions</h2>
          </Reveal>
          <div className="mt-8 space-y-3">
            {HOME_FAQS.map((faq) => (
              <details key={faq.question} className="group rounded-2xl border border-blue-100 bg-white p-5 shadow-sm open:shadow-md">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-black text-slate-950">
                  <h3 className="text-base">{faq.question}</h3>
                  <span aria-hidden className="mt-0.5 shrink-0 text-blue-700 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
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

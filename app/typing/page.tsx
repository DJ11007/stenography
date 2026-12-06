import Link from "next/link";
import { TypingBrandHeader } from "./_components/typing-brand";
import { OfflineAppBanner } from "../_components/offline-app-banner";

const sections = [
  {
    title: "Learn Typing",
    description: "Admin-published lessons, finger guidance, an on-screen keyboard and accuracy-based progression.",
    href: "/typing/learn",
    action: "Explore lessons",
    icon: "⌨",
    tone: "bg-blue-600",
  },
  {
    title: "Speed Booster",
    description: "Stuck at one speed? A daily plan, technique check, burst training, common words, weak-key and rhythm drills -- in English and Hindi (Unicode / Kruti Dev).",
    href: "/typing/speed-booster",
    action: "Boost my speed",
    icon: "⚡",
    tone: "bg-amber-500",
  },
  {
    title: "My Improvement Plan",
    description: "Made from your own typing and stenography results: what holds your marks back most, what to do about it, and drills of the exact words you typed wrong.",
    href: "/typing/improve",
    action: "See my plan",
    icon: "📈",
    tone: "bg-emerald-600",
  },
  {
    title: "Stenography",
    description: "Shorthand dictation and transcription practice in English and Hindi.",
    href: "/typing/practice/stenography",
    action: "Choose stenography language",
    icon: "✎",
    tone: "bg-violet-600",
  },
  {
    title: "Typing Exam Simulator",
    description: "Independent practice simulations with transparent preset rules and locked exam settings.",
    href: "/typing/exams",
    action: "View simulators",
    icon: "▣",
    tone: "bg-indigo-600",
  },
  {
    title: "Word/Excel Efficiency",
    description: "Document and spreadsheet formatting, formulas, and productivity practice in English and Hindi -- plus Excel Formula Practice from our formula booklet.",
    href: "/typing/word-efficiency",
    action: "Explore Efficiency Training",
    icon: "▦",
    tone: "bg-sky-600",
  },
  {
    title: "Old Exam Papers",
    description: "Previous-year papers that appeared in real exams -- Typing, Stenography, Word and Excel -- arranged by year. Take the complete test with the same timer and marking.",
    href: "/typing/old-exam-papers",
    action: "See old papers",
    icon: "📜",
    tone: "bg-amber-600",
  },
  {
    title: "Live Test Centre",
    description: "Free scheduled live tests with a single secure attempt and a public results leaderboard.",
    href: "/live-test",
    action: "View live schedule",
    icon: "●",
    tone: "bg-red-600",
  },
  {
    title: "Classroom",
    description: "Guidance, updates, and a live class link from Samradhi Classes.",
    href: "/classroom",
    action: "Open classroom",
    icon: "◔",
    tone: "bg-green-700",
  },
  {
    title: "Games",
    description: "WordTris: catch falling words before they land, in Hindi and English, with a Top-50 leaderboard.",
    href: "/typing/games",
    action: "Play games",
    icon: "☁",
    tone: "bg-cyan-600",
  },
];

export default function TypingHubPage() {
  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <TypingBrandHeader backHref="/" backLabel="Home" />
      <section className="mx-auto max-w-7xl px-4 py-12">
        <p className="mt-5 text-sm font-bold uppercase tracking-widest text-blue-600">Choose your path</p>
        <h2 className="mt-2 text-3xl font-black">Ten focused typing areas</h2>
        <div className="mt-7 grid gap-5 md:grid-cols-2">
          {sections.map((section) => (
            <article
              key={section.title}
              className="group rounded-3xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-black text-white ${section.tone}`}
                aria-hidden="true"
              >
                {section.icon}
              </div>
              <h3 className="mt-6 text-2xl font-black">{section.title}</h3>
              <p className="mt-3 max-w-xl leading-7 text-slate-600">{section.description}</p>
              {section.href ? (
                <Link
                  href={section.href}
                  className="mt-6 inline-flex rounded-xl bg-blue-50 px-5 py-3 font-black text-blue-700 group-hover:bg-blue-600 group-hover:text-white"
                >
                  {section.action} →
                </Link>
              ) : (
                <span className="mt-6 inline-flex rounded-xl bg-slate-100 px-5 py-3 font-black text-slate-500">
                  {section.action}
                </span>
              )}
            </article>
          ))}
        </div>

        <OfflineAppBanner className="mt-8" />
      </section>
    </main>
  );
}

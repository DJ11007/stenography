import type { Metadata } from "next";
import Link from "next/link";
import { BackButton } from "@/app/_components/back-button";
import { createClient } from "@/lib/supabase/server";
import { handInOverdueLiveEfficiency } from "@/lib/live-exam-hand-in";
import { getCachedLiveExamResults, getCachedLiveExamsWithResults } from "@/lib/live-exam-results-cache";
import type { LiveExamResultRow } from "@/lib/live-test-results-server";
import { BUSINESS, FULL_ADDRESS } from "@/lib/seo";
import { DownloadPdfButton } from "./download-pdf-button";
import { NameSearch, ResultPicker } from "./result-picker";

export const metadata: Metadata = {
  title: "Live Exam Results — All Students",
  description: "Every student's result in Samradhi Classes' full-pattern live exams (RSMSSB LDC pattern), all batches together: Hindi typing, English typing, Word and Excel marks with the total.",
  alternates: { canonical: "/live-exam-results" },
};

const CROWN = ["🥇", "🥈", "🥉"];
const istDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });
const mark = (value: number | null | undefined) => (value === null || value === undefined ? "—" : String(Number(value)));
// The batch a student sat, from its exam's name: "RSMSSB LDC Exam-1 (5 pm batch)" → "5 pm batch"; the plain name → "Main".
// The exam (vacancy) a test belongs to, from its name: "RSMSSB LDC Live Exam 29" -> "RSMSSB LDC"; the test's own part
// -> "Live Exam 29" ("RSMSSB LDC Live Exam" -> "RSMSSB LDC" / "Live Exam"). Any other name is its own exam.
const TEST_NUMBER = /\s*[-–:]?\s*((?:live\s+)?(?:exam|test|mock)(?:[\s-]*\d.*)?)$/i;
const examSeries = (title: string) => title.replace(TEST_NUMBER, "").trim() || title;
const testShort = (title: string) => TEST_NUMBER.exec(title)?.[1] ?? title;
const batchLabel = (batch: string, test: string) => batch.trim() === test.trim() ? "Main" : batch.match(/\(([^()]*)\)\s*$/)?.[1] ?? batch;

// Every student's result of a live exam TEST, all batches together and best first, with each part's marks — linked by
// "View all results" under the home page's top rankers. Only tests whose results are open are listed (the database
// decides that and combines the batches: "Exam-1" and "Exam-1 (5 pm batch)" are one test).
export default async function LiveExamResultsPage({ searchParams }: { searchParams: Promise<{ test?: string }> }) {
  const { test } = await searchParams;
  // Word / Excel parts whose time is over are handed in from their last autosave first (throttled to once in 30 s per
  // server, lib/live-exam-hand-in.ts); the lists themselves come from a one-minute cache shared by every visitor.
  await handInOverdueLiveEfficiency(await createClient(), null);
  const tests = await getCachedLiveExamsWithResults();
  const chosen = test && tests.some((item) => item.test_title === test) ? test : tests[0]?.test_title ?? null;
  const rows = chosen ? await getCachedLiveExamResults(chosen) : [];
  const head = rows[0];
  const batches = new Set(rows.map((row) => row.batch)).size;
  return (
    <>
    {head && <ResultSheet head={head} rows={rows} batches={batches} />}
    <main className="min-h-screen bg-slate-100 print:hidden">
      <section className="bg-gradient-to-br from-red-800 to-slate-950 px-4 py-10 text-white">
        <div className="mx-auto max-w-6xl">
          <BackButton href="/" label="Home" dark />
          <p className="mt-6 text-sm font-black uppercase tracking-[.2em] text-red-200">Live Exam</p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">All students&apos; results</h1>
          <p className="mt-2 max-w-3xl text-red-100">Choose a test: every student who sat it, from all batches, ranked together with each part&apos;s marks.</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-8">
        {tests.length > 0 && (
          <ResultPicker chosen={chosen ?? ""} tests={tests.map((item) => ({ title: item.test_title, date: istDate(item.exam_date), series: examSeries(item.test_title), short: testShort(item.test_title) }))} />
        )}
        {head ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-xl font-black text-slate-900">{head.test_title}</h2>
                <p className="text-sm text-slate-600">{istDate(head.exam_date)} · {rows.length} students{batches > 1 ? ` · ${batches} batches together` : ""}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <DownloadPdfButton fileName={`${head.test_title} - Result - Samradhi Classes`} />
                <Link href="/live-exam" className="rounded-xl border-2 border-red-700 px-3 py-1.5 text-sm font-black text-red-700 hover:bg-red-50">Live exams →</Link>
              </div>
            </div>
            <NameSearch key={head.test_title} count={rows.length} />
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[44rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-2">Rank</th>
                    <th className="py-2 pr-2">Name</th>
                    {batches > 1 && <th className="py-2 pr-2">Batch</th>}
                    {head.sections.map((section) => <th key={section.position} className="py-2 pr-2 text-right">{section.label} ({Number(section.maxMarks)})</th>)}
                    <th className="py-2 text-right">Total ({Number(head.max_total)})</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => {
                    const byPart = new Map(row.section_marks.map((item) => [item.position, item.marks]));
                    return (
                      <tr key={`${head.test_title}-${row.rank}-${row.student_name}-${index}`} data-result-row data-name={row.student_name.toLowerCase()} className={`border-b border-slate-100 ${row.rank <= 3 ? "bg-amber-50" : ""}`}>
                        <td className="py-2.5 pr-2 font-black text-slate-700">{row.rank <= 3 ? <span aria-label={`Rank ${row.rank}`}>{CROWN[row.rank - 1]}</span> : row.rank}</td>
                        <td className="py-2.5 pr-2 font-bold text-slate-900">{row.student_name}</td>
                        {batches > 1 && <td className="py-2.5 pr-2 text-xs font-bold text-slate-500">{batchLabel(row.batch, row.test_title)}</td>}
                        {head.sections.map((section) => <td key={section.position} className="py-2.5 pr-2 text-right tabular-nums text-slate-700">{mark(byPart.get(section.position))}</td>)}
                        <td className="py-2.5 text-right font-black tabular-nums text-slate-900">{Number(row.total).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-slate-500">“—” means that part&apos;s answer was not received.</p>
          </div>
        ) : <p className="mt-6 rounded-2xl bg-white p-7 text-slate-600 shadow">No live exam results are open yet. Please check again after the next live exam.</p>}
      </section>
    </main>
    </>
  );
}

type Rows = LiveExamResultRow[];
// The printed / saved-as-PDF result sheet (owner's request, 30 Nov 2026: "anyone can download and share it as a PDF"):
// Samradhi Classes' header with contact details, the test and its date, and every student -- rank, name, batch, each
// part's marks, total. Only printed; a long list runs on to more A4 pages with the table heading repeated on each.
function ResultSheet({ head, rows, batches }: { head: Rows[number]; rows: Rows; batches: number }) {
  const top = rows.length ? Number(rows[0].total) : 0;
  return (
    <div className="hidden bg-white text-slate-900 print:block">
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print { body { background: #fff !important; } .fixed { display: none !important; } }
        .result-sheet * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .result-sheet thead { display: table-header-group; }
        .result-sheet tr { break-inside: avoid; page-break-inside: avoid; }
      `}</style>
      <div className="result-sheet">
        <header className="flex items-center gap-3 rounded-xl border-2 border-blue-900 bg-blue-50 px-3 py-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- printed sheet: a plain image prints reliably */}
          <img src="/logo-256.png" alt="Samradhi Classes" className="h-14 w-14 object-contain" />
          <div className="min-w-0 flex-1">
            <p className="whitespace-nowrap text-[22px] font-black tracking-wider text-blue-900">SAMRADHI CLASSES</p>
            <p className="text-[10px] font-bold tracking-wide text-red-700">TYPING · STENOGRAPHY · WORD / EXCEL EFFICIENCY · RSMSSB · SSC · HIGH COURT</p>
          </div>
          <div className="max-w-[42%] text-right text-[10.5px] leading-relaxed text-slate-800">
            <b className="text-blue-900">Call / WhatsApp:</b> {BUSINESS.phoneDisplay}<br /><b className="text-blue-900">Website:</b> sctyping.com<br />{FULL_ADDRESS}
          </div>
        </header>
        <h1 className="mt-4 text-center text-xl font-black uppercase tracking-wide">{head.test_title} — Result</h1>
        <p className="mt-1 text-center text-xs text-slate-600">
          Exam date: {istDate(head.exam_date)} · {rows.length} students{batches > 1 ? ` · ${batches} batches together` : ""} · Highest: {top.toFixed(2)} / {Number(head.max_total)}
        </p>
        <table className="mt-4 w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="bg-blue-900 text-white">
              <th className="border border-blue-900 px-2 py-1.5 text-center">Rank</th>
              <th className="border border-blue-900 px-2 py-1.5 text-left">Student name</th>
              {batches > 1 && <th className="border border-blue-900 px-2 py-1.5 text-left">Batch</th>}
              {head.sections.map((section) => <th key={section.position} className="border border-blue-900 px-2 py-1.5 text-center">{section.label}<br /><span className="font-normal">({Number(section.maxMarks)})</span></th>)}
              <th className="border border-blue-900 px-2 py-1.5 text-center">Total<br /><span className="font-normal">({Number(head.max_total)})</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const byPart = new Map(row.section_marks.map((item) => [item.position, item.marks]));
              const shade = row.rank === 1 ? "bg-amber-100" : row.rank === 2 ? "bg-slate-200" : row.rank === 3 ? "bg-orange-100" : index % 2 ? "bg-slate-50" : "bg-white";
              return (
                <tr key={`${row.rank}-${row.student_name}-${index}`} className={shade}>
                  <td className="border border-slate-300 px-2 py-1 text-center font-black">{row.rank}</td>
                  <td className="border border-slate-300 px-2 py-1 font-bold capitalize">{row.student_name}</td>
                  {batches > 1 && <td className="border border-slate-300 px-2 py-1">{batchLabel(row.batch, row.test_title)}</td>}
                  {head.sections.map((section) => <td key={section.position} className="border border-slate-300 px-2 py-1 text-center">{mark(byPart.get(section.position))}</td>)}
                  <td className="border border-slate-300 px-2 py-1 text-center font-black text-blue-900">{Number(row.total).toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-[10px] text-slate-500">“—” means that part&apos;s answer was not received.</p>
        <p className="mt-3 border-t border-slate-300 pt-2 text-center text-[9.5px] text-slate-600">
          Live exams, typing &amp; efficiency practice on the <b className="text-red-700">SCTyping</b> app — <b className="text-red-700">sctyping.com</b> · Admissions &amp; enquiry: <b className="text-red-700">{BUSINESS.phoneDisplay}</b> · © Samradhi Classes
        </p>
      </div>
    </div>
  );
}

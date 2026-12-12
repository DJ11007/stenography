import Link from "next/link";

// Order (owner, 7 Dec 2026): each test is followed by its practice -- Word Efficiency, Word Practice, Excel Efficiency,
// Formula Practice; Excel Formatting (owner, 12 Dec 2026) between Excel Efficiency and Formula Practice.
export function EfficiencySubjectTabs({ active, language }: { active: "word" | "wordPractice" | "excel" | "formatting" | "formula"; language?: "english" | "hindi" }) {
  const suffix = language ? `/${language}` : "";
  const tab = (id: typeof active, href: string, label: string, color: string, isNew = false) => (
    <Link href={href} role="tab" aria-selected={active === id} className={`rounded-lg px-5 py-2.5 text-sm font-black transition ${active === id ? `bg-white ${color} shadow` : "text-slate-600 hover:text-slate-900"}`}>
      {label}{isNew && <span className="ml-1 rounded bg-violet-600 px-1.5 py-0.5 text-[10px] font-black uppercase text-white">New</span>}
    </Link>
  );
  return (
    <div role="tablist" aria-label="Efficiency subject" className="mb-6 inline-flex flex-wrap gap-1 rounded-xl bg-slate-200 p-1">
      {tab("word", `/typing/word-efficiency${suffix}`, "Word Efficiency", "text-blue-800")}
      {tab("wordPractice", "/typing/word-practice", "Word Practice", "text-blue-800", true)}
      {tab("excel", `/typing/excel-efficiency${suffix}`, "Excel Efficiency", "text-emerald-800")}
      {tab("formatting", "/typing/excel-formatting", "Excel Formatting", "text-emerald-800", true)}
      {tab("formula", "/typing/formula-practice", "Formula Practice", "text-violet-800", true)}
    </div>
  );
}

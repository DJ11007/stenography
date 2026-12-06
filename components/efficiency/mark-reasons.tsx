import type { ReactNode } from "react";
import { reasonLines, type QuestionReasons } from "@/lib/mark-reasons";

// "Why marks were cut" under a question of the Word / Excel result page (lib/mark-reasons.ts): every check of the
// marking rule, ✔ what was right, ✘ what was asked and what the student's paper has instead -- then the question's own
// solution steps ("How to do it", the same text as the Paper solution page), when the question has one.
export function MarkReasons({ kind, reasons }: { kind: "word" | "excel"; reasons: QuestionReasons | undefined }) {
  if (!reasons) return null;
  const lines = reasonLines(kind, reasons);
  const solution = typeof reasons.solution === "string" ? reasons.solution.trim() : "";
  if (!lines.length && !solution) return null;
  return (
    <div className="mt-2 space-y-1.5">
      {lines.length > 0 && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs print:border-slate-300 print:bg-white">
          <p className="font-black text-rose-800">Why marks were cut <span className="font-bold text-rose-700">/ नंबर क्यों कटे</span></p>
          <ul className="mt-1 space-y-0.5">
            {lines.map((line, index) => (
              <li key={index} className={line.ok === false ? "font-bold text-rose-800" : line.ok ? "text-emerald-700" : "text-slate-600"}>
                <span aria-hidden className="mr-1">{line.ok === false ? "✘" : line.ok ? "✔" : "•"}</span>{line.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      {solution && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs print:border-slate-300 print:bg-white">
          <p className="font-black text-emerald-800">How to do it <span className="font-bold text-emerald-700">/ सही तरीका</span></p>
          <p className="mt-1 whitespace-pre-wrap leading-5 text-emerald-950">{withBold(solution)}</p>
        </div>
      )}
    </div>
  );
}

// The solutions mark key words as **bold** (the Paper solution page's style): show those bold, everything else as text.
function withBold(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={index}>{part.slice(2, -2)}</strong> : <span key={index}>{part}</span>);
}

// The page's one-line note when the reasons exist but are held back (a live exam whose result is not open for this
// student yet: a part still to hand in -- migration 202612061900).
export function MarkReasonsLater() {
  return <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">Where your marks were cut, and how to do each question, is shown once your live exam result opens (all parts submitted). / सभी भाग जमा होने पर जब आपका रिज़ल्ट खुलेगा, तब यहाँ दिखेगा कि किस प्रश्न में नंबर क्यों कटे और सही तरीका क्या है।</p>;
}

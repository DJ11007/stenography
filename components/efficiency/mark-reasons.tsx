import { reasonLines, type QuestionReasons } from "@/lib/mark-reasons";

// "Why marks were cut" under a question of the Word / Excel result page (lib/mark-reasons.ts): every check of the
// marking rule, ✔ what was right, ✘ what was asked and what the student's paper has instead.
export function MarkReasons({ kind, reasons }: { kind: "word" | "excel"; reasons: QuestionReasons | undefined }) {
  if (!reasons) return null;
  const lines = reasonLines(kind, reasons);
  if (!lines.length) return null;
  return (
    <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs print:border-slate-300 print:bg-white">
      <p className="font-black text-rose-800">Why marks were cut <span className="font-bold text-rose-700">/ नंबर क्यों कटे</span></p>
      <ul className="mt-1 space-y-0.5">
        {lines.map((line, index) => (
          <li key={index} className={line.ok === false ? "font-bold text-rose-800" : line.ok ? "text-emerald-700" : "text-slate-600"}>
            <span aria-hidden className="mr-1">{line.ok === false ? "✘" : line.ok ? "✔" : "•"}</span>{line.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

// The page's one-line note when the reasons exist but are held back (a live exam is still open for others).
export function MarkReasonsLater() {
  return <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-bold text-amber-900">Where your marks were cut is shown for every question once this live exam has closed for all students. / सभी छात्रों के लिए लाइव टेस्ट बंद होने के बाद यहाँ दिखेगा कि किस प्रश्न में नंबर क्यों कटे।</p>;
}

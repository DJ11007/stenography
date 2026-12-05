"use client";
import { useOptionalTypingStudent } from "./typing-student-provider";

// The signed-in student's name, faint and repeated, over a passage, question paper or solution (A2, owner, 5 Dec
// 2026): a photo or screenshot of it shows whose copy it was. Put it as the first child of a `relative` box; it does
// not catch clicks and is printed too.
export function NameWatermark({ count = 60 }: { count?: number }) {
  const student = useOptionalTypingStudent();
  if (!student) return null;
  const { name, phone } = student;
  const label = `${name}${phone ? ` · ••${phone.slice(-4)}` : ""} · sctyping.com`;
  return (
    <div className="sc-watermark" aria-hidden="true">
      <div className="sc-watermark-grid">{Array.from({ length: count }, (_, index) => <span key={index}>{label}</span>)}</div>
    </div>
  );
}

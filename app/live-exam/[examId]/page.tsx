import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { patternById, sectionInstructions } from "@/lib/live-exam";
import { studentPhotoUrl } from "@/lib/student-photo";
import { createClient } from "@/lib/supabase/server";
import { handInOverdueLiveEfficiency } from "@/lib/live-exam-hand-in";
import { LiveExamRoom, type LiveExamState } from "./live-exam-room";
import { CopyGuard } from "@/app/typing/_components/copy-guard";
import { TypingStudentProvider } from "@/app/typing/_components/typing-student-provider";

export const metadata: Metadata = { title: "Live Exam", robots: { index: false, follow: false } };

// One live exam: the exam login (with the peripheral check and the instructions), then the exam room on the server's
// clock. An admin may open it as a preview (nothing is submitted).
export default async function LiveExamPage({ params }: { params: Promise<{ examId: string }> }) {
  const { examId } = await params;
  const user = await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("role, full_name, is_active, approved").eq("id", user.id).maybeSingle();
  const preview = profile?.role === "admin";
  if (!preview && (profile?.role !== "student" || profile.is_active === false || profile.approved === false)) redirect("/login");
  // Word / Excel parts whose time is over are handed in from their last autosave first (migration 202612061400),
  // at most every 30 s per exam (lib/live-exam-hand-in.ts).
  await handInOverdueLiveEfficiency(supabase, examId);
  const { data: state, error } = await supabase.rpc("live_exam_state", { p_exam_id: examId });
  if (error || !state) notFound();
  const exam = state as LiveExamState;
  // A Hybrid practice try (a private copy of a closed live exam, migration 202612050500): the room says PRACTICE and
  // offers "Practise again" with its result.
  const { data: own } = await supabase.from("live_exams").select("practice_of").eq("id", examId).maybeSingle();
  const practiceOf = (own?.practice_of as string | null | undefined) ?? null;
  const pattern = patternById(exam.pattern);
  const instructions = [...sectionInstructions(exam.sections), ...(pattern?.instructions ?? []), ...(exam.instructions ?? "").split("\n").map((line) => line.trim()).filter(Boolean)];
  const room = (
    <LiveExamRoom
      initial={exam}
      instructions={instructions}
      preview={preview}
      practiceOf={practiceOf}
      candidate={{ name: profile?.full_name?.trim() || "Candidate", loginId: user.email ?? "", rollNumber: user.id.slice(0, 8).toUpperCase(), photoUrl: await studentPhotoUrl(supabase, user.id) }}
    />
  );
  // A student gets the same copy protection and name watermark as in the Typing section (A2, 5 Dec 2026).
  if (preview) return room;
  return <TypingStudentProvider student={{ name: profile?.full_name?.trim() || "Student", email: user.email || "", phone: user.phone || null }}><CopyGuard />{room}</TypingStudentProvider>;
}

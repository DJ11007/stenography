import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";
import { practiceSet, practiceSets } from "@/lib/formula-practice-sets";
import { PracticeSheet } from "./practice-sheet";

export const metadata: Metadata = { title: "Excel Formula Practice", description: "Excel formula practice on the full Excel screen, checked like the Excel Efficiency test." };

export default async function FormulaPracticeSetPage({ params }: { params: Promise<{ setId: string }> }) {
  const { setId } = await params;
  const set = practiceSet(setId.toUpperCase());
  if (!set) notFound();
  const access = await formulaPracticeAccess();
  if (access.state !== "ok") redirect("/typing/formula-practice");

  let solved: string[] = [];
  if (!access.isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.from("formula_practice_progress").select("question_id").eq("student_id", access.userId).in("question_id", set.questionIds);
    solved = (data ?? []).map((row) => row.question_id as string);
  }
  const all = practiceSets(), next = all[all.indexOf(set) + 1];
  return (
    <PracticeSheet
      key={set.id}
      set={{ id: set.id, title: set.title, kind: set.kind, intro: set.intro, timed: set.timed, questions: set.questions, document: set.document }}
      initialSolved={solved}
      canSave={!access.isAdmin}
      storageKey={`formula-practice:${access.userId}:${set.id}`}
      next={next ? { id: next.id, title: next.title } : undefined}
    />
  );
}

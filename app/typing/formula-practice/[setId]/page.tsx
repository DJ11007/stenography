import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formulaPracticeAccess } from "@/lib/formula-practice-access";
import { TEST_MARKS, practiceSet, practiceSets, testMinutes } from "@/lib/formula-practice-sets";
import { PracticeSheet } from "./practice-sheet";

export const metadata: Metadata = { title: "Excel Formula Practice", description: "Excel formula practice on the full Excel screen, checked like the Excel Efficiency test." };

const newSeed = () => 1 + Math.floor(Math.random() * 999_999);

// ?seed=N: a fresh sheet of an exam-style set (New sheet). ?mode=test: the set as a timed test, always on a new sheet.
export default async function FormulaPracticeSetPage({ params, searchParams }: { params: Promise<{ setId: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { setId } = await params;
  const query = await searchParams;
  const id = setId.toUpperCase();
  const base = practiceSet(id);
  if (!base) notFound();
  const access = await formulaPracticeAccess();
  if (access.state !== "ok") redirect("/typing/formula-practice");

  const test = query.mode === "test" && base.kind === "exam";
  const asked = Number(query.seed);
  const seed = base.kind === "exam" && Number.isInteger(asked) && asked > 0 && asked <= 999_999 ? asked : 0;
  if (test && !seed) redirect(`/typing/formula-practice/${id}?mode=test&seed=${newSeed()}`);
  const set = practiceSet(id, seed)!;

  let solved: string[] = [];
  if (!access.isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.from("formula_practice_progress").select("question_id").eq("student_id", access.userId).in("question_id", set.questionIds);
    solved = (data ?? []).map((row) => row.question_id as string);
  }
  const all = practiceSets(), next = all[all.findIndex((s) => s.id === set.id) + 1];
  return (
    <PracticeSheet
      key={`${set.id}:${seed}:${test ? "test" : "practice"}`}
      set={{ id: set.id, title: set.title, kind: set.kind, intro: set.intro, timed: set.timed, questions: set.questions, document: set.document }}
      seed={seed}
      test={test ? { minutes: testMinutes(set), marks: TEST_MARKS } : undefined}
      initialSolved={solved}
      canSave={!access.isAdmin}
      userKey={access.userId}
      next={next ? { id: next.id, title: next.title } : undefined}
    />
  );
}

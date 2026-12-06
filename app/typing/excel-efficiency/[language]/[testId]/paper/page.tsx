import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { efficiencyPlanLock } from "../../../../_components/plan-locked";
import { QuestionPaperSheet } from "@/components/efficiency/question-paper-sheet";
import { loadQuestionPaper } from "@/lib/question-paper";

type Props = { params: Promise<{ language: string; testId: string }> };

// Depends on live admin state (question_paper_ready) and the signed-in user's own role: never prerender/cache it.
export const dynamic = "force-dynamic";

// The Excel Efficiency test's printable question paper (see lib/question-paper.ts). The page title is the PDF's name.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const route = await params;
  const paper = await loadQuestionPaper("excel", route.language, route.testId);
  return { title: paper ? `${paper.language} Excel ${paper.title} - Question Paper` : "Question Paper", robots: { index: false } };
}

export default async function ExcelQuestionPaperPage({ params }: Props) {
  const route = await params;
  const paper = await loadQuestionPaper("excel", route.language, route.testId);
  if (!paper) notFound();
  const planLock = await efficiencyPlanLock("excel", route.testId, route.language);
  if (planLock) return planLock;
  return <QuestionPaperSheet paper={paper} backHref={`/typing/excel-efficiency/${route.language}/${route.testId}/instructions`} />;
}

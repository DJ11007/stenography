import type { Metadata } from "next";
import { AuthShell } from "../_components/auth-shell";
import { BenefitTicker, FloatingReviews, LatestToppers, LiveExamCountdown, ReviewStrip, SelectedStudentsStrip } from "../_components/auth-showcase";
import { getHomePublicData } from "@/lib/home-public-cache";
import { getSuccessStories } from "@/lib/success-stories";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Student Login",
  description: "Log in to Samradhi Classes for your typing tests, efficiency tests, stenography practice and results.",
  alternates: { canonical: "/login" },
};

// Login (owner, 15 Dec 2026: "a student who comes here should not go back without logging in"): the form, a big
// "create a free account" button, and beside it the next live exam's countdown, the selected students running, their
// feedback, and the latest toppers. Everything public comes from one-minute caches (no extra load per visit).
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { confirmed } = await searchParams;
  const [{ liveExamRankers, upcomingLiveExams }, stories] = await Promise.all([
    getHomePublicData().catch(() => ({ liveExamRankers: [], upcomingLiveExams: [] })),
    getSuccessStories(),
  ]);
  const latest = liveExamRankers[0]?.exam_title;
  return (
    <AuthShell title="स्वागत है 👋 Welcome back" subtitle="अपने Samradhi Classes अकाउंट में Login करें" wide backdrop={<FloatingReviews stories={stories} />}>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-x-8">
        <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
          {confirmed && (
            <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              Your email is confirmed. Please sign in.
            </p>
          )}
          <LoginForm />
          <div className="mt-5 hidden lg:block"><BenefitTicker heading="Login करते ही आपके लिए" /></div>
        </div>

        <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-start-1">
          <LiveExamCountdown exams={upcomingLiveExams} />
          <SelectedStudentsStrip stories={stories} />
        </div>

        <div className="min-w-0 space-y-4 lg:col-start-2 lg:row-start-2">
          <ReviewStrip stories={stories} />
          {latest && <LatestToppers title={latest} rankers={liveExamRankers.filter((ranker) => ranker.exam_title === latest)} />}
        </div>
      </div>
    </AuthShell>
  );
}

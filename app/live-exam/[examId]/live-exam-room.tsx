"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ConfigurableTypingExam } from "@/app/typing/_components/configurable-typing-exam";
import { TypingStudentProvider } from "@/app/typing/_components/typing-student-provider";
import { formatDuration, weakestPart } from "@/lib/live-exam";
import { StartTestButton } from "@/app/_components/start-test-button";
import { startHybridPractice } from "../practice/actions";
import { WordWorkspace } from "@/app/typing/word-efficiency/[language]/[testId]/workspace/word-workspace";
import { ExcelWorkspace } from "@/app/typing/excel-efficiency/[language]/[testId]/workspace/excel-workspace";
import { finalizeLiveExamEfficiency, loadLiveExamTypingSection, recordLiveExamEfficiency, startLiveExamEfficiencySection, type LiveEfficiencySection, type LiveTypingSection } from "../actions";
import { recordManagedAttempt } from "@/app/tests/actions";
import { clearLiveExamDraft, clearPendingAttempt, readLiveExamDraft, readPendingAttempt } from "@/lib/pending-attempts";
import { createClient } from "@/lib/supabase/client";
import { PasswordInput } from "@/app/_components/password-input";
import { usePartHandIn } from "./use-part-hand-in";

export type LiveExamSectionState = {
  id: string; position: number; kind: "typing" | "word" | "excel"; language: "English" | "Hindi"; label: string; testId: string;
  durationSeconds: number; gapAfterSeconds: number; maxMarks: number; startsAt: string; endsAt: string; gapEndsAt: string; submitted: boolean;
};
export type LiveExamState = {
  id: string; title: string; pattern: string; status: string; instructions: string | null; startsAt: string; resultsAt: string | null;
  // Per-student-window exams only (see supabase/migrations/202611141500_live_exam_per_student_window.sql):
  // null/absent for a legacy exam, where resultsAt above still governs everyone's reveal time together.
  availableUntil?: string | null; resultsAvailableAt?: string | null; resultsReady?: boolean;
  serverNow: string; phase: "waiting" | "section" | "gap" | "finished" | "expired"; sections: LiveExamSectionState[]; alreadyCompleted?: boolean;
};
type Candidate = { name: string; loginId: string; rollNumber: string; photoUrl?: string | null };
type Phase = { kind: "waiting"; until: number } | { kind: "section"; section: LiveExamSectionState; until: number } | { kind: "gap"; after: LiveExamSectionState; next: LiveExamSectionState | null; until: number } | { kind: "finished" };
// Opening a part over weak internet: a failed request is tried again this many times, this far apart (~16 s in all),
// before the student sees "Could not open this part". Exam 10 (22 Nov 2026): one dropped request stopped a part.
const NETWORK_RETRIES = 8, NETWORK_RETRY_MS = 2000;
const NO_ATTEMPT_ID = "00000000-0000-0000-0000-000000000000";

const TIPS = [
  "Relax and take a deep breath — the next part starts by itself.",
  "Keep your fingers on the home row: A S D F for the left hand, J K L ; for the right.",
  "Do not refresh, close or leave this page. Your exam continues on its own.",
  "Sit straight, keep your wrists light and your eyes on the screen.",
  "Accuracy first, then speed: every correct word counts.",
  "If the internet stops, open this page again — you will rejoin the part that is running.",
];

const clock = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(total / 3600), minutes = Math.floor((total % 3600) / 60), seconds = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
};
const istTime = (iso: string | number) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" });
const istDateTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

// Which part of the exam the server clock is in now (the sections' times come from the server's timeline).
// Waits until the FIRST PART starts, not just the exam's published start: a per-student exam's first part starts
// 1 minute after that student logs in (start_live_exam_attempt), and those 60 seconds show the countdown.
function phaseAt(now: number, state: LiveExamState): Phase {
  const first = state.sections[0];
  const start = Math.max(Date.parse(state.startsAt), first ? Date.parse(first.startsAt) : 0);
  if (now < start) return { kind: "waiting", until: start };
  for (const [index, section] of state.sections.entries()) {
    if (now < Date.parse(section.endsAt)) return { kind: "section", section, until: Date.parse(section.endsAt) };
    if (now < Date.parse(section.gapEndsAt)) return { kind: "gap", after: section, next: state.sections[index + 1] ?? null, until: Date.parse(section.gapEndsAt) };
  }
  return { kind: "finished" };
}

export function LiveExamRoom({ initial, instructions, candidate, preview, practiceOf = null }: { initial: LiveExamState; instructions: string[]; candidate: Candidate; preview: boolean; practiceOf?: string | null }) {
  const badge = practiceOf ? "PRACTICE" : "LIVE EXAM";
  const [state, setState] = useState(initial);
  // Server time minus this computer's time, so every countdown follows the exam server, not the PC clock.
  const offset = useRef(0);
  const [serverOffset, setServerOffset] = useState(0);
  const [now, setNow] = useState(() => Date.parse(initial.serverNow));
  useEffect(() => { offset.current = Date.parse(initial.serverNow) - Date.now(); setServerOffset(offset.current); }, [initial.serverNow]);
  const refresh = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase.rpc("live_exam_state", { p_exam_id: initial.id });
    if (data) { const next = data as LiveExamState; offset.current = Date.parse(next.serverNow) - Date.now(); setServerOffset(offset.current); setState(next); }
  }, [initial.id]);
  // The parts start and end on this screen's own clock (server time + offset); the server is asked again only to catch
  // a changed exam or a drifting PC clock. With many students at once (a lab batch, 1000+ students) every room asking
  // at the same moment overloaded the database (Live Exam 23, 8 Dec 2026), so each room asks every 60-75 s, and after a
  // part starts or ends it waits a random 3-20 s before asking, spreading the rooms out.
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now() + offset.current), 250);
    const poll = window.setInterval(() => { void refresh(); }, 60000 + Math.floor(Math.random() * 15000));
    return () => { window.clearInterval(tick); window.clearInterval(poll); };
  }, [refresh]);
  const phase = useMemo(() => phaseAt(now, state), [now, state]);
  const lastKind = useRef(phase.kind);
  useEffect(() => {
    if (lastKind.current === phase.kind) return;
    lastKind.current = phase.kind;
    const later = window.setTimeout(() => { void refresh(); }, 3000 + Math.floor(Math.random() * 17000));
    return () => window.clearTimeout(later);
  }, [phase.kind, refresh]);

  // Per-student-window exams: records this student's start (the server keeps the first one, so calling it again is
  // harmless). Called from the browser, not through a server action (a page loaded before a deploy can no longer call
  // those), and tried again over weak internet. Without a start the student's timeline is the exam's opening time,
  // so every part looks over and the room says "You did not appear" (Live Exam 20, 5 Dec 2026).
  const recordStart = useCallback(async () => {
    if (!initial.availableUntil || preview) return true;
    const supabase = createClient();
    // The server ignores a start sent without the student's session (it returns no error), so the start is read back
    // and sent again until it is really there (Nisha, Live Exam 23, 8 Dec 2026: the call right after the exam login
    // went out without the session, no start was saved, and the room said "You did not appear").
    const examOpen = () => { const at = Date.now() + offset.current; return at >= Date.parse(initial.startsAt) && at <= Date.parse(initial.availableUntil!); };
    for (let attempt = 0; attempt < NETWORK_RETRIES; attempt++) {
      await supabase.auth.getSession();
      const { error } = await supabase.rpc("start_live_exam_attempt", { p_exam_id: initial.id });
      if (!error) {
        if (!examOpen()) return true;
        const { data: saved } = await supabase.from("live_exam_student_starts").select("started_at").eq("exam_id", initial.id).maybeSingle();
        if (saved) return true;
      }
      await new Promise((resolve) => window.setTimeout(resolve, NETWORK_RETRY_MS));
    }
    return false;
  }, [initial.id, initial.availableUntil, initial.startsAt, preview]);

  // The exam login is asked once per browser tab and STUDENT; reloading the page during the exam does not ask again.
  // The student's login ID is part of the key: on a shared lab PC the next student in the same tab must log in
  // (5 Dec 2026: the key was per exam only, so the next student skipped the login, never started, and was told
  // "You did not appear").
  const loginKey = `live-exam-login:${initial.id}:${candidate.loginId.toLowerCase()}`;
  const [loggedIn, setLoggedIn] = useState(false);
  useEffect(() => {
    let remembered = false;
    try { remembered = sessionStorage.getItem(loginKey) === "1"; } catch { /* storage unavailable */ }
    if (!remembered) return;
    // Back after a reload: make sure the start is recorded, then open the room on the student's own timeline.
    // A start that still could not be saved goes back to the exam login (which says so), not to "You did not appear".
    void recordStart().then(async (ok) => {
      if (!ok) { try { sessionStorage.removeItem(loginKey); } catch { /* storage unavailable */ } return; }
      await refresh();
      setLoggedIn(true);
    });
  }, [loginKey]); // eslint-disable-line react-hooks/exhaustive-deps -- once after mount
  const [fullScreen, setFullScreen] = useState(true);
  useEffect(() => { const onChange = () => setFullScreen(Boolean(document.fullscreenElement)); onChange(); document.addEventListener("fullscreenchange", onChange); return () => document.removeEventListener("fullscreenchange", onChange); }, []);
  const examOver = phase.kind === "finished";
  // A student who never submitted a single part must not be told "Exam completed" (they did not sit it).
  const notAppeared = !state.sections.some((section) => section.submitted);
  useEffect(() => {
    if (!loggedIn || examOver) return;
    const onKey = (event: KeyboardEvent) => { if (event.key !== "Escape") enterFullScreen(); };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", enterFullScreen, true);
    return () => { document.removeEventListener("keydown", onKey, true); document.removeEventListener("pointerdown", enterFullScreen, true); };
  }, [loggedIn, examOver]);

  const timeLeft = phase.kind === "finished" ? 0 : phase.until - now;
  // A running part not yet submitted fills the main area with its workspace (an admin preview of Word / Excel shows a card).
  const workspaceOpen = phase.kind === "section" && !phase.section.submitted && (phase.section.kind === "typing" || !preview);
  // The part's screen stays open past its end until it has handed the answer in (see use-part-hand-in.ts).
  const openSection = loggedIn && workspaceOpen && phase.kind === "section" ? phase.section : null;
  const { active, handIn } = usePartHandIn(openSection, preview, () => { void refresh(); });
  // The candidate panel hides by itself as soon as ANY part opens (typing, Word or Excel: more room for the test) and
  // comes back by itself for the break / next-part countdown (owner, 5 Dec 2026: it used to reappear when a typing
  // part started). ◀ / ▶ still toggles it by hand in between.
  const [paneHidden, setPaneHidden] = useState(false);
  const activeId = active?.id ?? null;
  useEffect(() => { setPaneHidden(activeId !== null); }, [activeId]);
  // A typing part's passage and font are fetched shortly before it starts (the server allows 20 s), and shown at the
  // start second, so the part no longer opens 7 to 10 seconds late. Each room picks its own moment 7-16 s ahead, so a
  // batch starting together does not ask the server in the same second.
  const [preloaded, setPreloaded] = useState<Record<string, LiveTypingSection>>({});
  const [preloadLead] = useState(() => 7000 + Math.floor(Math.random() * 9000));
  const upcoming = !loggedIn ? null : phase.kind === "waiting" ? state.sections[0] ?? null : phase.kind === "gap" ? phase.next : null;
  const soon = upcoming && upcoming.kind === "typing" && phase.kind !== "finished" && phase.kind !== "section" && phase.until - now <= preloadLead ? upcoming : null;
  useEffect(() => {
    if (!soon) return;
    void loadLiveExamTypingSection(soon.id).then((result) => {
      if (!result.ok) return;
      setPreloaded((current) => ({ ...current, [soon.id]: result.section }));
      const system = result.section.preset.inputSystems[0];
      if (system?.requiredFontAsset) void fetch(system.requiredFontAsset).then(() => document.fonts.load(`16px ${system.fontStack}`)).catch(() => { /* loaded again at the start */ });
    }).catch(() => { /* the part loads itself at the start */ });
  }, [soon?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- once per upcoming part
  const finalKey = `live-exam-final:${initial.id}`;
  // Final Submit is offered only while it can still hand an answer in (until 15 minutes after the last part, as the
  // server allows); an exam opened later goes straight to the result.
  const lastEnd = Math.max(...state.sections.map((section) => Date.parse(section.endsAt)));
  const finalOpen = now < lastEnd + 15 * 60000;
  const [finalDone, setFinalDone] = useState(false);
  useEffect(() => { try { if (localStorage.getItem(finalKey) === "1") setFinalDone(true); } catch { /* storage unavailable */ } }, [finalKey]); // eslint-disable-line react-hooks/set-state-in-effect -- read once after mount

  // Per-student-window exams: the student's own clock starts now, at actual login -- not back when this
  // page first loaded (before they had even seen this screen) -- then the room re-fetches so it opens
  // already anchored to this moment, instead of to whatever a stale pre-login snapshot had.
  const handleLogin = async (): Promise<string | null> => {
    // The tab remembers the login only once the start is recorded, so a failed start asks for the login again.
    if (!(await recordStart())) return "Could not start your exam (internet problem). Check the internet and press Login again.";
    try { sessionStorage.setItem(loginKey, "1"); } catch { /* storage unavailable */ }
    await refresh();
    setLoggedIn(true);
    return null;
  };
  // Every part already handed in: nothing left to start, so the result opens without the exam login again (owner,
  // 6 Dec 2026 -- students come back here for their result and answer copies).
  const allSubmitted = state.sections.length > 0 && state.sections.every((section) => section.submitted);
  if (!loggedIn && !allSubmitted) return <ExamLogin badge={badge} title={state.title}startsAt={state.startsAt} availableUntil={state.availableUntil} instructions={instructions} candidate={candidate} preview={preview} onLogin={handleLogin} />;

  const running = phase.kind === "section" ? phase.section.label : phase.kind === "gap" ? "Break" : phase.kind === "waiting" ? "Not started" : "Completed";
  return (
    <main className="flex h-dvh flex-col overflow-hidden bg-[#eef2f7]">
      <header className="flex shrink-0 flex-wrap items-center gap-3 bg-[#0b2e59] px-4 py-2 text-white">
        <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-black tracking-widest">{badge}</span>
        <h1 className="min-w-0 flex-1 truncate text-base font-black">{state.title}</h1>
        <span className="text-xs text-white/70">Server time</span>
        <span className="font-mono text-sm font-black">{istTime(now)}</span>
        {!fullScreen && phase.kind !== "finished" && <button type="button" onClick={enterFullScreen} className="rounded bg-amber-400 px-3 py-1 text-xs font-black text-amber-950 hover:bg-amber-300">⛶ Full screen</button>}
      </header>
      {preview && <p className="bg-amber-300 px-4 py-1 text-center text-xs font-black text-amber-950">Admin preview — nothing you do here is submitted.</p>}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {paneHidden
          ? <button type="button" onClick={() => setPaneHidden(false)} title="Show candidate details" className="hidden shrink-0 items-center justify-center border-r border-slate-300 bg-white px-1 text-xs font-black text-[#0b2e59] hover:bg-blue-50 md:flex">▶</button>
          : <CandidatePanel candidate={candidate} running={running} timeLeft={phase.kind === "finished" ? null : clock(timeLeft)} sections={state.sections} now={now} onHide={() => setPaneHidden(true)} />}
        <section className={`flex min-h-0 min-w-0 flex-1 justify-center overflow-auto ${active ? "items-stretch p-0" : "items-center p-4 sm:p-8"}`}>
          {/* One fixed place for the part's screen, so it is the same screen while it hands in after the end. */}
          {active && (active.kind === "typing"
            ? <TypingSection key={active.id} section={active} preloaded={preloaded[active.id]} serverOffset={serverOffset} candidate={candidate} preview={preview} lastPart={active.position === state.sections.length} onSaved={(result) => { if (result) handIn(active.id); }} />
            : <EfficiencySection key={active.id} section={active} serverOffset={serverOffset} onSaved={() => handIn(active.id)} />)}
          {!active && phase.kind === "waiting" && <WaitScreen title="The exam starts in" until={phase.until} now={now} next={state.sections[0] ?? null} />}
          {!active && phase.kind === "gap" && <WaitScreen title={`${phase.after.label} is over. Break`} until={phase.until} now={now} next={phase.next} />}
          {!active && phase.kind === "section" && !workspaceOpen && (
            <div className="w-full max-w-2xl rounded-3xl bg-white p-8 text-center shadow-lg">
              <p className="text-xs font-black uppercase tracking-widest text-[#0b2e59]">Part {phase.section.position} of {state.sections.length}</p>
              <h2 className="mt-2 text-3xl font-black text-slate-900">{phase.section.label}</h2>
              <p className="mt-1 text-slate-600">{formatDuration(phase.section.durationSeconds)} · {phase.section.maxMarks} marks</p>
              <p className="mt-6 font-mono text-6xl font-black text-[#0b2e59]">{clock(timeLeft)}</p>
              <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{phase.section.submitted
                ? phase.section.position === state.sections.length
                  ? "✓ This part is submitted. This was the last part: your result appears on this page after the exam ends."
                  : "✓ This part is submitted. Wait for the next part; it starts by itself."
                : `Admin preview: students get the ${phase.section.label} test here. (A preview cannot start a real attempt.)`}</p>
            </div>
          )}
          {!active && phase.kind === "finished" && !preview && !finalDone && finalOpen && (
            <FinalSubmit examId={state.id} sections={state.sections} refresh={refresh} onDone={() => { try { localStorage.setItem(finalKey, "1"); } catch { /* storage unavailable */ } setFinalDone(true); }} />
          )}
          {!active && phase.kind === "finished" && !preview && notAppeared && (finalDone || !finalOpen) && (
            <div className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-lg">
              <p className="text-5xl">⏰</p>
              <h2 className="mt-3 text-3xl font-black text-slate-900">You did not appear in this exam</h2>
              <p className="mt-2 text-slate-600">
                {state.availableUntil ? `This exam was open until ${istDateTime(state.availableUntil)}` : "This exam has finished"}, and no part was submitted from your account, so there is no result to show.
              </p>
              <p className="mt-3 text-sm text-slate-500">If you think this is a mistake, please contact Samradhi Classes.</p>
            </div>
          )}
          {!active && phase.kind === "finished" && (preview || finalDone || !finalOpen) && !(!preview && notAppeared && (finalDone || !finalOpen)) && (
            <div className="w-full max-w-xl rounded-3xl bg-white p-8 text-center shadow-lg">
              <p className="text-5xl">✓</p>
              <h2 className="mt-3 text-3xl font-black text-slate-900">Exam completed</h2>
              <p className="mt-2 text-slate-600">All parts of this exam are over. Thank you.</p>
              {!preview && (state.availableUntil
                ? Boolean(state.resultsReady)
                : (!state.resultsAt || now >= Date.parse(state.resultsAt)))
                ? <OwnResult examId={state.id} sections={state.sections} practiceOf={practiceOf} />
                : <p className="mt-4 rounded-xl bg-blue-50 p-4 text-sm font-bold text-blue-900">
                    {state.availableUntil
                      ? (state.resultsAvailableAt ? `Your result will be shown from ${istDateTime(state.resultsAvailableAt)}.` : "Your result will be shown soon.")
                      : (state.resultsAt ? `Results will be shown from ${istDateTime(state.resultsAt)}.` : "Results will be shown soon.")}
                  </p>}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

// Left side, all through the exam: photo (initials when there is none), name, login ID, password masked, roll number,
// the part running now and its time left, and each part's status.
function CandidatePanel({ candidate, running, timeLeft, sections, now, onHide }: { candidate: Candidate; running: string; timeLeft: string | null; sections: LiveExamSectionState[]; now: number; onHide: () => void }) {
  const initials = candidate.name.split(/\s+/u).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "C";
  return (
    <aside className="relative w-full shrink-0 overflow-y-auto border-b border-slate-300 bg-white p-4 md:w-[8.75rem] md:border-b-0 md:border-r md:p-2">
      <button type="button" onClick={onHide} title="Hide candidate details (more room for the test)" className="absolute right-1 top-1 hidden rounded px-1 text-xs font-black text-slate-500 hover:bg-slate-100 hover:text-[#0b2e59] md:block">◀</button>
      <div className="flex items-center gap-3 md:flex-col md:text-center">
        {candidate.photoUrl
          ? <img src={candidate.photoUrl} alt="Candidate photo" className="h-20 w-20 shrink-0 rounded-lg border-2 border-[#0b2e59] object-cover md:h-16 md:w-14" />
          : <div aria-label="Candidate photo" className="grid h-20 w-20 shrink-0 place-items-center rounded-lg border-2 border-[#0b2e59] bg-[#dbe7f5] text-2xl font-black text-[#0b2e59] md:h-16 md:w-14 md:text-lg">{initials}</div>}
        <div className="min-w-0">
          <p className="truncate text-lg font-black text-slate-900 md:text-sm" title={candidate.name}>{candidate.name}</p>
          <p className="text-xs text-slate-500">Roll No. {candidate.rollNumber}</p>
        </div>
      </div>
      <dl className="mt-4 grid gap-2 text-sm md:mt-3 md:gap-1.5 md:text-xs">
        <div className="rounded-lg bg-slate-50 px-3 py-2 md:px-2 md:py-1.5"><dt className="text-[11px] font-black uppercase tracking-wider md:text-[9px] text-slate-500">Login ID</dt><dd className="break-all font-bold text-slate-900">{candidate.loginId || "—"}</dd></div>
        <div className="rounded-lg bg-slate-50 px-3 py-2 md:px-2 md:py-1.5"><dt className="text-[11px] font-black uppercase tracking-wider md:text-[9px] text-slate-500">Password</dt><dd className="font-mono font-bold tracking-[0.3em] text-slate-900 md:tracking-[0.15em]">XXXXXX</dd></div>
        <div className="rounded-lg bg-[#0b2e59] px-3 py-2 text-white md:px-2 md:py-1.5"><dt className="text-[11px] font-black uppercase tracking-wider md:text-[9px] text-white/70">Now</dt><dd className="font-bold">{running}</dd>{timeLeft && <dd className="font-mono text-2xl font-black md:text-xl">{timeLeft}</dd>}</div>
      </dl>
      <ol className="mt-4 grid gap-1.5 text-sm md:mt-3 md:gap-1">
        {sections.map((section) => {
          const status = section.submitted ? "Submitted" : now >= Date.parse(section.endsAt) ? "Over" : now >= Date.parse(section.startsAt) ? "Running" : istTime(section.startsAt).slice(0, 5);
          return <li key={section.id} className="flex min-w-0 items-center justify-between gap-2 rounded-md border border-slate-200 px-2.5 py-1.5 md:px-2"><span className="min-w-0 truncate font-bold text-slate-800 md:text-xs" title={section.label}>{section.position}. {section.label}</span><span className={`shrink-0 text-xs font-black ${status === "Running" ? "text-green-700" : status === "Submitted" ? "text-blue-700" : "text-slate-500"}`}>{status}</span></li>;
        })}
      </ol>
    </aside>
  );
}

// Before the exam and in each break: a big countdown, what comes next, and a changing tip.
function WaitScreen({ title, until, now, next }: { title: string; until: number; now: number; next: LiveExamSectionState | null }) {
  const tip = TIPS[Math.floor(now / 12000) % TIPS.length];
  // The last 10 seconds before a part starts: red figures in a red box that blinks twice a second (owner, 5 Dec 2026).
  const left = until - now;
  const finalSeconds = left > 0 && left <= 10000;
  const blinkOn = Math.floor(now / 500) % 2 === 0;
  return (
    <div className="w-full max-w-2xl rounded-3xl bg-white p-8 text-center shadow-lg">
      <p className="text-sm font-black uppercase tracking-widest text-slate-500">{title}</p>
      <p aria-live={finalSeconds ? "polite" : undefined} className={`mt-3 font-mono text-7xl font-black sm:text-8xl ${finalSeconds
        ? `rounded-2xl border-4 border-red-600 px-4 py-2 transition-colors duration-150 ${blinkOn ? "bg-red-600 text-white shadow-[0_0_32px_rgba(220,38,38,0.6)]" : "bg-red-50 text-red-600"}`
        : "border-4 border-transparent px-4 py-2 text-[#0b2e59]"}`}>{clock(left)}</p>
      {finalSeconds && <p className="mt-2 text-sm font-black uppercase tracking-widest text-red-600">Get ready — the test starts now</p>}
      {next && <p className="mt-6 text-lg text-slate-700">Next: <strong>{next.label}</strong> — {formatDuration(next.durationSeconds)}. It starts automatically at <strong>00:00</strong>.</p>}
      <p className="mt-6 rounded-xl bg-green-50 p-4 text-sm font-bold text-green-900">{tip}</p>
    </div>
  );
}

// The exam login: the candidate types their own login ID and password again (checked against their own account only),
// can test the keyboard first, and reads the instructions.
// Full screen for the whole page; only works from a click, and quietly does nothing where a browser refuses it.
function enterFullScreen() {
  if (typeof document === "undefined" || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
  void document.documentElement.requestFullscreen().catch(() => { /* refused: the button stays */ });
}

function ExamLogin({ badge, title, startsAt, availableUntil, instructions, candidate, preview, onLogin }: { badge: string; title: string; startsAt: string; availableUntil?: string | null; instructions: string[]; candidate: Candidate; preview: boolean; onLogin: () => Promise<string | null> }) {
  const [loginId, setLoginId] = useState(""), [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string | null>(null), [checking, setChecking] = useState(false), [peripheral, setPeripheral] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    enterFullScreen();
    setProblem(null);
    // Only this account: a different login ID is refused before anything is sent, so the session never switches.
    if (!candidate.loginId || loginId.trim().toLowerCase() !== candidate.loginId.toLowerCase()) { setProblem("This login ID does not match the account you are signed in with."); return; }
    setChecking(true);
    if (!preview) {
      const { error } = await createClient().auth.signInWithPassword({ email: candidate.loginId, password });
      if (error) { setChecking(false); setProblem("Wrong password. Type the password of your account."); return; }
    }
    const failed = await onLogin();
    if (failed) setProblem(failed);
    setChecking(false);
  };
  return (
    <main className="min-h-screen bg-[#eef2f7]">
      <header className="bg-[#0b2e59] px-4 py-3 text-white"><p className="text-xs font-black tracking-widest text-white/70">{badge}</p><h1 className="text-xl font-black">{title}</h1></header>
      <div className="mx-auto grid max-w-5xl gap-6 p-4 sm:p-8 lg:grid-cols-[360px_1fr]">
        <form onSubmit={submit} className="h-fit rounded-2xl bg-white p-6 shadow-md">
          <h2 className="text-xl font-black text-slate-900">Candidate login</h2>
          <p className="mt-1 text-sm text-slate-600">{availableUntil ? `Open until ${istDateTime(availableUntil)} — log in below whenever you are ready; your own timed attempt starts the moment you log in.` : `Exam starts ${istDateTime(startsAt)}`}</p>
          <label className="mt-5 grid gap-1.5 text-sm font-bold text-slate-700">Login ID<input className="input" type="email" autoComplete="username" required value={loginId} onChange={(event) => setLoginId(event.target.value)} placeholder="your login email" /></label>
          <label className="mt-3 grid gap-1.5 text-sm font-bold text-slate-700">Password<PasswordInput className="input w-full" autoComplete="current-password" required={!preview} value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {problem && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-bold text-red-800">{problem}</p>}
          <div className="mt-5 flex gap-2">
            <button disabled={checking} className="flex-1 rounded-xl bg-[#0b2e59] px-4 py-3 font-black text-white hover:bg-[#123f78] disabled:opacity-60">{checking ? "Checking…" : "Login"}</button>
            <button type="button" onClick={() => setPeripheral(true)} className="rounded-xl border-2 border-[#0b2e59] px-4 py-3 text-sm font-black text-[#0b2e59] hover:bg-blue-50">Peripheral Check</button>
          </div>
          {preview && <p className="mt-3 text-xs font-bold text-amber-700">Admin preview: type your own login ID; the password is not checked.</p>}
        </form>
        <section className="rounded-2xl bg-white p-6 shadow-md">
          <h2 className="text-xl font-black text-slate-900">Instructions</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">{instructions.map((line, index) => <li key={index}>{line}</li>)}</ol>
        </section>
      </div>
      {peripheral && <PeripheralCheck onClose={() => setPeripheral(false)} />}
    </main>
  );
}

// Peripheral check: a text box to try the keyboard (English letters only), with the last key shown big.
function PeripheralCheck({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState(""), [lastKey, setLastKey] = useState<string | null>(null);
  return (
    <div role="dialog" aria-modal aria-label="Peripheral check" className="fixed inset-0 z-50 flex flex-col bg-white">
      <header className="flex items-center justify-between bg-[#0b2e59] px-6 py-4 text-white"><h2 className="text-2xl font-black">Peripheral check — keyboard</h2><button type="button" onClick={onClose} className="rounded-lg px-4 py-1 text-3xl hover:bg-white/10" aria-label="Close">×</button></header>
      <div className="flex min-h-0 flex-1 flex-col gap-4 p-6">
        <p className="text-lg text-slate-700">Type in the box below (English). Each key you press is shown on the right. If every key works, close this and log in.</p>
        <div className="flex min-h-0 flex-1 flex-col gap-4 md:flex-row">
          <textarea autoFocus value={text} onKeyDown={(event) => setLastKey(event.key === " " ? "Space" : event.key)} onChange={(event) => setText(event.target.value.replace(/[^\x20-\x7E\n]/g, ""))} className="input min-h-48 flex-1 resize-none p-5 font-mono text-2xl leading-relaxed" placeholder="The quick brown fox jumps over the lazy dog 1234567890" />
          <div className="grid min-h-40 shrink-0 place-items-center rounded-2xl border-4 border-dashed border-slate-300 p-4 text-center md:w-72"><div><p className="text-base font-black uppercase tracking-widest text-slate-500">Last key</p><p className="mt-2 break-all font-mono text-6xl font-black text-[#0b2e59]">{lastKey ?? "—"}</p></div></div>
        </div>
        <p className="text-base font-bold text-slate-600">{text.length} characters typed</p>
        <button type="button" onClick={onClose} className="w-full rounded-xl bg-[#0b2e59] px-4 py-4 text-xl font-black text-white hover:bg-[#123d73]">Keyboard is working — close</button>
      </div>
    </div>
  );
}

// A typing part: its test is fetched when the part starts (the server refuses earlier), then the normal typing screen
// runs in live-exam mode — its clock ends with the part, the RSMSSB rules are fixed, and the attempt is saved with the
// part. An admin preview shows the same screen but saves nothing.
function TypingSection({ section, preloaded, serverOffset, candidate, preview, lastPart, onSaved }: { section: LiveExamSectionState; preloaded?: LiveTypingSection; serverOffset: number; candidate: Candidate; preview: boolean; lastPart: boolean; onSaved: (result: unknown) => void }) {
  const [loaded, setLoaded] = useState<LiveTypingSection | null>(preloaded ?? null), [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    if (preloaded) return;
    let cancelled = false;
    let tries = 0, netTries = 0, retry: number | undefined;
    // This PC may reach the start a moment before the server does: "not started yet" is asked again shortly.
    const load = () => void loadLiveExamTypingSection(section.id).then((result) => {
      if (cancelled) return;
      if (result.ok) { setLoaded(result.section); return; }
      if (/not started yet/i.test(result.error) && tries++ < 12) { retry = window.setTimeout(load, 1500); return; }
      setProblem(result.error);
    }).catch(() => {
      // A dropped or slow request (weak internet) is asked again a few times before the student is told to refresh.
      if (cancelled) return;
      if (netTries++ < NETWORK_RETRIES) { retry = window.setTimeout(load, NETWORK_RETRY_MS); return; }
      setProblem("Could not open this part. Check your internet and refresh the page.");
    });
    load();
    return () => { cancelled = true; window.clearTimeout(retry); };
  }, [section.id]); // eslint-disable-line react-hooks/exhaustive-deps -- a preloaded part needs no load
  if (problem) return <p role="alert" className="m-8 rounded-2xl bg-red-50 p-6 text-center font-bold text-red-800">{problem}</p>;
  if (!loaded) return <p className="m-8 rounded-2xl bg-white p-6 text-center font-bold text-slate-600 shadow">Opening {section.label}…</p>;
  return (
    <div className="live-part-fill-typing w-full">
      <TypingStudentProvider student={{ name: candidate.name, email: candidate.loginId, phone: null }}>
        <ConfigurableTypingExam preset={loaded.preset} mode="exam" customPreset managedTest={preview ? undefined : loaded.managedTest} adminPreview={preview}
          liveExam={{ sectionId: section.id, endsAt: Date.parse(section.endsAt), serverOffset, onSaved, lastPart }} />
      </TypingStudentProvider>
    </div>
  );
}

// A Word or Excel part: the student's attempt of the part's test is started (or carried on after a refresh) when the
// part opens, shown with its own screen in live-exam mode (no Exit; its timer never runs past the part's end), and
// linked to the part when submitted.
function EfficiencySection({ section, serverOffset, onSaved }: { section: LiveExamSectionState; serverOffset: number; onSaved: () => void }) {
  const [loaded, setLoaded] = useState<LiveEfficiencySection | null>(null), [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false, tries = 0, netTries = 0, retry: number | undefined;
    // Safe to ask again: the server carries on with the attempt this student already started in this part.
    const load = () => void startLiveExamEfficiencySection(section.id).then((result) => {
      if (cancelled) return;
      if (result.ok && "submitted" in result) { onSaved(); return; }
      if (result.ok) { setLoaded(result.section); return; }
      if (/not started yet/i.test(result.error) && tries++ < 12) { retry = window.setTimeout(load, 1500); return; }
      setProblem(result.error);
    }).catch(() => {
      if (cancelled) return;
      if (netTries++ < NETWORK_RETRIES) { retry = window.setTimeout(load, NETWORK_RETRY_MS); return; }
      setProblem("Could not open this part. Check your internet and refresh the page.");
    });
    load();
    return () => { cancelled = true; window.clearTimeout(retry); };
  }, [section.id]); // eslint-disable-line react-hooks/exhaustive-deps -- once per part
  if (problem) return <p role="alert" className="m-8 rounded-2xl bg-red-50 p-6 text-center font-bold text-red-800">{problem}</p>;
  if (!loaded) return <p className="m-8 rounded-2xl bg-white p-6 text-center font-bold text-slate-600 shadow">Opening {section.label}…</p>;
  const onSubmitted = () => { void recordLiveExamEfficiency(section.id, loaded.attemptId).finally(onSaved); };
  return (
    <div className="live-part-fill w-full">
      {loaded.kind === "word"
        ? <WordWorkspace attemptId={loaded.attemptId} snapshot={loaded.snapshot as Parameters<typeof WordWorkspace>[0]["snapshot"]} status={loaded.status} durationSeconds={loaded.durationSeconds} remainingSeconds={loaded.remainingSeconds} signedPdfUrl={null} initialDocument={loaded.initialDocument} liveExam={{ onSubmitted, deadlineAt: Date.parse(loaded.deadlineAt), serverOffset }} />
        : <ExcelWorkspace attemptId={loaded.attemptId} snapshot={loaded.snapshot as Parameters<typeof ExcelWorkspace>[0]["snapshot"]} status={loaded.status} remainingSeconds={loaded.remainingSeconds} original={loaded.original as Parameters<typeof ExcelWorkspace>[0]["original"]} initialDocument={loaded.initialDocument as Parameters<typeof ExcelWorkspace>[0]["initialDocument"]} liveExam={{ onSubmitted, deadlineAt: Date.parse(loaded.deadlineAt), serverOffset }} />}
    </div>
  );
}

// After the last part: each part's status, "I have attempted this test", and Final Submit, which hands in any part the
// server has not received — a typing answer kept on this computer (the running copy, or an attempt that failed to
// send), and any Word / Excel attempt left open (from its autosave).
type TypingJob = { kind: "managed"; payload: Parameters<typeof recordManagedAttempt>[0] };
function FinalSubmit({ examId, sections, refresh, onDone }: { examId: string; sections: LiveExamSectionState[]; refresh: () => Promise<void>; onDone: () => void }) {
  const [agreed, setAgreed] = useState(false), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  const missing = sections.filter((section) => !section.submitted);
  const submit = async () => {
    setBusy(true);
    for (const section of missing.filter((item) => item.kind === "typing")) {
      const pending = readPendingAttempt<TypingJob>(section.testId);
      const job = readLiveExamDraft<TypingJob>(section.id) ?? (pending?.payload.liveExamSectionId === section.id ? pending : null);
      if (!job) continue;
      try {
        const result = await recordManagedAttempt(job.payload);
        if (result) { clearLiveExamDraft(section.id); clearPendingAttempt(section.testId); }
      } catch { /* the status below shows it as not received */ }
    }
    if (missing.some((item) => item.kind !== "typing")) { try { await finalizeLiveExamEfficiency(examId); } catch { /* shown below */ } }
    await refresh();
    setBusy(false); setSent(true);
  };
  return (
    <div className="w-full max-w-xl rounded-3xl bg-white p-8 shadow-lg">
      <h2 className="text-center text-2xl font-black text-slate-900">{sent ? "Final submission" : "Final Submit"}</h2>
      <p className="mt-1 text-center text-sm text-slate-600">{sent ? "This is what the exam server has received from you." : "All parts are over. Check each part below, then submit your exam."}</p>
      <ol className="mt-5 grid gap-2">
        {sections.map((section) => (
          <li key={section.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-2.5">
            <span className="font-bold text-slate-800">{section.position}. {section.label}</span>
            <span className={`text-sm font-black ${section.submitted ? "text-green-700" : "text-red-700"}`}>{section.submitted ? "✓ Received" : "✗ Not received"}</span>
          </li>
        ))}
      </ol>
      {sent && missing.length > 0 && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-bold text-red-800">A part still shows “Not received”: tell the exam supervisor before you leave.</p>}
      {!sent && (
        <>
          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl bg-slate-50 p-4 text-sm font-bold text-slate-800">
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 h-5 w-5" />
            <span>I agree that I have attempted this test myself, and I want to submit it.</span>
          </label>
          <button type="button" disabled={!agreed || busy} onClick={() => { void submit(); }} className="mt-4 w-full rounded-xl bg-[#0b2e59] py-3 text-lg font-black text-white disabled:cursor-not-allowed disabled:bg-slate-400">{busy ? "Submitting…" : "Final Submit"}</button>
        </>
      )}
      {sent && <button type="button" onClick={onDone} className="mt-5 w-full rounded-xl bg-green-700 py-3 text-lg font-black text-white">Continue</button>}
    </div>
  );
}

// The student's own result, once results are open: each part's marks (out of its maximum) and the total.
function OwnResult({ examId, sections, practiceOf }: { examId: string; sections: LiveExamSectionState[]; practiceOf: string | null }) {
  const [marks, setMarks] = useState<Map<string, number | null> | null>(null);
  const [attempts, setAttempts] = useState<Map<string, string>>(new Map());
  useEffect(() => {
    let cancelled = false;
    void createClient().from("live_exam_section_attempts").select("section_id,marks,attempt_id").eq("exam_id", examId).then(({ data }) => {
      if (cancelled) return;
      setMarks(new Map((data ?? []).map((row) => [row.section_id as string, row.marks === null ? null : Number(row.marks)])));
      setAttempts(new Map((data ?? []).map((row) => [row.section_id as string, row.attempt_id as string])));
    });
    return () => { cancelled = true; };
  }, [examId]);
  if (!marks) return <p className="mt-4 text-sm text-slate-500">Loading your result…</p>;
  const total = [...marks.values()].reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const totalMax = sections.reduce((sum, section) => sum + section.maxMarks, 0);
  const round = (value: number) => Math.round(value * 100) / 100;
  // Weakest part (B27, 5 Dec 2026): the lowest share of its marks, once every part has its marks.
  const weak = sections.every((section) => typeof marks.get(section.id) === "number")
    ? weakestPart(sections.map((section) => ({ label: section.label, maxMarks: section.maxMarks, marks: marks.get(section.id) })))
    : null;
  return (
    <div className="mt-5 text-left">
      <h3 className="text-center text-lg font-black text-slate-900">Your result</h3>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {sections.map((section) => {
            const mark = marks.get(section.id);
            // Word / Excel parts (owner, 6 Dec 2026): the student's own answer copy, and per question what is wrong and
            // how it should be done (the same pages as a practice attempt's result).
            // Marks awarded by the owner for a part lost to a server fault have no attempt (the empty id): no answer copy.
            const attemptId = section.kind !== "typing" ? attempts.get(section.id) : undefined;
            const base = attemptId && attemptId !== NO_ATTEMPT_ID ?`/typing/${section.kind === "word" ? "word" : "excel"}-efficiency/results/${attemptId}` : null;
            return <tr key={section.id} className="border-b align-top"><td className="py-2 font-bold text-slate-800">{section.label}
              {base && typeof mark === "number" && <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-black">
                <Link href={`${base}/document`} className="text-emerald-700 underline hover:text-emerald-900">Your answer copy →</Link>
                <Link href={base} className="text-blue-700 underline hover:text-blue-900">What went wrong & how to do it →</Link>
              </span>}
            </td><td className="py-2 text-right">{mark === undefined ? "Not submitted" : mark === null ? "Being marked" : `${round(mark)} / ${section.maxMarks}`}</td></tr>;
          })}
          <tr><td className="py-2 text-base font-black">Total</td><td className="py-2 text-right text-base font-black">{round(total)} / {round(totalMax)}</td></tr>
        </tbody>
      </table>
      {weak && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm font-bold text-amber-900">Your weakest part: <strong>{weak.label}</strong> ({round(weak.marks ?? 0)} / {weak.maxMarks}). Practise it more before the exam.</p>}
      {practiceOf && (
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <form action={startHybridPractice}>
            <input type="hidden" name="examId" value={practiceOf} />
            <StartTestButton label="↻ Practise this paper again" className="rounded-xl bg-[#0b2e59] px-5 py-3 font-black text-white hover:bg-[#123f78] disabled:cursor-wait disabled:bg-slate-400" />
          </form>
          <Link href="/live-exam/practice" className="rounded-xl border-2 border-[#0b2e59] px-5 py-3 font-black text-[#0b2e59] hover:bg-blue-50">All practice papers</Link>
        </div>
      )}
    </div>
  );
}

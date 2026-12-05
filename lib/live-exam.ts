// Live Exam Center (docs/live-exam-center-plan.md): the shapes shared by the admin builder and the student exam page,
// the exam patterns the builder starts from, and India-time helpers (the admin types times in IST; the server may run
// in UTC, so a bare datetime-local value must never be parsed in the server's own time zone).
export type LiveExamSectionKind = "typing" | "word" | "excel";
export type LiveExamLanguage = "English" | "Hindi";
export type LiveExamSection = {
  kind: LiveExamSectionKind;
  language: LiveExamLanguage;
  label: string;
  testId: string;
  durationSeconds: number;
  gapAfterSeconds: number;
  maxMarks: number;
};
export type LiveExamPattern = {
  id: string;
  name: string;
  description: string;
  sections: Omit<LiveExamSection, "testId">[];
  instructions: string[];
};

export const RSMSSB_LDC_PATTERN: LiveExamPattern = {
  id: "rsmssb-ldc",
  name: "RSMSSB LDC",
  description: "Hindi typing 10 min → 2 min break → English typing 10 min → 5 min break → Word efficiency 10 min → 2 min break → Excel efficiency 10 min. 25 marks each, 100 in total.",
  sections: [
    { kind: "typing", language: "Hindi", label: "Hindi Typing", durationSeconds: 600, gapAfterSeconds: 120, maxMarks: 25 },
    { kind: "typing", language: "English", label: "English Typing", durationSeconds: 600, gapAfterSeconds: 300, maxMarks: 25 },
    { kind: "word", language: "English", label: "Word Efficiency", durationSeconds: 600, gapAfterSeconds: 120, maxMarks: 25 },
    { kind: "excel", language: "English", label: "Excel Efficiency", durationSeconds: 600, gapAfterSeconds: 0, maxMarks: 25 },
  ],
  instructions: [
    "Each part is submitted automatically when its time is over. You cannot go back to a part once it has ended.",
    "Each part carries 25 marks; the total is 100 marks. Typing is marked on correct words as per the RSMSSB scheme; there is no negative marking.",
    "Do not refresh, close or leave the exam page. If your internet stops, open the page again: the exam continues from the part that is running, but the time already passed is not given back.",
    "All timings follow the exam server's clock, the same for every candidate, not your computer's clock.",
    "Mobile phones and any outside help are not allowed. Use only the keyboard and mouse of your computer.",
  ],
};

export const LIVE_EXAM_PATTERNS: LiveExamPattern[] = [RSMSSB_LDC_PATTERN];
export const patternById = (id: string | null | undefined) => LIVE_EXAM_PATTERNS.find((pattern) => pattern.id === id) ?? null;

export const SECTION_KIND_LABEL: Record<LiveExamSectionKind, string> = { typing: "Typing", word: "Word Efficiency", excel: "Excel Efficiency" };

// India Standard Time is UTC+05:30 all year (no daylight saving).
/** "2026-11-02T10:00" typed in a datetime-local box, read as IST → ISO string; null when empty or invalid. */
export function istInputToIso(value: string | null | undefined): string | null {
  const text = (value ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) return null;
  const date = new Date(`${text}:00+05:30`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
/** An ISO time → "YYYY-MM-DDTHH:mm" in IST, for a datetime-local box. */
export function isoToIstInput(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() + 330 * 60000).toISOString().slice(0, 16);
}
/** Total length of an exam, sections and breaks (the last break counts too). */
export const examLengthSeconds = (sections: Pick<LiveExamSection, "durationSeconds" | "gapAfterSeconds">[]) =>
  sections.reduce((total, section) => total + section.durationSeconds + section.gapAfterSeconds, 0);
/** Whether a published exam has already started (its sections and times can no longer change). */
export const liveExamStarted = (exam: { status: string; starts_at: string }) => exam.status === "published" && new Date(exam.starts_at).getTime() <= Date.now();
/** "30 seconds", "1 minute", "10 minutes", "1.5 minutes" (for instructions and the exam screens). */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.round((seconds / 60) * 10) / 10;
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}
/** The first instructions of any exam, written from its own sections: the parts in order, and the breaks. */
export function sectionInstructions(sections: { label: string; durationSeconds: number; gapAfterSeconds: number }[]): string[] {
  const parts = sections.map((section) => `${section.label} (${formatDuration(section.durationSeconds)})`);
  const breaks = sections.slice(0, -1).filter((section) => section.gapAfterSeconds > 0).map((section) => `a ${section.gapAfterSeconds < 60 ? `${section.gapAfterSeconds}-second` : `${Math.round((section.gapAfterSeconds / 60) * 10) / 10}-minute`} break after ${section.label}`);
  return [
    `The exam has ${sections.length} part${sections.length === 1 ? "" : "s"} in this order: ${parts.join(", ")}.`,
    ...(breaks.length ? [`There is ${breaks.join(", ")}. The next part starts by itself when the break timer reaches 00:00.`] : []),
  ];
}
/** Seconds left until a section ends on the exam server's clock (serverOffsetMs = server time − this PC's time), at
 *  least 1 and at most the test's own duration. */
export const liveSecondsLeft = (endsAtMs: number, serverOffsetMs: number, maxSeconds: number) =>
  Math.max(1, Math.min(maxSeconds, Math.floor((endsAtMs - (Date.now() + serverOffsetMs)) / 1000)));
/** The exam category whose typing rules and marks a pattern's typing sections use (RSMSSB LDC: correct words × marks, max 25). */
export const PATTERN_TYPING_CATEGORY: Record<string, string> = { "rsmssb-ldc": "rajasthan-ldc" };

export type LiveExamResultRow = { student_id: string; student_name: string; section_marks: { position: number; label: string; maxMarks: number; marks: number | null }[]; total: number; email?: string | null };
const csvCell = (value: string | number | null | undefined) => { const text = value === null || value === undefined ? "" : String(value); return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text; };
const marksText = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(Math.round(Number(value) * 100) / 100));
/** The results sheet: header "Rank, Name, Login ID, <Section> (<max>)…, Total (<sum>)", one row per student (best total
 *  first; equal totals share a rank), a section not taken left empty. UTF-8 with a BOM so Excel shows Hindi names. */
export function liveExamResultsCsv(sections: { label: string; maxMarks: number }[], rows: LiveExamResultRow[]): string {
  const totalMax = Math.round(sections.reduce((sum, section) => sum + section.maxMarks, 0) * 100) / 100;
  const header = ["Rank", "Name", "Login ID", ...sections.map((section) => `${section.label} (${marksText(section.maxMarks)})`), `Total (${marksText(totalMax)})`];
  const sorted = [...rows].sort((a, b) => Number(b.total) - Number(a.total) || a.student_name.localeCompare(b.student_name));
  const lines = sorted.map((row) => {
    const rank = sorted.findIndex((other) => Number(other.total) === Number(row.total)) + 1;
    const marks = sections.map((_, position) => marksText(row.section_marks.find((mark) => mark.position === position + 1)?.marks ?? null));
    return [rank, row.student_name, row.email ?? "", ...marks, marksText(row.total)].map(csvCell).join(",");
  });
  return "\uFEFF" + [header.map(csvCell).join(","), ...lines].join("\r\n") + "\r\n";
}

/** The part with the lowest share of its marks (a part not taken counts as 0), for "work on this part next".
 *  Null when there are fewer than 2 parts or every part has full marks. */
export function weakestPart<T extends { label: string; maxMarks: number; marks: number | null | undefined }>(parts: T[]): T | null {
  if (parts.length < 2) return null;
  const share = (part: T) => (part.maxMarks > 0 ? (part.marks ?? 0) / part.maxMarks : 1);
  const lowest = parts.reduce((low, part) => (share(part) < share(low) ? part : low));
  return share(lowest) >= 1 ? null : lowest;
}

// Whether a live exam is running now, for the home page's "LIVE NOW" badge (server clock of the request).
export function liveExamRunningNow(startsAt: string, endsAt: string, now = Date.now()): boolean {
  return now >= Date.parse(startsAt) && now < Date.parse(endsAt);
}

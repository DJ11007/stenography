// One button style for the whole site header (solid colours since the 15 Dec home page redesign) (owner, 15 Dec 2026: "all the buttons should follow symmetry in size,
// colour and new type of buttons"): same height, shape, text size, icon size, shadow, hover lift and shine; only the
// colour differs. Phones get 36 px buttons (icon-only where a label does not fit), bigger screens 40 px.
export type PillTone = "live" | "connect" | "buy" | "login" | "call" | "menu";

const TONES: Record<PillTone, string> = {
  live: "bg-red-600 hover:bg-red-700 focus-visible:outline-red-600",
  connect: "bg-teal-600 hover:bg-teal-700 focus-visible:outline-teal-600",
  buy: "bg-violet-600 hover:bg-violet-700 focus-visible:outline-violet-600",
  login: "bg-blue-700 hover:bg-blue-800 focus-visible:outline-blue-700",
  call: "bg-emerald-600 hover:bg-emerald-700 focus-visible:outline-emerald-600",
  menu: "bg-slate-800 hover:bg-slate-900 focus-visible:outline-slate-700",
};

export function pillClass(tone: PillTone, { iconOnlyOnPhone = false }: { iconOnlyOnPhone?: boolean } = {}) {
  return `group relative inline-flex h-9 shrink-0 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full text-xs font-bold text-white shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-10 sm:px-4 sm:text-sm ${iconOnlyOnPhone ? "w-9 sm:w-auto" : "px-3"} ${TONES[tone]}`;
}

/** The light sweep across a pill on hover. */
export function PillShine() {
  return <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full bg-white/25 transition-transform duration-700 group-hover:translate-x-full" style={{ clipPath: "polygon(0 0, 30% 0, 10% 100%, -20% 100%)" }} />;
}

export const PILL_ICON = "h-4 w-4 shrink-0";

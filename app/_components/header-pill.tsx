// One button style for the whole site header (owner, 15 Dec 2026: "all the buttons should follow symmetry in size,
// colour and new type of buttons"): same height, shape, text size, icon size, shadow, hover lift and shine; only the
// colour differs. Phones get 36 px buttons (icon-only where a label does not fit), bigger screens 40 px.
export type PillTone = "live" | "connect" | "buy" | "login" | "call" | "menu";

const TONES: Record<PillTone, string> = {
  live: "from-rose-500 to-red-600 shadow-red-500/30 hover:shadow-red-500/40 focus-visible:outline-red-600",
  connect: "from-teal-500 to-sky-500 shadow-cyan-500/30 hover:shadow-cyan-500/40 focus-visible:outline-cyan-600",
  buy: "from-indigo-600 to-fuchsia-600 shadow-violet-500/30 hover:shadow-violet-500/40 focus-visible:outline-violet-600",
  login: "from-blue-600 to-indigo-700 shadow-blue-600/40 hover:shadow-blue-600/50 focus-visible:outline-blue-700",
  call: "from-emerald-500 to-green-600 shadow-emerald-500/30 hover:shadow-emerald-500/40 focus-visible:outline-emerald-600",
  menu: "from-slate-700 to-slate-900 shadow-slate-500/30 hover:shadow-slate-500/40 focus-visible:outline-slate-700",
};

export function pillClass(tone: PillTone, { iconOnlyOnPhone = false }: { iconOnlyOnPhone?: boolean } = {}) {
  return `group relative inline-flex h-9 shrink-0 items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full bg-gradient-to-r text-xs font-black text-white shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-10 sm:text-sm ${iconOnlyOnPhone ? "w-9 sm:w-10 lg:w-auto lg:px-4" : "px-3 lg:px-4"} ${TONES[tone]}`;
}

/** The light sweep across a pill on hover. */
export function PillShine() {
  return <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full bg-white/25 transition-transform duration-700 group-hover:translate-x-full" style={{ clipPath: "polygon(0 0, 30% 0, 10% 100%, -20% 100%)" }} />;
}

export const PILL_ICON = "h-4 w-4 shrink-0";

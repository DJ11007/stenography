// The SCTyping installer currently hosted at public/downloads/sctyping-setup.exe. Installed apps
// read this (via app/offline-app/latest/route.ts) to decide whether to show "Update now!", so
// bump it in the same commit that replaces the installer -- never before, or apps would be told
// to update to a version that isn't downloadable yet.
export const SCTYPING_LATEST = {
  version: "0.1.39",
  notes: "New: Excel Formatting practice — 250 tasks on the Excel 2013 screen, tab by tab, with full step-by-step answers. Word marking now lines paragraphs up with the model answer and reads cm/inch spacing the same way; Excel gives marks for the right formula even when earlier values are wrong. Excel editor: Insert/Delete rows and columns update formulas, Name Box names, Ctrl+Shift shortcuts. Word: Date & Time exam formats, page border Shadow/3-D, Font dialog keeps the outline. Hindi Word Test 23 and 75 new typing tests.",
} as const;

// The Windows 7 / 8 installer carries Microsoft WebView2 109 (~120 MB; unused browser languages and Widevine left out), too big for the git repository (GitHub's
// 100 MB file limit), so it is a GitHub release asset. Same app version as SCTYPING_LATEST.
// Since 0.1.29 it is a 32-bit build, so the one installer runs on both 32-bit and 64-bit Windows 7 / 8.
export const SCTYPING_WIN7 = {
  version: "0.1.39",
  url: "https://github.com/DJ11007/stenography/releases/download/sctyping-v0.1.39/SCTyping_0.1.39_Windows7-8-setup.exe",
  sizeMb: 122,
} as const;

// The SCTyping installer currently hosted at public/downloads/sctyping-setup.exe. Installed apps
// read this (via app/offline-app/latest/route.ts) to decide whether to show "Update now!", so
// bump it in the same commit that replaces the installer -- never before, or apps would be told
// to update to a version that isn't downloadable yet.
export const SCTYPING_LATEST = {
  version: "0.1.37",
  notes: "New My Improvement Plan: your progress since the first test, the last practice day's drill, weak words until they are strong, space mistakes and a progress graph. Practice mode warns you at once about a double space or a missed space. New Word Practice: the Word booklet's 50 tasks on the Word 2013 screen. Formula Practice has many more questions and Excel functions.",
} as const;

// The Windows 7 / 8 installer carries Microsoft WebView2 109 (~120 MB; unused browser languages and Widevine left out), too big for the git repository (GitHub's
// 100 MB file limit), so it is a GitHub release asset. Same app version as SCTYPING_LATEST.
// Since 0.1.29 it is a 32-bit build, so the one installer runs on both 32-bit and 64-bit Windows 7 / 8.
export const SCTYPING_WIN7 = {
  version: "0.1.37",
  url: "https://github.com/DJ11007/stenography/releases/download/sctyping-v0.1.37/SCTyping_0.1.37_Windows7-8-setup.exe",
  sizeMb: 122,
} as const;

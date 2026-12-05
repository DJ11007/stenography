// The SCTyping installer currently hosted at public/downloads/sctyping-setup.exe. Installed apps
// read this (via app/offline-app/latest/route.ts) to decide whether to show "Update now!", so
// bump it in the same commit that replaces the installer -- never before, or apps would be told
// to update to a version that isn't downloadable yet.
export const SCTYPING_LATEST = {
  version: "0.1.33",
  notes: "Faster start; timer starts at your first key with a coloured clock; Practice My Errors, Fix My Mistakes and My Improvement Plan; shorter result page; board word limits; new Kruti Dev and Number Typing lessons; Word / Excel marking fixes; copy protection.",
} as const;

// The Windows 7 / 8 installer carries Microsoft WebView2 109 (~120 MB; unused browser languages and Widevine left out), too big for the git repository (GitHub's
// 100 MB file limit), so it is a GitHub release asset. Same app version as SCTYPING_LATEST.
// Since 0.1.29 it is a 32-bit build, so the one installer runs on both 32-bit and 64-bit Windows 7 / 8.
export const SCTYPING_WIN7 = {
  version: "0.1.33",
  url: "https://github.com/DJ11007/stenography/releases/download/sctyping-v0.1.33/SCTyping_0.1.33_Windows7-8-setup.exe",
  sizeMb: 122,
} as const;

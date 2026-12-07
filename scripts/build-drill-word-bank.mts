// Builds public/data/drill-words-{hi,en}.json: the most used words of the website's own typing passages, for the
// Improvement Plan drill's "new words with the same mistake" (owner, 7 Dec 2026). Re-run after many new tests:
//   npx tsx scripts/build-drill-word-bank.mts
import { readFileSync, writeFileSync } from "node:fs";
import { krutiDevToUnicode } from "../lib/hindi-font-converter.ts";

const env = Object.fromEntries(readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/).filter((line) => line.includes("="))
  .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const url = env.NEXT_PUBLIC_SUPABASE_URL, key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
type Row = { language: string | null; current: { passage: string | null } | null };
const rows: Row[] = [];
for (let from = 0; ; from += 500) {
  const response = await fetch(`${url}/rest/v1/tests?select=language,current:test_versions!tests_current_version_id_fkey(passage)&order=id&offset=${from}&limit=500`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  if (!response.ok) throw new Error(`${response.status} ${(await response.text()).slice(0, 200)}`);
  const page = (await response.json()) as Row[];
  rows.push(...page);
  if (page.length < 500) break;
}
const LIMIT = 8000;
for (const [language, file] of [["Hindi", "hi"], ["English", "en"]] as const) {
  const counts = new Map<string, number>();
  for (const row of rows.filter((item) => item.language === language && item.current?.passage)) {
    const text = language === "Hindi" ? krutiDevToUnicode(row.current!.passage!).normalize("NFC") : row.current!.passage!;
    for (const word of text.match(language === "Hindi" ? /[ऀ-ॣॱ-ॿ]+/gu : /[A-Za-z]+/g) ?? []) {
      if ([...word].length < 2 || (language === "Hindi" && /^[ा-्]/.test(word))) continue;
      const form = language === "English" && /^[A-Z][a-z]+$/.test(word) ? word.toLowerCase() : word;
      counts.set(form, (counts.get(form) ?? 0) + 1);
    }
  }
  const words = [...counts].filter(([, count]) => count >= 2).sort((a, b) => b[1] - a[1]).slice(0, LIMIT).map(([word]) => word);
  writeFileSync(new URL(`../public/data/drill-words-${file}.json`, import.meta.url), JSON.stringify(words));
  console.log(language, "passages", rows.filter((item) => item.language === language).length, "words", words.length, words.slice(0, 12).join(" "));
}

// Supabase returns at most 1,000 rows a request, so a list of everything (e.g. every attempt's test and status,
// 4,787 Word attempts on 29 Nov 2026) came back cut at 1,000 and the admin pages showed wrong attempt counts
// ("1 attempt" for a test with 70). This counts the rows, then fetches them in pages of 1,000 side by side.
const PAGE = 1000;

type Page<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

export async function allRows<T>(count: () => PromiseLike<{ count: number | null; error: unknown }>, page: (from: number, to: number) => Page<T>): Promise<T[]> {
  const { count: total } = await count();
  const pages = Math.max(1, Math.ceil((total ?? 0) / PAGE));
  const results = await Promise.all(Array.from({ length: pages }, (_, index) => page(index * PAGE, index * PAGE + PAGE - 1)));
  return results.flatMap((result) => result.data ?? []);
}

type CountsClient = {
  rpc: (name: string) => PromiseLike<{ data: unknown; error: unknown }>;
  from: (table: string) => { select: (columns: string, options?: { count: "exact"; head: true }) => unknown };
};
export type AttemptCounts = { attempts: number; inProgress: number; results: number };

/** Attempts of each test (all, still in progress, submitted / completed), counted by the database
 *  (migration 202611290060); before that migration, every attempt is fetched in pages and counted here. */
export async function efficiencyAttemptCounts(supabase: unknown, kind: "word" | "excel"): Promise<Map<string, AttemptCounts>> {
  const client = supabase as CountsClient;
  const counts = new Map<string, AttemptCounts>();
  const { data, error } = await client.rpc(`admin_${kind}_efficiency_attempt_counts`);
  if (!error && Array.isArray(data)) {
    for (const row of data as { test_id: string; attempts: number; in_progress: number; results: number }[]) counts.set(row.test_id, { attempts: row.attempts, inProgress: row.in_progress, results: row.results });
    return counts;
  }
  const table = `${kind}_efficiency_attempts`;
  const table_ = () => client.from(table) as unknown as { select: (c: string, o?: object) => { order: (c: string) => { range: (a: number, b: number) => PromiseLike<{ data: { test_id: string; status: string }[] | null; error: unknown }> } } & PromiseLike<{ count: number | null; error: unknown }> };
  const rows = await allRows(() => table_().select("test_id", { count: "exact", head: true }), (from, to) => table_().select("test_id,status").order("id").range(from, to));
  for (const row of rows) {
    const entry = counts.get(row.test_id) ?? { attempts: 0, inProgress: 0, results: 0 };
    entry.attempts += 1;
    if (["prepared", "active", "paused"].includes(row.status)) entry.inProgress += 1;
    if (["submitted", "completed"].includes(row.status)) entry.results += 1;
    counts.set(row.test_id, entry);
  }
  return counts;
}

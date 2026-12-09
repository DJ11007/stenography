import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { mapClassroomUpdateRow, mapLiveClassRow } from "../lib/classroom.ts";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("classroom row mapping converts snake_case columns to the camelCase shape the UI expects", () => {
  const update = mapClassroomUpdateRow({ id: "1", title: "Welcome", body: "Class starts Monday", created_at: "2026-01-01T00:00:00Z" });
  assert.deepEqual(update, { id: "1", title: "Welcome", body: "Class starts Monday", createdAt: "2026-01-01T00:00:00Z" });
  const live = mapLiveClassRow({ url: "https://meet.example.com", is_active: true });
  assert.deepEqual(live, { url: "https://meet.example.com", isActive: true });
});

// Owner, 9 Dec 2026: Classroom removed from the website and the app.
test("Classroom is gone: no typing-hub card, no admin hub entry, and /classroom sends old links to the typing hub", async () => {
  const hub = await read("app/typing/page.tsx");
  const admin = await read("app/admin/page.tsx");
  const page = await read("app/classroom/page.tsx");
  assert.doesNotMatch(hub, /\/classroom/);
  assert.match(hub, /Nine focused typing areas/);
  assert.equal((hub.match(/title: "/g) ?? []).length, 9);
  assert.doesNotMatch(admin, /"\/admin\/classroom"/);
  assert.match(page, /redirect\("\/typing"\)/);
});

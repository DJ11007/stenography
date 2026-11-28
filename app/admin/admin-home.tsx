"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

// The admin panel's home, made compact (owner: "very much scroll", 29 Nov 2026): a search box that keeps only the
// matching tools, a "Most used" row, a section menu to jump to a group, and small tiles (title + one line; the full
// description shows on hover and is searched too).
type Item = readonly [href: string, title: string, text: string, cta: string];
type Group = { readonly heading: string; readonly description: string; readonly items: readonly Item[] };

const MOST_USED = ["/admin/students", "/admin/track", "/admin/live-exams", "/admin/word-efficiency-tests", "/admin/excel-efficiency-tests", "/admin/exam-tests", "/admin/stenography-tests", "/admin/previous-year-papers"];
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function AdminHome({ groups }: { groups: readonly Group[] }) {
  const [query, setQuery] = useState("");
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (item: Item, group: Group) => { const text = `${item[1]} ${item[2]} ${group.heading}`.toLowerCase(); return words.every((word) => text.includes(word)); };
  const shown = useMemo(() => groups.map((group) => ({ ...group, items: group.items.filter((item) => matches(item, group)) })).filter((group) => group.items.length), [groups, query]); // eslint-disable-line react-hooks/exhaustive-deps -- matches reads query
  const all = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const mostUsed = MOST_USED.map((href) => all.find((item) => item[0] === href)).filter((item): item is Item => Boolean(item));
  const count = shown.reduce((total, group) => total + group.items.length, 0);

  return (
    <>
      <div className="sticky top-0 z-10 -mx-2 mt-4 bg-slate-100/95 px-2 py-3 backdrop-blur">
        <label className="relative block">
          <span className="sr-only">Search admin tools</span>
          <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setQuery(""); }}
            placeholder="Search tools… (e.g. excel, live, student, audio)" className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm shadow-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </label>
        {!words.length && (
          <nav aria-label="Sections" className="mt-2 flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
            {groups.map((group) => <a key={group.heading} href={`#${slug(group.heading)}`} className="flex-none rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 shadow-sm hover:bg-blue-50 hover:text-blue-800">{group.heading}</a>)}
          </nav>
        )}
      </div>

      {!words.length && (
        <section aria-labelledby="most-used" className="mt-2">
          <h2 id="most-used" className="text-xs font-black uppercase tracking-wide text-slate-500">Most used</h2>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {mostUsed.map(([href, title]) => <Link key={href} href={href} className="rounded-xl bg-blue-700 px-3 py-2.5 text-sm font-black text-white shadow-sm hover:bg-blue-800">{title} →</Link>)}
          </div>
        </section>
      )}

      {words.length > 0 && <p className="mt-2 text-xs font-bold text-slate-500">{count ? `${count} tool${count === 1 ? "" : "s"} found` : "No tool matches. Try another word."}</p>}

      <div className="mt-5 gap-3 sm:columns-2 lg:columns-3">
        {shown.map((group) => (
          <section key={group.heading} id={slug(group.heading)} className="mb-3 scroll-mt-28 break-inside-avoid rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-[11px] font-black uppercase tracking-wide text-slate-500" title={group.description}>{group.heading}</h2>
            <ul className="mt-1.5 divide-y divide-slate-100">
              {group.items.map(([href, title, text]) => (
                <li key={href}>
                  <Link href={href} title={text} className="group block rounded-md px-1.5 py-1.5 hover:bg-blue-50">
                    <span className="block text-sm font-bold text-slate-900 group-hover:text-blue-800">{title}</span>
                    <span className="block truncate text-[11px] text-slate-500">{text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

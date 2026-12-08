import Link from "next/link";
import { requireFullUser, requireStudent } from "@/lib/auth";
import { BackButton } from "@/app/_components/back-button";
import { StudentPhotoUpload } from "@/components/student-photo-upload";
import { studentPhotoUrl } from "@/lib/student-photo";
import { createClient } from "@/lib/supabase/server";

export default async function StudentProfilePage() {
  const { user, profile } = await requireStudent();
  const fullUser = await requireFullUser(); // email_confirmed_at / created_at are not in the session token
  const name: string = profile.full_name?.trim() || "Student";
  const initials = name.split(/\s+/u).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "ST";
  const photoUrl = await studentPhotoUrl(await createClient(), user.id);
  return <main className="min-h-screen bg-slate-100 px-4 py-8"><div className="mx-auto max-w-3xl"><BackButton href="/typing" label="Typing Hub" /><section className="mt-5 overflow-hidden rounded-3xl bg-white shadow-xl"><header className="bg-gradient-to-br from-blue-800 via-indigo-700 to-violet-700 p-7 text-white"><div className="flex items-center gap-5">{photoUrl ? <img src={photoUrl} alt={name} className="h-24 w-24 rounded-full object-cover ring-4 ring-white/30" /> : <span className="flex h-24 w-24 items-center justify-center rounded-full bg-white/15 text-2xl font-black ring-4 ring-white/30">{initials}</span>}<div><p className="text-xs font-black uppercase tracking-[0.18em] text-blue-200">Student profile</p><h1 className="mt-2 text-3xl font-black">{name}</h1><span className="mt-2 inline-flex rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-black text-emerald-100">● Active student</span></div></div></header><div className="border-b border-slate-100 p-6"><p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-400">Photo</p><StudentPhotoUpload studentId={user.id} photoUrl={photoUrl} initials={initials} /></div><div className="grid gap-4 p-6 sm:grid-cols-2"><Info label="Full name" value={name}/><Info label="Email address" value={user.email || "Not available"}/><Info label="Contact number" value={user.phone || "Not added"}/><Info label="Account ID" value={user.id.slice(0, 8).toUpperCase()}/><Info label="Email verification" value={fullUser.email_confirmed_at ? "Verified" : "Pending"}/><Info label="Member since" value={new Date(fullUser.created_at).toLocaleDateString()}/></div><div className="grid gap-3 border-t border-slate-100 p-6 sm:grid-cols-3"><Link href="/student/results" className="rounded-xl bg-blue-700 px-4 py-3 text-center text-sm font-black text-white">My Results</Link><Link href="/live-test" className="rounded-xl bg-indigo-100 px-4 py-3 text-center text-sm font-black text-indigo-800">Live Results</Link><Link href="/account/security" className="rounded-xl bg-slate-100 px-4 py-3 text-center text-sm font-black text-slate-700">Security</Link></div></section></div></main>;
}
function Info({label,value}:{label:string;value:string}) { return <div className="rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 break-all text-sm font-black text-slate-900">{value}</p></div>; }


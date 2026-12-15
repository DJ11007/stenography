"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp, type AuthFormState } from "@/app/auth/actions";
import { PasswordInput } from "@/app/_components/password-input";

export default function SignupForm() {
  const [state, action, pending] = useActionState(signUp, {} as AuthFormState);
  return <form action={action} className="mt-8 space-y-5">
    <div><label htmlFor="fullName" className="mb-2 block text-sm font-medium text-slate-700">Full name</label><input id="fullName" name="fullName" required className="w-full rounded-lg border border-slate-300 px-4 py-3" /></div>
    <div><label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email address</label><input id="email" name="email" type="email" autoComplete="email" required className="w-full rounded-lg border border-slate-300 px-4 py-3" /></div>
    <div><label htmlFor="phone" className="mb-2 block text-sm font-medium text-slate-700">WhatsApp number <span className="font-normal text-slate-400">(अकाउंट activate करने के लिए)</span></label><input id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel" required pattern="[+0-9 \-]{10,16}" placeholder="10 अंकों का मोबाइल नंबर" className="w-full rounded-lg border border-slate-300 px-4 py-3" /></div>
    <div><label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Password</label><PasswordInput id="password" name="password" autoComplete="new-password" minLength={8} required className="w-full rounded-lg border border-slate-300 px-4 py-3" /><p className="mt-1 text-xs text-slate-500">At least 8 characters.</p></div>
    {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
    {state.success && <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{state.success}</p>}
    <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">ℹ️ अकाउंट बनाने के बाद <b>एक WhatsApp मैसेज</b> भेजना होगा — उसके बाद आपका अकाउंट activate कर दिया जाएगा।</p>
    <button disabled={pending} className="w-full rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 py-3.5 text-base font-black text-white shadow-lg transition hover:brightness-105 disabled:opacity-60">{pending ? "अकाउंट बन रहा है…" : "✨ Free अकाउंट बनाएँ"}</button>
    <p className="text-center text-sm text-slate-600">पहले से अकाउंट है? <Link href="/login" className="font-semibold text-blue-700">Login करें</Link></p>
  </form>;
}

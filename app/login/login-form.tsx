"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, type AuthFormState } from "@/app/auth/actions";
import { PasswordInput } from "@/app/_components/password-input";

const initialState: AuthFormState = {};

import { WhatsAppActivateButton } from "@/app/_components/whatsapp-activate-button";
import { activateWhatsAppHref, SUPPORT_PHONE_DISPLAY, SUPPORT_WHATSAPP_NUMBER } from "@/lib/whatsapp-activate";

export default function LoginForm({ admin = false }: { admin?: boolean }) {
  const [state, action, pending] = useActionState(signIn, initialState);

  return (
    <form action={action} className="mt-8 space-y-5">
      <input type="hidden" name="loginType" value={admin ? "admin" : "student"} />
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500" />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">Password</label>
        <PasswordInput id="password" name="password" autoComplete="current-password" required className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500" />
      </div>
      {state.error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
          <p>{state.error}</p>
          {state.whatsapp && (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <WhatsAppActivateButton href={state.whatsappHref ?? activateWhatsAppHref({})} source="login"
                className="inline-flex items-center rounded-lg bg-[#25D366] px-4 py-2 font-black text-white hover:bg-[#1ebe57]">
                WhatsApp पर Activate करें
              </WhatsAppActivateButton>
              <a
                href={`tel:+${SUPPORT_WHATSAPP_NUMBER}`}
                className="inline-flex items-center gap-1.5 font-semibold text-blue-700"
              >
                Call now: <span className="text-lg font-black tracking-wide">{SUPPORT_PHONE_DISPLAY}</span>
              </a>
            </div>
          )}
        </div>
      )}
      <button disabled={pending} type="submit" className="w-full rounded-lg bg-blue-700 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">{pending ? "Signing in..." : "Sign in"}</button>
      <nav aria-label="Account recovery" className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
        {admin ? (
          <>
            <Link className="font-semibold text-blue-700" href="/forgot-password">Forgot Password?</Link>
            <Link className="font-semibold text-blue-700" href="/recover-account?type=admin">Forgot Email or Mobile?</Link>
            <Link className="font-semibold text-blue-700" href="/recover-account?type=admin">Recover Account</Link>
          </>
        ) : (
          <>
            <Link className="font-semibold text-blue-700" href="/account-help">Forgot Password?</Link>
            <Link className="font-semibold text-blue-700" href="/account-help">Forgot Email or Mobile?</Link>
          </>
        )}
      </nav>
      {!admin && (
        <div className="border-t border-slate-200 pt-4 text-center">
          <p className="text-sm font-bold text-slate-600">नए छात्र हैं? · New student?</p>
          <Link href="/signup" className="mt-2 block w-full rounded-lg border-2 border-green-600 bg-green-50 py-2.5 font-black text-green-800 transition hover:bg-green-100">✨ Free अकाउंट बनाएँ — 1 मिनट में</Link>
        </div>
      )}
    </form>
  );
}

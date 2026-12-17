"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { SPattern } from "@/components/ui/SPattern";
import { Btn, Input } from "@/components/admin/ui";
import { LIVE, sendLoginCode, verifyLoginCode } from "@/lib/admin/api";

/** Owner sign-in: email → 6-digit code (Phase 2: Supabase email OTP + admin role check). */
export function AdminLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/admin";
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [code, setCode] = useState("");
  const [err, setErr] = useState(params.get("e") === "not-admin" ? "That email doesn’t have admin access." : "");
  const codeRef = useRef<HTMLInputElement>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr("Enter a valid email");
    setErr("");
    setBusy(true);
    try {
      await sendLoginCode(email);
      setStep("code");
      setTimeout(() => codeRef.current?.focus(), 30);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Could not send the code. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6,8}$/.test(code)) return setErr("Enter the code from the email");
    setBusy(true);
    try {
      await verifyLoginCode(email, code);
      router.replace(next.startsWith("/admin") ? next : "/admin");
    } catch (x) {
      setErr(x instanceof Error ? (/expired|invalid/i.test(x.message) ? "That code is wrong or has expired." : x.message) : "Sign-in failed");
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden px-4">
      <SPattern opacity={0.05} scale={0.07} />
      <div aria-hidden className="absolute -right-20 top-0 flex h-full gap-3 skew-x-[-28deg] opacity-80">
        <span className="w-24 bg-lime" />
        <span className="w-8 bg-blue" />
      </div>
      <div className="relative w-full max-w-sm border border-line bg-ink-900 p-8">
        <Logo variant="mark" height={30} />
        <h1 className="mt-8 font-display text-xl font-bold uppercase tracking-wide">Store admin</h1>
        <p className="mt-1 text-[14px] text-white/55">{step === "email" ? "Sign in with your owner email." : `We emailed ${email} a sign-in link${LIVE ? " and code" : ""}. Click the link, or enter the code here.`}</p>

        {step === "email" ? (
          <form onSubmit={send} className="mt-8 space-y-4" noValidate>
            <Input label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={err} placeholder="owner@sector46.in" />
            <Btn type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? "Sending…" : "Send code"}</Btn>
          </form>
        ) : (
          <form onSubmit={verify} className="mt-8 space-y-4" noValidate>
            <Input ref={codeRef} label="Code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} error={err} placeholder="••••••" className="[&_input]:text-center [&_input]:font-display [&_input]:text-lg [&_input]:tracking-[0.5em]" />
            <Btn type="submit" variant="primary" className="w-full" disabled={busy}>{busy ? "Checking…" : "Sign in"}</Btn>
            <button type="button" onClick={() => setStep("email")} className="w-full text-[12px] text-white/50 hover:text-lime">Use a different email</button>
          </form>
        )}
        <p className="mt-8 border-t border-line pt-4 text-[11px] text-white/40">{LIVE ? "Only approved owner emails can sign in. Codes expire after an hour." : "Demo: any email and any 6 digits work."}</p>
      </div>
    </div>
  );
}

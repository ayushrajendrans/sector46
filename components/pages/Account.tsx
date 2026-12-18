"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useAuth } from "@/store/auth";
import { useOrders } from "@/store/orders";
import type { AdminOrder, OrderStatus as DbStatus } from "@/lib/admin/types";
import { GOOGLE_LOGIN } from "@/lib/supabase/config";
import { currentCustomer, myOrders, onCustomerAuthChange, sendCustomerCode, signInWithGoogle, signOutCustomer, verifyCustomerCode } from "@/lib/shop/account";
import { DB_ENABLED } from "@/lib/supabase/config";
import { PHONE_LOGIN } from "@/lib/firebase/config";
import type { ConfirmationResult } from "firebase/auth";
import { useWishlist } from "@/store/wishlist";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { Field, validators } from "@/components/forms/Field";
import { Button, ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { SPattern } from "@/components/ui/SPattern";
import type { Product } from "@/lib/types";

// Passwordless sign-in: mobile OTP (Firebase → Supabase session), email code, or Google.
export function Account({ sample }: { sample: Product[] }) {
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  const [checked, setChecked] = useState(!DB_ENABLED);

  // the real session decides who is signed in (also completes email-link sign-ins)
  useEffect(() => {
    if (!DB_ENABLED) return;
    const sync = () =>
      currentCustomer().then((u) => {
        if (u) useAuth.getState().login(u);
        else useAuth.getState().logout();
        setChecked(true);
      });
    sync();
    return onCustomerAuthChange(sync);
  }, []);

  if (!hydrated || !checked) return <Shell><div className="skeleton h-80" /></Shell>;
  return <Shell>{user ? <Dashboard sample={sample} /> : <Auth />}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="container-x pb-24" style={{ paddingTop: "calc(var(--header-h) + 3rem)" }}>
      {children}
    </div>
  );
}

function Auth() {
  const login = useAuth((s) => s.login);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [step, setStep] = useState<"id" | "otp">("id");
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [otp, setOtp] = useState(Array(6).fill(""));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const [method, setMethod] = useState<"phone" | "email">(PHONE_LOGIN ? "phone" : "email");
  const confirmRef = useRef<ConfirmationResult | null>(null);

  const isEmail = method === "email";
  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "signup" && !name.trim()) return setErr("Enter your name");
    if (isEmail) {
      const bad = validators.email(id);
      if (bad) return setErr(bad);
    } else if (!/^(\+?91|0)?[6-9]\d{9}$/.test(id.replace(/[\s-]/g, ""))) return setErr("Enter a valid 10-digit mobile number");
    setErr("");
    setBusy(true);
    try {
      if (isEmail) await sendCustomerCode(id, mode === "signup" ? name : undefined);
      else {
        const { sendPhoneCode } = await import("@/lib/shop/phone");
        confirmRef.current = await sendPhoneCode(id, "recaptcha-box");
      }
      setOtp(Array(6).fill(""));
      setStep("otp");
      setTimeout(() => boxes.current[0]?.focus(), 50);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Could not send the code");
    } finally {
      setBusy(false);
    }
  };
  const verify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = otp.join("");
    if (code.length < 6) return setErr("Enter the 6-digit code");
    setBusy(true);
    try {
      if (isEmail) await verifyCustomerCode(id, code);
      else {
        if (!confirmRef.current) throw new Error("Please request a new code");
        const { verifyPhoneCode } = await import("@/lib/shop/phone");
        await verifyPhoneCode(confirmRef.current, code, mode === "signup" ? name : undefined);
      }
    } catch (x) {
      setBusy(false);
      return setErr(x instanceof Error ? x.message : "That code didn't work");
    }
    setBusy(false);
    if (DB_ENABLED) {
      const u = await currentCustomer();
      if (u) return login(u);
    }
    login({ name: name || (isEmail ? id.split("@")[0] : "Rider"), email: isEmail ? id : "", phone: isEmail ? "" : id, since: new Date().toISOString() });
  };
  const onDigit = (i: number, v: string) => {
    const d = v.replace(/\D/g, "");
    if (d.length > 1) {
      const all = d.slice(0, 6).split("");
      setOtp((o) => o.map((_, j) => all[j] ?? ""));
      boxes.current[Math.min(5, all.length)]?.focus();
      return;
    }
    setOtp((o) => o.map((x, j) => (j === i ? d : x)));
    if (d && i < 5) boxes.current[i + 1]?.focus();
  };

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <Image src="/media/photos/superbike-studio.webp" alt="" fill sizes="50vw" className="object-cover grayscale" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="absolute inset-x-8 bottom-8">
          <p className="h2">
            Join the <span className="text-lime">Sector</span>
          </p>
          <ul className="mt-4 space-y-1.5 text-[14px] text-white/75">
            <li>✦ Track orders & service history</li>
            <li>✦ Save bikes for instant fit checks</li>
            <li>✦ Members-only drops & garage slots</li>
          </ul>
        </div>
      </div>

      <div className="cut-tl-br relative overflow-hidden bg-ink-800 p-6 [--cut:28px] md:p-12">
        <SPattern opacity={0.04} scale={0.06} />
        <div className="relative">
          <SectionLabel sub={PHONE_LOGIN ? "Passwordless — we send you a one-time code" : GOOGLE_LOGIN ? "One tap with Google, or a one-time email code" : "Passwordless — we email you a one-time code"}>Account</SectionLabel>
          <div role="tablist" aria-label="Account" className="mt-8 flex gap-1">
            {(["login", "signup"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m);
                  setStep("id");
                  setErr("");
                }}
                className={clsx("cut-br h-11 flex-1 font-display text-[11px] font-bold uppercase tracking-[0.16em] [--cut:8px]", mode === m ? "bg-lime text-black" : "bg-ink-700 text-white/60")}
              >
                {m === "login" ? "Log in" : "Sign up"}
              </button>
            ))}
          </div>

          {step === "id" ? (
            <>
            {GOOGLE_LOGIN && (
              <div className="mt-8">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setErr("");
                    setBusy(true);
                    try {
                      await signInWithGoogle();
                    } catch (e) {
                      setErr((e as Error).message);
                      setBusy(false);
                    }
                  }}
                  className="cut-br flex h-14 w-full items-center justify-center gap-3 bg-white font-display text-[12px] font-bold uppercase tracking-[0.14em] text-black transition hover:bg-white/90 disabled:opacity-60 [--cut:10px]"
                >
                  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.5z" />
                    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5z" />
                  </svg>
                  Continue with Google
                </button>
                <div className="mt-6 flex items-center gap-3 text-[11px] uppercase tracking-[0.18em] text-white/40">
                  <span className="h-px flex-1 bg-white/10" />or use {PHONE_LOGIN ? "your mobile or email" : "email"}<span className="h-px flex-1 bg-white/10" />
                </div>
              </div>
            )}
            <form onSubmit={request} noValidate className={GOOGLE_LOGIN ? "mt-6 space-y-5" : "mt-8 space-y-5"}>
              {mode === "signup" && <Field label="Full name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
              {isEmail ? (
                <Field label="Email" name="id" type="email" autoComplete="email" placeholder="you@email.com" value={id} onChange={(e) => setId(e.target.value)} error={err} />
              ) : (
                <Field label="Mobile number" name="id" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98950 00046" value={id} onChange={(e) => setId(e.target.value)} error={err} />
              )}
              {PHONE_LOGIN && (
                <button
                  type="button"
                  onClick={() => {
                    setMethod(isEmail ? "phone" : "email");
                    setId("");
                    setErr("");
                  }}
                  className="text-[13px] text-lime underline underline-offset-4"
                >
                  {isEmail ? "Use mobile number instead" : "Use email instead"}
                </button>
              )}
              <div id="recaptcha-box" />
              <Button type="submit" size="lg" className="w-full" disabled={busy} magnetic={false} icon={<ArrowIcon />}>
                {busy ? "Sending…" : "Send code"}
              </Button>
              <p className="text-[12px] text-white/55">By continuing you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.</p>
            </form>
            </>
          ) : (
            <form onSubmit={verify} className="mt-8">
              <p className="text-[14px] text-white/70">
                {isEmail ? (
                  <>We emailed a sign-in link and code to <span className="text-white">{id}</span>. Click the link, or enter the code.{" "}</>
                ) : (
                  <>We sent a 6-digit code by SMS to <span className="text-white">+91 {id.replace(/\D/g, "").slice(-10)}</span>.{" "}</>
                )}
                <button type="button" onClick={() => setStep("id")} className="text-lime underline underline-offset-4">Change</button>
              </p>
              <fieldset className="mt-6">
                <legend className="sr-only">One-time code</legend>
                <div className="flex gap-2">
                  {otp.map((d, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        boxes.current[i] = el;
                      }}
                      value={d}
                      onChange={(e) => onDigit(i, e.target.value)}
                      onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && boxes.current[i - 1]?.focus()}
                      inputMode="numeric"
                      autoComplete={i === 0 ? "one-time-code" : "off"}
                      aria-label={`Digit ${i + 1}`}
                      maxLength={6}
                      className="cut-br h-14 w-full min-w-0 border border-line bg-black text-center font-display text-xl font-bold focus:border-lime focus:outline-none [--cut:8px]"
                    />
                  ))}
                </div>
              </fieldset>
              {err && <p className="mt-3 text-[13px] text-lime">{err}</p>}
              {!DB_ENABLED && <p className="mt-3 text-[12px] text-white/55">Preview: any 6 digits work.</p>}
              <Button type="submit" size="lg" className="mt-6 w-full" disabled={busy} magnetic={false} icon={<ArrowIcon />}>
                {busy ? "Verifying…" : mode === "login" ? "Log in" : "Create account"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function Dashboard({ sample }: { sample: Product[] }) {
  const user = useAuth((s) => s.user)!;
  const logout = useAuth((s) => s.logout);
  const local = useOrders((s) => s.orders);
  const wishCount = useWishlist((s) => s.ids.length);
  const [tab, setTab] = useState<"orders" | "profile" | "bikes">("orders");
  const [orders, setOrders] = useState<AdminOrder[] | null>(DB_ENABLED ? null : []);

  useEffect(() => {
    if (DB_ENABLED) myOrders().then(setOrders);
  }, []);

  const signOut = async () => {
    await signOutCustomer();
    logout();
  };

  // demo mode (no database): show orders saved in this browser
  const list: AdminOrder[] =
    orders && DB_ENABLED
      ? orders
      : local.map((o) => ({
          id: o.id,
          number: o.id,
          createdAt: o.date,
          status: "pending",
          payment: { method: "UPI", status: "pending" },
          customer: { id: "", name: o.address.name, email: o.email, phone: o.address.phone },
          shipping: { line1: o.address.line1, city: o.address.city, state: o.address.state, pin: o.address.pin },
          delivery: "Standard",
          lines: o.lines.map((l) => ({ productId: l.productId, name: l.name, brand: l.brand, image: l.image, price: l.price, qty: l.qty, size: l.size })),
          subtotal: o.subtotal,
          shippingFee: o.shipping,
          discount: o.discount,
          total: o.total,
          timeline: [],
        }));

  return (
    <div>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <SectionLabel sub={`Member since ${new Date(user.since).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`}>My account</SectionLabel>
          <h1 className="h1 mt-6 !text-[clamp(2.2rem,5vw,4.5rem)]">
            Hey <span className="text-lime">{user.name}</span>
          </h1>
        </div>
        <button type="button" onClick={signOut} className="label self-start text-white/60 underline underline-offset-4 hover:text-lime md:self-auto">
          Log out
        </button>
      </div>

      <div className="mt-10 grid grid-cols-2 gap-px bg-line">
        {[
          ["Orders", orders === null ? "–" : list.length],
          ["Wishlist", wishCount],
        ].map(([l, n]) => (
          <div key={l} className="bg-black p-5">
            <p className="font-display text-3xl font-black text-lime">{n}</p>
            <p className="label mt-1 text-white/50">{l}</p>
          </div>
        ))}
      </div>

      <div role="tablist" aria-label="Account sections" className="mt-12 flex gap-1 border-b border-line">
        {(["orders", "profile", "bikes"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={clsx("relative px-5 py-4 font-display text-[11px] font-bold uppercase tracking-[0.16em]", tab === t ? "text-lime" : "text-white/55 hover:text-white")}>
            {t === "bikes" ? "My garage" : t}
            {tab === t && <span className="absolute inset-x-5 bottom-0 h-[3px] -skew-x-[30deg] bg-lime" />}
          </button>
        ))}
      </div>

      <div className="py-10">
        {tab === "orders" &&
          (orders === null ? (
            <div className="skeleton h-40" />
          ) : list.length === 0 ? (
            <div className="flex flex-col items-start gap-4">
              <p className="text-white/65">No orders yet. Orders placed with {user.email} show up here.</p>
              <ButtonLink href="/shop" icon={<ArrowIcon />}>Start shopping</ButtonLink>
            </div>
          ) : (
            <ul className="space-y-4">
              {list.map((o) => (
                <li key={o.id} className="cut-br border border-line bg-ink-900 p-5 [--cut:18px] md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-display font-bold">{o.number}</p>
                      <p className="text-[12px] text-white/50">
                        {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {o.payment.method} · {o.delivery}
                      </p>
                    </div>
                    <OrderStatus status={o.status} />
                    <p className="font-display text-lg font-bold text-lime">{formatINR(o.total)}</p>
                  </div>
                  <div className="mt-4 flex gap-2">
                    {o.lines.slice(0, 4).map((l, i) => (
                      <span key={l.productId + i} className="relative aspect-[4/5] w-14 overflow-hidden bg-black" title={`${l.name} × ${l.qty}`}>
                        {l.image && <Image src={l.image} alt={l.name} fill sizes="56px" className="object-cover" />}
                      </span>
                    ))}
                  </div>
                  {o.tracking?.awb && (
                    <p className="mt-3 text-[13px] text-white/65">
                      {o.tracking.courier} · tracking <span className="text-white">{o.tracking.awb}</span>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ))}
        {tab === "profile" && (
          <dl className="grid max-w-2xl grid-cols-1 gap-px bg-line sm:grid-cols-2">
            {[["Name", user.name], ["Email", user.email || "—"], ["Mobile", user.phone || "Added at checkout"], ["Default address", "Saved from your orders"]].map(([k, v]) => (
              <div key={k} className="bg-black p-5">
                <dt className="label text-white/55">{k}</dt>
                <dd className="mt-1.5">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {tab === "bikes" && (
          <div className="cut-tl-br flex flex-col items-start gap-4 bg-ink-800 p-8 [--cut:22px]">
            <p className="label text-lime">My garage</p>
            <p className="max-w-lg text-white/70">Find parts that fit your bike, or book it in for a service at Sector 46.</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/shop/spare-parts" variant="outline">Parts that fit</ButtonLink>
              <ButtonLink href="/services#book" icon={<ArrowIcon />}>Book service</ButtonLink>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function OrderStatus({ status: db }: { status: DbStatus }) {
  if (db === "cancelled" || db === "refunded") return <span className="label text-white/50">{db === "cancelled" ? "Cancelled" : "Refunded"}</span>;
  const status = db === "packed" ? "Packed" : db === "shipped" ? "Shipped" : db === "delivered" ? "Delivered" : "Placed";
  const steps = ["Placed", "Packed", "Shipped", "Delivered"] as const;
  const idx = steps.indexOf(status);
  return (
    <div className="flex items-center gap-1" aria-label={`Status: ${status}`}>
      {steps.map((s, i) => (
        <span key={s} className={clsx("h-1.5 w-8 -skew-x-[30deg]", i <= idx ? "bg-lime" : "bg-white/15")} />
      ))}
      <span className="label ml-2 text-white/70">{status}</span>
    </div>
  );
}

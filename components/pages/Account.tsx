"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { useAuth } from "@/store/auth";
import { useOrders, type Order } from "@/store/orders";
import { useWishlist } from "@/store/wishlist";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { Field, validators } from "@/components/forms/Field";
import { Button, ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { SPattern } from "@/components/ui/SPattern";
import type { Product } from "@/lib/types";

// TODO: Phase 2 – connect to API (send OTP / verify OTP)
async function sendOtp(to: string) {
  console.log("[auth] send OTP to", to);
  await new Promise((r) => setTimeout(r, 500));
  return { ok: true };
}
async function verifyOtp(to: string, code: string) {
  console.log("[auth] verify", to, code);
  await new Promise((r) => setTimeout(r, 500));
  return { ok: code.length === 6 };
}

export function Account({ sample }: { sample: Product[] }) {
  const hydrated = useHydrated();
  const user = useAuth((s) => s.user);
  if (!hydrated) return <Shell><div className="skeleton h-80" /></Shell>;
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

  const isEmail = id.includes("@");
  const request = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad = (mode === "signup" && validators.required(name)) || (isEmail ? validators.email(id) : validators.phoneIN(id));
    if (bad) return setErr(mode === "signup" && !name.trim() ? "Enter your name" : bad);
    setErr("");
    setBusy(true);
    await sendOtp(id);
    setBusy(false);
    setStep("otp");
    setTimeout(() => boxes.current[0]?.focus(), 50);
  };
  const verify = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const code = otp.join("");
    if (code.length < 6) return setErr("Enter the 6-digit code");
    setBusy(true);
    const r = await verifyOtp(id, code);
    setBusy(false);
    if (!r.ok) return setErr("That code didn't work");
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
          <SectionLabel sub="Passwordless — we send a one-time code">Account</SectionLabel>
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
            <form onSubmit={request} noValidate className="mt-8 space-y-5">
              {mode === "signup" && <Field label="Full name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />}
              <Field label="Email or mobile" name="id" autoComplete="username" placeholder="you@email.com or 98950 00046" value={id} onChange={(e) => setId(e.target.value)} error={err} />
              <Button type="submit" size="lg" className="w-full" disabled={busy} magnetic={false} icon={<ArrowIcon />}>
                {busy ? "Sending…" : "Send code"}
              </Button>
              <p className="text-[12px] text-white/45">By continuing you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.</p>
            </form>
          ) : (
            <form onSubmit={verify} className="mt-8">
              <p className="text-[14px] text-white/70">
                Enter the 6-digit code sent to <span className="text-white">{id}</span>.{" "}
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
              <p className="mt-3 text-[12px] text-white/40">Preview: any 6 digits work.</p>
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

function Dashboard({ sample }: { sample: Product[] }) {
  const user = useAuth((s) => s.user)!;
  const logout = useAuth((s) => s.logout);
  const placed = useOrders((s) => s.orders);
  const wishCount = useWishlist((s) => s.ids.length);
  const [tab, setTab] = useState<"orders" | "profile" | "bikes">("orders");

  // mock history so the UI has content before a real order is placed
  const history = useMemo<Order[]>(() => {
    const mock: Order[] = sample.slice(0, 2).map((p, i) => ({
      id: `S46-10${42 + i * 7}`,
      date: new Date(2026, 9 - i * 2, 12 + i).toISOString(),
      status: "Delivered",
      lines: [{ key: p.id, productId: p.id, slug: p.slug, name: p.name, brand: p.brand, image: p.images[0], price: p.price, qty: 1, size: p.sizes[2] }],
      subtotal: p.price,
      shipping: 0,
      discount: 0,
      total: p.price,
      payment: i ? "Cash on delivery" : "UPI",
      delivery: "Standard",
      address: { name: user.name, line1: "", city: "Thiruvananthapuram", state: "Kerala", pin: "695582", phone: user.phone },
      email: user.email,
    }));
    return [...placed, ...mock];
  }, [placed, sample, user]);

  return (
    <div>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <SectionLabel sub={`Member since ${new Date(user.since).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`}>My account</SectionLabel>
          <h1 className="h1 mt-6 !text-[clamp(2.2rem,5vw,4.5rem)]">
            Hey <span className="text-lime">{user.name}</span>
          </h1>
        </div>
        <button type="button" onClick={logout} className="label self-start text-white/60 underline underline-offset-4 hover:text-lime md:self-auto">
          Log out
        </button>
      </div>

      <div className="mt-10 grid grid-cols-3 gap-px bg-line">
        {[
          ["Orders", history.length],
          ["Wishlist", wishCount],
          ["Bikes", 1],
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
        {tab === "orders" && (
          <ul className="space-y-4">
            {history.map((o) => (
              <li key={o.id} className="cut-br border border-line bg-ink-900 p-5 [--cut:18px] md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display font-bold">{o.id}</p>
                    <p className="text-[12px] text-white/50">
                      {new Date(o.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {o.payment}
                    </p>
                  </div>
                  <OrderStatus status={o.status} />
                  <p className="font-display text-lg font-bold text-lime">{formatINR(o.total)}</p>
                </div>
                <div className="mt-4 flex gap-2">
                  {o.lines.slice(0, 4).map((l) => (
                    <Link key={l.key} href={`/product/${l.slug}`} className="relative aspect-[4/5] w-14 overflow-hidden bg-black" title={l.name}>
                      <Image src={l.image} alt={l.name} fill sizes="56px" className="object-cover" />
                    </Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
        {tab === "profile" && (
          <dl className="grid max-w-2xl grid-cols-1 gap-px bg-line sm:grid-cols-2">
            {[["Name", user.name], ["Email", user.email || "—"], ["Mobile", user.phone || "—"], ["Default address", "Add at checkout"]].map(([k, v]) => (
              <div key={k} className="bg-black p-5">
                <dt className="label text-white/45">{k}</dt>
                <dd className="mt-1.5">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {tab === "bikes" && (
          <div className="cut-tl-br flex flex-col items-start gap-4 bg-ink-800 p-8 [--cut:22px]">
            <p className="label text-lime">KTM 390 Duke · 2021</p>
            <p className="text-white/70">Last service: 12 Oct 2026 · 18,240 km. Next due at 22,000 km.</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/shop/spare-parts?make=KTM&model=390+Duke" variant="outline">Parts that fit</ButtonLink>
              <ButtonLink href="/services#book" icon={<ArrowIcon />}>Book service</ButtonLink>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function OrderStatus({ status }: { status: Order["status"] }) {
  const steps: Order["status"][] = ["Placed", "Packed", "Shipped", "Delivered"];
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

"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import { useCart, selectSubtotal } from "@/store/cart";
import { useOrders } from "@/store/orders";
import { useAuth } from "@/store/auth";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { Field, SelectField, validators, INDIAN_STATES } from "@/components/forms/Field";
import { Button, ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { shippingFor } from "@/components/cart/CartParts";
import { placeOrder } from "@/lib/shop/orders";

const STEPS = ["Contact", "Shipping", "Delivery", "Payment", "Review"] as const;
const DELIVERY = [
  { id: "standard", label: "Standard", eta: "3–7 business days", price: 0 },
  { id: "express", label: "Express", eta: "1–3 business days", price: 249 },
  { id: "pickup", label: "Pick up at the garage", eta: "Ready in 2 hours · Thiruvananthapuram", price: 0 },
];
const PAYMENTS = [
  { id: "upi", label: "UPI", sub: "GPay, PhonePe, Paytm, BHIM" },
  { id: "card", label: "Credit / Debit card", sub: "Visa, Mastercard, RuPay, Amex" },
  { id: "netbanking", label: "Netbanking", sub: "All major Indian banks" },
  { id: "cod", label: "Cash on delivery", sub: "₹49 handling · up to ₹20,000" },
];

type Form = {
  email: string; phone: string; news: boolean;
  name: string; line1: string; line2: string; landmark: string; city: string; state: string; pin: string;
  delivery: string; payment: string; upi: string;
};

// Orders are created by the database (prices/stock re-checked there). TODO: Razorpay step for online payments.

export function Checkout() {
  const router = useRouter();
  const hydrated = useHydrated();
  const lines = useCart((s) => s.lines);
  const subtotal = useCart(selectSubtotal);
  const clear = useCart((s) => s.clear);
  const place = useOrders((s) => s.place);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [busy, setBusy] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [f, setF] = useState<Form>({
    email: "", phone: "", news: true,
    name: "", line1: "", line2: "", landmark: "", city: "", state: "Kerala", pin: "",
    delivery: "standard", payment: "upi", upi: "",
  });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  // signed-in customers: prefill contact details (orders then appear in their account)
  const account = useAuth((s) => s.user);
  useEffect(() => {
    if (account) setF((s) => ({ ...s, email: s.email || account.email, name: s.name || account.name, phone: s.phone || account.phone }));
  }, [account]);

  const deliveryFee = DELIVERY.find((d) => d.id === f.delivery)!.price;
  const shipping = f.delivery === "pickup" ? 0 : shippingFor(subtotal) + deliveryFee;
  const codFee = f.payment === "cod" ? 49 : 0;
  const total = subtotal + shipping + codFee;

  const validate = (s: number) => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (s === 0) {
      e.email = validators.email(f.email);
      e.phone = validators.phoneIN(f.phone);
    }
    if (s === 1 && f.delivery !== "pickup") {
      e.name = validators.required(f.name);
      e.line1 = validators.required(f.line1);
      e.city = validators.required(f.city);
      e.pin = validators.pin(f.pin);
    }
    if (s === 3 && f.payment === "upi" && f.upi && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(f.upi)) e.upi = "Enter a valid UPI ID (name@bank)";
    const clean = Object.fromEntries(Object.entries(e).filter(([, v]) => v));
    setErrors(clean);
    return Object.keys(clean).length === 0;
  };
  const next = () => validate(step) && setStep((s) => Math.min(STEPS.length - 1, s + 1));

  const submit = async () => {
    setBusy(true);
    setOrderError("");
    let r: { id: string; number: string; total: number };
    try {
      r = await placeOrder({
        customer: { name: f.name || f.email.split("@")[0], email: f.email, phone: f.phone },
        shipping: { line1: f.line1, line2: [f.line2, f.landmark].filter(Boolean).join(", "), city: f.city, state: f.state, pin: f.pin },
        delivery: f.delivery as "standard" | "express" | "pickup",
        payment: f.payment as "upi" | "card" | "netbanking" | "cod",
        lines,
      });
    } catch (x) {
      setOrderError(x instanceof Error ? x.message : "Could not place the order. Please try again.");
      setBusy(false);
      return;
    }
    {
      place({
        id: r.number,
        date: new Date().toISOString(),
        status: "Placed",
        lines,
        subtotal,
        shipping: shipping + codFee,
        discount: 0,
        total: r.total || total,
        payment: PAYMENTS.find((p) => p.id === f.payment)!.label,
        delivery: DELIVERY.find((d) => d.id === f.delivery)!.label,
        address: { name: f.name, line1: f.line1, city: f.city, state: f.state, pin: f.pin, phone: f.phone },
        email: f.email,
      });
      clear();
      router.push(`/order-success?id=${r.number}`);
    }
    setBusy(false);
  };

  if (!hydrated) return <div className="container-x" style={{ paddingTop: "calc(var(--header-h) + 3rem)" }}><div className="skeleton h-96" /></div>;

  if (!lines.length)
    return (
      <div className="container-x flex min-h-[70svh] flex-col items-start justify-center gap-6" style={{ paddingTop: "var(--header-h)" }}>
        <h1 className="h1 !text-[clamp(2.4rem,6vw,5rem)]">Nothing to check out</h1>
        <p className="text-white/60">Your cart is empty.</p>
        <ButtonLink href="/shop" size="lg" icon={<ArrowIcon />}>Shop now</ButtonLink>
      </div>
    );

  return (
    <div className="container-x pb-24" style={{ paddingTop: "calc(var(--header-h) + 2.5rem)" }}>
      <div className="flex items-end justify-between gap-6">
        <h1 className="h1 !text-[clamp(2.2rem,5vw,4.5rem)]">Checkout</h1>
        <p className="label hidden items-center gap-2 text-white/50 md:flex">
          <span aria-hidden>🔒</span> Secure checkout
        </p>
      </div>

      {/* stepper */}
      <ol className="mt-8 grid grid-cols-5 gap-1" aria-label="Checkout steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              disabled={i > step}
              onClick={() => i < step && setStep(i)}
              aria-current={i === step ? "step" : undefined}
              className="group w-full text-left disabled:cursor-default"
            >
              <span className={clsx("block h-[4px] -skew-x-[30deg] transition-colors", i < step ? "bg-lime" : i === step ? "bg-lime" : "bg-white/12")} />
              <span className={clsx("label mt-3 hidden sm:block", i <= step ? "text-white" : "text-white/55")}>
                <span className="text-lime">{String(i + 1).padStart(2, "0")}</span> {s}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="label mt-3 sm:hidden">
        <span className="text-lime">{String(step + 1).padStart(2, "0")}</span> {STEPS[step]}
      </p>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_400px]">
        <div>
          <AnimatePresence mode="wait">
            <motion.section
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="step-title"
            >
              <h2 id="step-title" className="h3">{STEPS[step]}</h2>

              {step === 0 && (
                <div className="mt-8 grid gap-5 md:grid-cols-2">
                  <Field label="Email" name="email" type="email" autoComplete="email" required value={f.email} onChange={(e) => set("email", e.target.value)} error={errors.email} />
                  <Field label="Mobile" name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="98950 00046" required value={f.phone} onChange={(e) => set("phone", e.target.value)} error={errors.phone} hint="For delivery updates on WhatsApp" />
                  <label className="flex items-center gap-3 text-[14px] text-white/70 md:col-span-2">
                    <input type="checkbox" checked={f.news} onChange={(e) => set("news", e.target.checked)} className="h-4 w-4 accent-[#EFF952]" />
                    Send me new drops & garage offers
                  </label>
                  <p className="text-[13px] text-white/55 md:col-span-2">
                    Have an account? <Link href="/account" className="text-lime underline underline-offset-4">Log in</Link> for faster checkout.
                  </p>
                </div>
              )}

              {step === 1 && (
                <div className="mt-8 grid gap-5 md:grid-cols-2">
                  {f.delivery === "pickup" && <p className="text-[14px] text-white/60 md:col-span-2">You chose garage pickup — address is optional (used for the GST invoice).</p>}
                  <Field className="md:col-span-2" label="Full name" name="name" autoComplete="name" required value={f.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
                  <Field className="md:col-span-2" label="Flat / House no., building, street" name="line1" autoComplete="address-line1" required value={f.line1} onChange={(e) => set("line1", e.target.value)} error={errors.line1} />
                  <Field label="Area / locality" name="line2" autoComplete="address-line2" value={f.line2} onChange={(e) => set("line2", e.target.value)} />
                  <Field label="Landmark" name="landmark" placeholder="Near…" value={f.landmark} onChange={(e) => set("landmark", e.target.value)} />
                  <Field label="City / Town" name="city" autoComplete="address-level2" required value={f.city} onChange={(e) => set("city", e.target.value)} error={errors.city} />
                  <Field label="PIN code" name="pin" autoComplete="postal-code" inputMode="numeric" maxLength={6} required value={f.pin} onChange={(e) => set("pin", e.target.value.replace(/\D/g, ""))} error={errors.pin} />
                  <SelectField className="md:col-span-2" label="State" name="state" autoComplete="address-level1" required value={f.state} onChange={(e) => set("state", e.target.value)}>
                    {INDIAN_STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </SelectField>
                </div>
              )}

              {step === 2 && (
                <fieldset className="mt-8 space-y-3">
                  <legend className="sr-only">Delivery method</legend>
                  {DELIVERY.map((d) => (
                    <Choice key={d.id} name="delivery" checked={f.delivery === d.id} onChange={() => set("delivery", d.id)} title={d.label} sub={d.eta} right={d.price ? formatINR(d.price) : "Free"} />
                  ))}
                </fieldset>
              )}

              {step === 3 && (
                <fieldset className="mt-8 space-y-3">
                  <legend className="sr-only">Payment method</legend>
                  {PAYMENTS.map((p) => (
                    <Choice key={p.id} name="payment" checked={f.payment === p.id} onChange={() => set("payment", p.id)} title={p.label} sub={p.sub}>
                      {f.payment === p.id && p.id === "upi" && (
                        <Field className="mt-4" label="UPI ID (optional)" name="upi" placeholder="yourname@okhdfc" value={f.upi} onChange={(e) => set("upi", e.target.value)} error={errors.upi} hint="Or scan the QR in the Razorpay window" />
                      )}
                      {f.payment === p.id && p.id === "card" && (
                        <p className="mt-4 border border-dashed border-line p-4 text-[13px] text-white/55">Card details are entered securely in the Razorpay window after you place the order. We never see or store your card number.</p>
                      )}
                      {f.payment === p.id && p.id === "netbanking" && (
                        <p className="mt-4 border border-dashed border-line p-4 text-[13px] text-white/55">You&apos;ll pick your bank in the Razorpay window.</p>
                      )}
                    </Choice>
                  ))}
                  <p className="pt-2 text-[12px] text-white/55">Payments by Razorpay (UI placeholder — no payment is taken in this preview).</p>
                </fieldset>
              )}

              {step === 4 && (
                <div className="mt-8 grid gap-4 md:grid-cols-2">
                  <ReviewBox title="Contact" onEdit={() => setStep(0)}>
                    {f.email}
                    <br />
                    {f.phone}
                  </ReviewBox>
                  <ReviewBox title="Ship to" onEdit={() => setStep(1)}>
                    {f.delivery === "pickup" ? (
                      "Garage pickup — Thiruvananthapuram"
                    ) : (
                      <>
                        {f.name}
                        <br />
                        {f.line1}
                        {f.line2 && `, ${f.line2}`}
                        <br />
                        {f.city} {f.pin}, {f.state}
                      </>
                    )}
                  </ReviewBox>
                  <ReviewBox title="Delivery" onEdit={() => setStep(2)}>
                    {DELIVERY.find((d) => d.id === f.delivery)!.label} · {DELIVERY.find((d) => d.id === f.delivery)!.eta}
                  </ReviewBox>
                  <ReviewBox title="Payment" onEdit={() => setStep(3)}>
                    {PAYMENTS.find((p) => p.id === f.payment)!.label}
                    {f.upi && ` · ${f.upi}`}
                  </ReviewBox>
                </div>
              )}

              {orderError && (
                <p role="alert" className="mt-8 border border-[#ff6b6b]/40 bg-[#ff6b6b]/10 px-4 py-3 text-[14px] text-[#ffb0b0]">
                  {orderError}
                </p>
              )}
              <div className="mt-10 flex flex-wrap items-center gap-4">
                {step < STEPS.length - 1 ? (
                  <Button size="lg" onClick={next} icon={<ArrowIcon />} magnetic={false}>
                    Continue to {STEPS[step + 1].toLowerCase()}
                  </Button>
                ) : (
                  <Button size="lg" onClick={submit} disabled={busy} icon={<ArrowIcon />} magnetic={false}>
                    {busy ? "Placing order…" : `Place order · ${formatINR(total)}`}
                  </Button>
                )}
                {step > 0 && (
                  <button type="button" onClick={() => setStep((s) => s - 1)} className="label text-white/60 underline underline-offset-4 hover:text-lime">
                    Back
                  </button>
                )}
              </div>
            </motion.section>
          </AnimatePresence>
        </div>

        {/* summary */}
        <aside className="cut-tl-br h-max bg-ink-800 p-6 [--cut:24px] lg:sticky" style={{ top: "calc(var(--header-h) + 1rem)" }} aria-label="Order summary">
          <p className="label">Order summary</p>
          <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1" data-lenis-prevent>
            {lines.map((l) => (
              <li key={l.key} className="flex gap-3">
                <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-black">
                  <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />
                  <span className="absolute right-0 top-0 bg-lime px-1.5 font-display text-[10px] font-bold text-black">{l.qty}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13px] leading-snug">{l.name}</p>
                  <p className="text-[11px] text-white/55">{[l.size, l.color].filter(Boolean).join(" · ")}</p>
                </div>
                <p className="font-display text-[13px] font-bold">{formatINR(l.price * l.qty)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2.5 border-t border-line pt-5 text-[14px]">
            <div className="flex justify-between"><dt className="text-white/60">Subtotal</dt><dd>{formatINR(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-white/60">Shipping</dt><dd>{shipping ? formatINR(shipping) : "Free"}</dd></div>
            {codFee > 0 && <div className="flex justify-between"><dt className="text-white/60">COD handling</dt><dd>{formatINR(codFee)}</dd></div>}
            <div className="flex items-baseline justify-between border-t border-line pt-4">
              <dt className="label">Total</dt>
              <dd className="font-display text-2xl font-bold text-lime">{formatINR(total)}</dd>
            </div>
            <p className="text-[12px] text-white/55">Includes {formatINR(Math.round(total - total / 1.18))} GST · GST invoice emailed</p>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function Choice({ name, checked, onChange, title, sub, right, children }: { name: string; checked: boolean; onChange: () => void; title: string; sub: string; right?: string; children?: React.ReactNode }) {
  return (
    <div className={clsx("cut-br border p-5 transition-colors [--cut:14px]", checked ? "border-lime bg-lime/[0.04]" : "border-line hover:border-white/30")}>
      <label className="flex cursor-pointer items-center gap-4">
        <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
        <span aria-hidden className={clsx("flex h-5 w-5 shrink-0 rotate-45 items-center justify-center border-2 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-lime", checked ? "border-lime" : "border-white/35")}>
          {checked && <span className="h-2 w-2 bg-lime" />}
        </span>
        <span className="flex-1">
          <span className="block font-display text-[13px] font-bold uppercase tracking-wider">{title}</span>
          <span className="mt-0.5 block text-[13px] text-white/55">{sub}</span>
        </span>
        {right && <span className="font-display text-[13px] font-bold text-lime">{right}</span>}
      </label>
      {children}
    </div>
  );
}

function ReviewBox({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="border border-line p-5">
      <div className="flex items-center justify-between">
        <p className="label text-white/55">{title}</p>
        <button type="button" onClick={onEdit} className="text-[12px] text-lime underline underline-offset-4">Edit</button>
      </div>
      <p className="mt-3 text-[14px] leading-relaxed text-white/85">{children}</p>
    </div>
  );
}

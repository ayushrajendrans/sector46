"use client";
import { useState } from "react";
import { useCart, selectCount, selectSubtotal } from "@/store/cart";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { CartLineItem, FreeShippingBar, shippingFor } from "@/components/cart/CartParts";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product/ProductCard";

// TODO: Phase 2 – connect to API (validate coupon server-side)
const COUPONS: Record<string, number> = { RIDE46: 0.1 };

export function CartView({ suggestions }: { suggestions: Product[] }) {
  const lines = useCart((s) => s.lines);
  const count = useCart(selectCount);
  const subtotal = useCart(selectSubtotal);
  const clear = useCart((s) => s.clear);
  const hydrated = useHydrated();
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  const [err, setErr] = useState(false);

  const discount = applied ? Math.round(subtotal * COUPONS[applied]) : 0;
  const shipping = shippingFor(subtotal);
  const total = subtotal - discount + shipping;
  const gst = Math.round(total - total / 1.18);

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (COUPONS[c]) {
      setApplied(c);
      setErr(false);
    } else setErr(true);
  };

  return (
    <div className="container-x pb-24" style={{ paddingTop: "calc(var(--header-h) + 3rem)" }}>
      <SectionLabel sub={hydrated ? `${count} item${count === 1 ? "" : "s"}` : " "}>Your cart</SectionLabel>
      <h1 className="h1 mt-6 !text-[clamp(2.4rem,6vw,6rem)]">Cart</h1>

      {!hydrated ? (
        <div className="skeleton mt-12 h-64" />
      ) : lines.length === 0 ? (
        <div className="mt-12 flex flex-col items-start gap-6">
          <p className="max-w-md text-white/65">Your cart is empty. The machine is waiting.</p>
          <ButtonLink href="/shop" size="lg" icon={<ArrowIcon />}>Shop now</ButtonLink>
        </div>
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_400px]">
          <div>
            <div className="border-y border-line py-4">
              <FreeShippingBar subtotal={subtotal} />
            </div>
            <ul className="divide-y divide-line">
              {lines.map((l) => (
                <CartLineItem key={l.key} line={l} />
              ))}
            </ul>
            <button type="button" onClick={clear} className="label mt-4 text-white/50 underline underline-offset-4 hover:text-lime">
              Clear cart
            </button>
          </div>

          <aside className="cut-tl-br h-max bg-ink-800 p-6 [--cut:24px] md:p-8 lg:sticky" style={{ top: "calc(var(--header-h) + 1rem)" }} aria-label="Order summary">
            <p className="label">Order summary</p>
            <dl className="mt-6 space-y-3 text-[14px]">
              <Row k="Subtotal" v={formatINR(subtotal)} />
              {discount > 0 && <Row k={`Discount (${applied})`} v={`− ${formatINR(discount)}`} accent />}
              <Row k="Shipping" v={shipping ? formatINR(shipping) : "Free"} />
              <div className="border-t border-line pt-4">
                <Row k="Total" v={formatINR(total)} big />
                <p className="mt-1 text-[12px] text-white/45">Includes {formatINR(gst)} GST</p>
              </div>
            </dl>

            <form onSubmit={apply} className="mt-6 flex gap-2">
              <label htmlFor="coupon" className="sr-only">Coupon code</label>
              <input
                id="coupon"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Coupon code"
                aria-invalid={err}
                className="h-11 min-w-0 flex-1 border border-line bg-black px-3 text-[14px] uppercase placeholder:normal-case placeholder:text-white/35 focus:border-lime focus:outline-none"
              />
              <button type="submit" className="h-11 border border-line px-4 font-display text-[11px] font-bold uppercase tracking-[0.14em] hover:border-lime hover:text-lime">
                Apply
              </button>
            </form>
            {err && <p className="mt-2 text-[12px] text-lime">That code isn&apos;t valid. Try RIDE46.</p>}

            <ButtonLink href="/checkout" size="lg" className="mt-6 w-full" icon={<ArrowIcon />} magnetic={false}>
              Checkout
            </ButtonLink>
            <ul className="mt-6 space-y-2 text-[12px] text-white/55">
              <li>✦ UPI, cards, netbanking & cash on delivery</li>
              <li>✦ Free shipping over ₹4,999 across India</li>
              <li>✦ 7-day easy returns on gear & apparel</li>
            </ul>
          </aside>
        </div>
      )}

      {suggestions.length > 0 && (
        <section className="mt-24" aria-labelledby="cart-suggest">
          <SectionLabel>Riders also add</SectionLabel>
          <h2 id="cart-suggest" className="h2 mt-6 mb-10">Complete the kit</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-4">
            {suggestions.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Row({ k, v, big, accent }: { k: string; v: string; big?: boolean; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className={big ? "label text-white" : "text-white/60"}>{k}</dt>
      <dd className={big ? "font-display text-2xl font-bold text-lime" : accent ? "text-lime" : "text-white"}>{v}</dd>
    </div>
  );
}

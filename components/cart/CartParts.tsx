"use client";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { useCart, FREE_SHIPPING_THRESHOLD, type CartLine } from "@/store/cart";
import { formatINR } from "@/lib/format";

export function QtyStepper({ value, onChange, min = 1, max = 10, size = "md", label = "Quantity" }: { value: number; onChange: (n: number) => void; min?: number; max?: number; size?: "sm" | "md"; label?: string }) {
  const h = size === "sm" ? "h-9" : "h-12";
  return (
    <div className={clsx("inline-flex items-center border border-line", h)} role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.max(min - 1, value - 1))} aria-label="Decrease quantity" className={clsx("w-9 text-white/70 hover:text-lime", h)}>
        −
      </button>
      <span className="w-8 text-center font-display text-[13px] font-bold" aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Increase quantity" className={clsx("w-9 text-white/70 hover:text-lime disabled:opacity-30", h)}>
        +
      </button>
    </div>
  );
}

export function CartLineItem({ line, compact }: { line: CartLine; compact?: boolean }) {
  const setQty = useCart((s) => s.setQty);
  const remove = useCart((s) => s.remove);
  return (
    <li className="flex gap-4 py-5">
      <Link href={`/product/${line.slug}`} className="cut-br relative aspect-[4/5] w-20 shrink-0 overflow-hidden bg-ink-800 [--cut:10px] md:w-24">
        <Image src={line.image} alt={line.name} fill sizes="96px" className="object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="label text-white/55">{line.brand}</p>
            <Link href={`/product/${line.slug}`} className="mt-1 line-clamp-2 text-[14px] font-medium leading-snug hover:text-lime">
              {line.name}
            </Link>
            <p className="mt-1 text-[12px] text-white/50">{[line.size && `Size ${line.size}`, line.color].filter(Boolean).join(" · ")}</p>
          </div>
          <p className="shrink-0 font-display text-[14px] font-bold text-lime">{formatINR(line.price * line.qty)}</p>
        </div>
        <div className={clsx("mt-auto flex items-center justify-between pt-3", compact && "pt-2")}>
          <QtyStepper size="sm" value={line.qty} onChange={(n) => setQty(line.key, n)} label={`Quantity for ${line.name}`} min={1} />
          <button type="button" onClick={() => remove(line.key)} className="text-[12px] text-white/50 underline underline-offset-4 hover:text-lime">
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}

export function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const left = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const pct = Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD);
  return (
    <div>
      <p className="text-[13px] text-white/75">
        {left > 0 ? (
          <>
            You&apos;re <span className="font-display font-bold text-lime">{formatINR(left)}</span> away from free shipping
          </>
        ) : (
          <span className="text-lime">✦ You&apos;ve unlocked free shipping</span>
        )}
      </p>
      <div className="mt-2.5 h-[5px] -skew-x-[30deg] bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)} aria-label="Progress to free shipping">
        <div className="flex h-full gap-[3px] transition-[width] duration-700 ease-out-expo" style={{ width: `${pct * 100}%` }}>
          <span className="flex-[5] bg-lime" />
          <span className="flex-1 bg-blue" />
        </div>
      </div>
    </div>
  );
}

export const shippingFor = (subtotal: number) => (subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : 149);

"use client";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import type { BookingStatus, OrderStatus } from "@/lib/admin/types";

/* ── Layout ───────────────────────────────────────────────── */

export function PageHeader({ title, sub, actions, back }: { title: string; sub?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:mb-8 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-3 inline-flex items-center gap-2 text-[13px] text-white/55 hover:text-lime">
            ← {back.label}
          </Link>
        )}
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide md:text-[28px]">{title}</h1>
        {sub && <p className="mt-1.5 text-[14px] text-white/55">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className, title, action, pad = true }: { children: ReactNode; className?: string; title?: string; action?: ReactNode; pad?: boolean }) {
  return (
    <section className={clsx("rounded-[2px] border border-line bg-ink-900", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.16em] text-white/80">{title}</h2>
          {action}
        </div>
      )}
      <div className={clsx(pad && "p-5")}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, delta, hint, accent }: { label: string; value: string; delta?: number; hint?: string; accent?: boolean }) {
  return (
    <div className={clsx("relative overflow-hidden rounded-[2px] border p-5", accent ? "border-lime/40 bg-lime/[0.06]" : "border-line bg-ink-900")}>
      {accent && <span aria-hidden className="absolute left-0 top-0 h-full w-[3px] bg-lime" />}
      <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-white/55">{label}</p>
      <p className="mt-2 font-display text-[26px] font-bold leading-none tracking-tight">{value}</p>
      <div className="mt-2 flex items-center gap-2 text-[12px]">
        {delta !== undefined && (
          <span className={clsx("font-semibold", delta >= 0 ? "text-lime" : "text-[#ff6b6b]")}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(0)}%
          </span>
        )}
        {hint && <span className="text-white/45">{hint}</span>}
      </div>
    </div>
  );
}

/* ── Buttons ──────────────────────────────────────────────── */

type BtnProps = { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md"; children: ReactNode; className?: string };
const btn = (variant: BtnProps["variant"] = "secondary", size: BtnProps["size"] = "md") =>
  clsx(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[2px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
    size === "sm" ? "h-8 px-3 text-[12px]" : "h-10 px-4 text-[13px]",
    variant === "primary" && "bg-lime text-black hover:bg-white",
    variant === "secondary" && "border border-line bg-ink-800 text-white hover:border-white/30",
    variant === "ghost" && "text-white/70 hover:bg-white/5 hover:text-white",
    variant === "danger" && "border border-[#ff6b6b]/40 bg-[#ff6b6b]/10 text-[#ff8a8a] hover:bg-[#ff6b6b]/20"
  );

export function Btn({ variant, size, children, className, ...rest }: BtnProps & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children">) {
  return (
    <button type="button" className={clsx(btn(variant, size), className)} {...rest}>
      {children}
    </button>
  );
}
export function BtnLink({ variant, size, children, className, href, ...rest }: BtnProps & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "href">) {
  return (
    <Link href={href} className={clsx(btn(variant, size), className)} {...rest}>
      {children}
    </Link>
  );
}

/* ── Form controls ────────────────────────────────────────── */

const field = "w-full rounded-[2px] border border-line bg-black px-3 text-[14px] text-white placeholder:text-white/30 focus:border-lime focus:outline-none aria-[invalid=true]:border-[#ff6b6b]";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; error?: string; prefix?: string }>(
  function Input({ label, hint, error, prefix, className, id, ...rest }, ref) {
    const fid = id ?? rest.name;
    return (
      <label className={clsx("block", className)} htmlFor={fid}>
        {label && <span className="mb-1.5 block text-[12px] font-medium text-white/70">{label}{rest.required && <span className="text-lime"> *</span>}</span>}
        <span className="relative block">
          {prefix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-white/45">{prefix}</span>}
          <input ref={ref} id={fid} aria-invalid={!!error} className={clsx(field, "h-10", prefix && "pl-7")} {...rest} />
        </span>
        {error ? <span className="mt-1 block text-[12px] text-[#ff8a8a]">{error}</span> : hint ? <span className="mt-1 block text-[12px] text-white/45">{hint}</span> : null}
      </label>
    );
  }
);

export function Select({ label, className, children, id, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const fid = id ?? rest.name;
  return (
    <label className={clsx("block", className)} htmlFor={fid}>
      {label && <span className="mb-1.5 block text-[12px] font-medium text-white/70">{label}</span>}
      <select id={fid} className={clsx(field, "h-10 appearance-none bg-[length:10px] bg-[right_12px_center] bg-no-repeat pr-8")} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23999'/%3E%3C/svg%3E\")" }} {...rest}>
        {children}
      </select>
    </label>
  );
}

export function Textarea({ label, className, id, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const fid = id ?? rest.name;
  return (
    <label className={clsx("block", className)} htmlFor={fid}>
      {label && <span className="mb-1.5 block text-[12px] font-medium text-white/70">{label}</span>}
      <textarea id={fid} className={clsx(field, "min-h-28 py-2.5 leading-relaxed")} {...rest} />
    </label>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-1">
      <span>
        <span className="block text-[14px] text-white">{label}</span>
        {hint && <span className="mt-0.5 block text-[12px] text-white/45">{hint}</span>}
      </span>
      <span className="relative mt-0.5 shrink-0">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="block h-5 w-9 rounded-full bg-white/15 transition-colors peer-checked:bg-lime peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lime" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform peer-checked:translate-x-4 peer-checked:bg-black" />
      </span>
    </label>
  );
}

/* ── Status badges ────────────────────────────────────────── */

const ORDER_TONE: Record<OrderStatus, string> = {
  pending: "bg-white/10 text-white/75",
  paid: "bg-blue/25 text-[#8fb0ff]",
  packed: "bg-[#f5a524]/15 text-[#ffc266]",
  shipped: "bg-[#a78bfa]/15 text-[#c4b5fd]",
  delivered: "bg-lime/15 text-lime",
  cancelled: "bg-white/5 text-white/40 line-through",
  refunded: "bg-[#ff6b6b]/15 text-[#ff9a9a]",
};
export function OrderBadge({ status }: { status: OrderStatus }) {
  return <span className={clsx("inline-flex items-center rounded-[2px] px-2 py-0.5 text-[11px] font-semibold capitalize", ORDER_TONE[status])}>{status}</span>;
}

const BOOKING_TONE: Record<BookingStatus, string> = {
  requested: "bg-[#f5a524]/15 text-[#ffc266]",
  confirmed: "bg-blue/25 text-[#8fb0ff]",
  "in-progress": "bg-[#a78bfa]/15 text-[#c4b5fd]",
  completed: "bg-lime/15 text-lime",
  cancelled: "bg-white/5 text-white/40",
};
export function BookingBadge({ status }: { status: BookingStatus }) {
  return <span className={clsx("inline-flex items-center rounded-[2px] px-2 py-0.5 text-[11px] font-semibold capitalize", BOOKING_TONE[status])}>{status.replace("-", " ")}</span>;
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "lime" | "warn" | "danger" }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-[2px] px-2 py-0.5 text-[11px] font-semibold",
        tone === "neutral" && "bg-white/10 text-white/70",
        tone === "lime" && "bg-lime/15 text-lime",
        tone === "warn" && "bg-[#f5a524]/15 text-[#ffc266]",
        tone === "danger" && "bg-[#ff6b6b]/15 text-[#ff9a9a]"
      )}
    >
      {children}
    </span>
  );
}

/* ── Misc ─────────────────────────────────────────────────── */

/** Product image that also supports freshly uploaded data URLs. */
export function Thumb({ src, alt = "", size = 44, className }: { src?: string; alt?: string; size?: number; className?: string }) {
  const style = { width: size, height: Math.round(size * 1.25) };
  if (!src) return <span className={clsx("block shrink-0 bg-ink-700", className)} style={style} />;
  return (
    <span className={clsx("relative block shrink-0 overflow-hidden bg-black", className)} style={style}>
      {src.startsWith("data:") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      ) : (
        <Image src={src} alt={alt} fill sizes={`${size * 2}px`} className="object-cover" />
      )}
    </span>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <span aria-hidden className="h-10 w-10 rotate-45 border-2 border-white/15" />
      <p className="mt-2 font-display text-[14px] font-bold uppercase tracking-wider">{title}</p>
      {body && <p className="max-w-sm text-[13px] text-white/55">{body}</p>}
      {action}
    </div>
  );
}

export const th = "px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-white/45";
export const td = "px-4 py-3 align-middle";

export function relTime(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
export const fmtDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}) });

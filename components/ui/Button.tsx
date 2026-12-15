"use client";
import Link from "next/link";
import clsx from "clsx";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { gsap } from "gsap";
import { useReducedMotion } from "@/lib/hooks";

type Variant = "solid" | "outline" | "ghost";
type Size = "md" | "lg" | "sm";

interface Common {
  variant?: Variant;
  size?: Size;
  magnetic?: boolean;
  className?: string;
  children: ReactNode;
  icon?: ReactNode;
}

const sizes: Record<Size, string> = {
  sm: "h-10 px-5 text-[11px]",
  md: "h-12 px-7 text-[12px]",
  lg: "h-14 px-9 text-[13px] md:h-16 md:px-11",
};

function useMagnet(enabled: boolean) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const on = enabled && !reduced;
  const move = (e: React.PointerEvent) => {
    if (!on || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) * 0.22;
    const y = (e.clientY - (r.top + r.height / 2)) * 0.3;
    gsap.to(ref.current, { x, y, duration: 0.4, ease: "power3.out" });
  };
  const leave = () => {
    if (!ref.current) return;
    gsap.to(ref.current, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.45)" });
  };
  return { ref, onPointerMove: move, onPointerLeave: leave };
}

function Inner({ variant, children, icon }: { variant: Variant; children: ReactNode; icon?: ReactNode }) {
  return (
    <>
      {/* outline: 1px frame that respects the clipped corner */}
      {variant === "outline" && (
        <>
          <span aria-hidden className="absolute inset-0 cut-br bg-white/70 transition-colors duration-300 group-hover:bg-lime" />
          <span aria-hidden className="absolute inset-px cut-br bg-black" />
        </>
      )}
      {/* diagonal fill sweep */}
      <span
        aria-hidden
        className={clsx(
          "absolute inset-y-0 -left-[15%] w-[130%] origin-left -translate-x-[105%] skew-x-[-28deg] transition-transform duration-500 ease-out-expo group-hover:translate-x-0 group-focus-visible:translate-x-0",
          variant === "solid" ? "bg-white" : "bg-lime"
        )}
      />
      <span
        className={clsx(
          "relative z-10 flex items-center gap-3 transition-colors duration-300",
          variant === "solid" && "text-black",
          variant === "outline" && "text-white group-hover:text-black group-focus-visible:text-black",
          variant === "ghost" && "text-white group-hover:text-black"
        )}
      >
        {children}
        {icon}
      </span>
    </>
  );
}

const base =
  "group relative inline-flex select-none items-center justify-center overflow-hidden cut-br font-display font-bold uppercase tracking-[0.16em] whitespace-nowrap";

export function Button({
  variant = "solid",
  size = "md",
  magnetic = true,
  className,
  children,
  icon,
  ...rest
}: Common & Omit<ComponentProps<"button">, "children">) {
  const m = useMagnet(magnetic);
  return (
    <button
      ref={m.ref as React.Ref<HTMLButtonElement>}
      onPointerMove={m.onPointerMove}
      onPointerLeave={m.onPointerLeave}
      data-cursor="link"
      className={clsx(base, sizes[size], variant === "solid" && "bg-lime", className)}
      {...rest}
    >
      <Inner variant={variant} icon={icon}>
        {children}
      </Inner>
    </button>
  );
}

export function ButtonLink({
  variant = "solid",
  size = "md",
  magnetic = true,
  className,
  children,
  icon,
  href,
  ...rest
}: Common & Omit<ComponentProps<typeof Link>, "children" | "className">) {
  const m = useMagnet(magnetic);
  return (
    <Link
      ref={m.ref as React.Ref<HTMLAnchorElement>}
      href={href}
      onPointerMove={m.onPointerMove}
      onPointerLeave={m.onPointerLeave}
      data-cursor="link"
      className={clsx(base, sizes[size], variant === "solid" && "bg-lime", className)}
      {...rest}
    >
      <Inner variant={variant} icon={icon}>
        {children}
      </Inner>
    </Link>
  );
}

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 12" className={clsx("h-3 w-5", className)} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M0 6h18M13 1l5 5-5 5" />
    </svg>
  );
}

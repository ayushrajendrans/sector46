"use client";
import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import clsx from "clsx";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Subtle scroll parallax for images. Wrap an absolutely-filled <Image>. */
export function Parallax({ children, amount = 8, className }: { children: ReactNode; amount?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;
      gsap.fromTo(
        ref.current,
        { yPercent: -amount },
        { yPercent: amount, ease: "none", scrollTrigger: { trigger: ref.current!.parentElement, start: "top bottom", end: "bottom top", scrub: true } }
      );
    },
    { scope: ref }
  );
  return (
    <div ref={ref} className={clsx("absolute inset-x-0 will-change-transform", className)} style={{ top: `-${amount}%`, bottom: `-${amount}%` }}>
      {children}
    </div>
  );
}

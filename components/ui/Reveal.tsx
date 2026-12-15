"use client";
import { useRef, type ElementType, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import clsx from "clsx";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Masked word-by-word slide-up reveal when the text scrolls into view. */
export function RevealText({
  text,
  as: Tag = "h2",
  className,
  highlight,
  delay = 0,
  id,
}: {
  id?: string;
  text: string;
  as?: ElementType;
  className?: string;
  /** words (case-insensitive) to colour lime */
  highlight?: string[];
  delay?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(ref.current!.querySelectorAll(".w"), {
        yPercent: 110,
        duration: 1,
        ease: "expo.out",
        stagger: 0.05,
        delay,
        scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
      });
    },
    { scope: ref }
  );
  const hl = (highlight ?? []).map((h) => h.toLowerCase());
  return (
    <Tag ref={ref} id={id} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.06em] align-bottom">
          <span className={clsx("w inline-block will-change-transform", hl.includes(w.toLowerCase().replace(/[^a-z0-9-]/g, "")) && "text-lime")}>
            {w}
            {" "}
          </span>
        </span>
      ))}
    </Tag>
  );
}

/** Fade/slide children up when scrolled into view (targets direct [data-reveal] descendants, or the wrapper). */
export function Reveal({
  children,
  className,
  as: Tag = "div",
  y = 40,
  stagger = 0.08,
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  y?: number;
  stagger?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const items = ref.current!.querySelectorAll("[data-reveal]");
      gsap.from(items.length ? items : ref.current, {
        y,
        autoAlpha: 0,
        duration: 1,
        ease: "power3.out",
        stagger,
        scrollTrigger: { trigger: ref.current, start: "top 85%", once: true },
      });
    },
    { scope: ref }
  );
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}

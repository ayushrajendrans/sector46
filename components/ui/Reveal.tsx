"use client";
import { useRef, type ElementType, type ReactNode } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import clsx from "clsx";

gsap.registerPlugin(useGSAP);

/**
 * One-shot reveal driven by IntersectionObserver (cheaper than a ScrollTrigger per element:
 * no layout measuring on load/refresh).
 */
function whenVisible(el: Element, cb: () => void, margin = "0px 0px -12% 0px") {
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        io.disconnect();
        cb();
      }
    },
    { rootMargin: margin }
  );
  io.observe(el);
  return () => io.disconnect();
}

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
      const words = ref.current!.querySelectorAll(".w");
      gsap.set(words, { yPercent: 110 });
      return whenVisible(ref.current!, () => gsap.to(words, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.05, delay, clearProps: "transform" }));
    },
    { scope: ref }
  );
  const hl = (highlight ?? []).map((h) => h.toLowerCase());
  return (
    <Tag ref={ref} id={id} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.06em] align-bottom">
          <span className={clsx("w inline-block", hl.includes(w.toLowerCase().replace(/[^a-z0-9-]/g, "")) && "text-lime")}>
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
      const found = ref.current!.querySelectorAll("[data-reveal]");
      const items = found.length ? found : [ref.current!];
      gsap.set(items, { y, autoAlpha: 0 });
      return whenVisible(ref.current!, () => gsap.to(items, { y: 0, autoAlpha: 1, duration: 1, ease: "power3.out", stagger, clearProps: "transform" }));
    },
    { scope: ref }
  );
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}

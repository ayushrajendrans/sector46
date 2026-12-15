"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { S_POINTS } from "@/components/ui/SPattern";
import { markIntroDone } from "@/lib/intro";

/**
 * First-visit preloader: the angular S draws in, a 0→100 counter runs (tied to real load),
 * then lime/blue stripes wipe the screen open. Skipped on repeat visits in the session
 * (an inline script in <head> adds `no-preload` before paint) and with reduced motion.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (html.classList.contains("no-preload") || reduced) {
      setGone(true);
      markIntroDone();
      return;
    }
    try {
      sessionStorage.setItem("s46-preloaded", "1");
    } catch {}

    const el = root.current!;
    const q = gsap.utils.selector(el);
    const counter = { v: 0 };
    const num = q("[data-num]")[0] as HTMLElement;
    const loaded = new Promise<void>((res) => (document.readyState === "complete" ? res() : window.addEventListener("load", () => res(), { once: true })));
    const fonts = document.fonts?.ready ?? Promise.resolve();

    const tl = gsap.timeline();
    tl.fromTo(q("[data-s]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }, 0)
      .to(q("[data-s]"), { fillOpacity: 1, duration: 0.4, ease: "power1.out" }, 0.95)
      .fromTo(q("[data-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: "expo.out", stagger: 0.08 }, 0.7)
      .to(counter, { v: 82, duration: 0.9, ease: "power2.out", onUpdate: () => (num.textContent = String(Math.round(counter.v)).padStart(3, "0")) }, 0);

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      gsap
        .timeline({ onComplete: () => setGone(true) })
        .to(counter, { v: 100, duration: 0.35, ease: "power1.out", onUpdate: () => (num.textContent = String(Math.round(counter.v)).padStart(3, "0")) })
        .to(q("[data-content]"), { autoAlpha: 0, y: -20, duration: 0.35, ease: "power2.in" }, "+=0.1")
        .fromTo(q("[data-wipe]"), { xPercent: -110, autoAlpha: 1 }, { xPercent: 110, duration: 0.9, ease: "power4.inOut", stagger: 0.06 }, "<0.1")
        .to(q("[data-bg]"), { autoAlpha: 0, duration: 0.01 }, "<0.45")
        .add(() => markIntroDone(), "<0.1");
    };
    Promise.all([loaded, fonts, new Promise((r) => setTimeout(r, 1000))]).then(finish);
    const safety = setTimeout(finish, 4500);
    return () => {
      clearTimeout(safety);
      tl.kill();
    };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="s46-preloader pointer-events-none fixed inset-0 z-[100]" aria-hidden>
      <div data-bg className="absolute inset-0 bg-black" />
      <div data-content className="absolute inset-0 flex flex-col items-center justify-center">
        <svg viewBox="-20 -20 970 670" className="w-[min(46vw,220px)]">
          <polygon data-s points={S_POINTS} pathLength={1} fill="#fff" fillOpacity={0} stroke="#fff" strokeWidth={10} strokeDasharray="1" strokeDashoffset="1" />
        </svg>
        <div className="mt-6 flex w-[min(46vw,220px)] flex-col gap-1.5 -skew-x-[30deg]">
          <span data-bar className="block h-2 origin-left bg-lime" />
          <span data-bar className="block h-1 w-1/2 origin-left bg-blue" />
        </div>
        <p className="mt-10 font-display text-sm font-bold tracking-[0.4em] text-white/60">
          <span data-num className="inline-block w-[4ch] text-center tabular-nums text-white">000</span>
        </p>
      </div>
      <div className="absolute inset-0 overflow-hidden">
        <div data-wipe className="absolute -inset-y-10 left-[-30%] w-[160%] invisible skew-x-[-24deg] bg-lime" />
        <div data-wipe className="absolute -inset-y-10 left-[-30%] w-[160%] invisible skew-x-[-24deg] bg-blue" />
        <div data-wipe className="absolute -inset-y-10 left-[-30%] w-[160%] invisible skew-x-[-24deg] bg-black" />
      </div>
    </div>
  );
}

"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";

/**
 * Diagonal lime/blue stripe wipe between routes.
 * Intercepts same-origin link clicks → covers the screen → navigates → uncovers on the new route.
 */
export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const covering = useRef(false);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);

  const uncover = () => {
    const el = root.current;
    if (!el || !covering.current) return;
    covering.current = false;
    if (fallback.current) clearTimeout(fallback.current);
    gsap.to(el.querySelectorAll("[data-pt]"), {
      xPercent: 115,
      duration: 0.75,
      ease: "power4.inOut",
      stagger: { each: 0.06, from: "end" },
      onComplete: () => gsap.set(el, { visibility: "hidden" }),
    });
  };

  useEffect(() => {
    uncover();
     
  }, [pathname]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      if (a.closest("[data-dragged='true'], [data-no-transition]")) return; // carousel drag-release, opt-outs
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) return; // same page (query/hash change) → let Next handle it
      // capture phase: stop Next's <Link> handler so we can cover first, then navigate ourselves
      e.preventDefault();
      e.stopPropagation();
      window.dispatchEvent(new Event("s46:navigate"));
      const el = root.current!;
      covering.current = true;
      gsap.set(el, { visibility: "visible" });
      gsap.fromTo(
        el.querySelectorAll("[data-pt]"),
        { xPercent: -115 },
        {
          xPercent: 0,
          duration: 0.55,
          ease: "power4.inOut",
          stagger: 0.06,
          onComplete: () => {
            router.push(url.pathname + url.search + url.hash);
            fallback.current = setTimeout(uncover, 2500);
          },
        }
      );
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
     
  }, [router]);

  return (
    <div ref={root} aria-hidden className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" style={{ visibility: "hidden" }}>
      <div data-pt className="absolute -inset-y-10 left-[-30%] w-[160%] skew-x-[-24deg] bg-lime" />
      <div data-pt className="absolute -inset-y-10 left-[-30%] w-[160%] skew-x-[-24deg] bg-blue" />
      <div data-pt className="absolute -inset-y-10 left-[-30%] flex w-[160%] items-center justify-center skew-x-[-24deg] bg-black">
        <span className="skew-x-[24deg] font-display text-sm font-black tracking-[0.5em] text-white/55">SECTOR 46</span>
      </div>
    </div>
  );
}

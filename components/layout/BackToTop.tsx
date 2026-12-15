"use client";
import { useLenis } from "@/components/layout/SmoothScroll";

export function BackToTop() {
  const lenis = useLenis();
  return (
    <button
      type="button"
      onClick={() => (lenis ? lenis.scrollTo(0, { duration: 1.6 }) : window.scrollTo({ top: 0, behavior: "smooth" }))}
      className="label flex items-center gap-2 text-white transition-colors hover:text-lime"
    >
      Back to top <span aria-hidden>↑</span>
    </button>
  );
}

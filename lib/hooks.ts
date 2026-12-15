"use client";
import { useEffect, useState, useSyncExternalStore } from "react";

export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");

/** True after hydration — use to read persisted (localStorage) stores without mismatch. */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}

/** requestIdleCallback with a setTimeout fallback (Safari). Returns a cancel function. */
export function onIdle(cb: () => void, timeout = 500): () => void {
  const w = window as Window & typeof globalThis;
  if (typeof w.requestIdleCallback === "function") {
    const id = w.requestIdleCallback(cb, { timeout });
    return () => w.cancelIdleCallback(id);
  }
  const id = setTimeout(cb, Math.min(timeout, 200));
  return () => clearTimeout(id);
}

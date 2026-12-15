/** Coordinates the first-visit preloader with page intros (hero etc.). */
export const INTRO_EVENT = "s46:intro";

declare global {
  interface Window {
    __s46IntroDone?: boolean;
  }
}

export function onIntroDone(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  if (window.__s46IntroDone || document.documentElement.classList.contains("no-preload")) {
    cb();
    return () => {};
  }
  const h = () => cb();
  window.addEventListener(INTRO_EVENT, h, { once: true });
  return () => window.removeEventListener(INTRO_EVENT, h);
}

export function markIntroDone() {
  window.__s46IntroDone = true;
  window.dispatchEvent(new Event(INTRO_EVENT));
}

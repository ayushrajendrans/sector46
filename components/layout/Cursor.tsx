"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";

/**
 * Custom cursor: lime dot + ring.
 * - Ring grows over links/buttons (or anything with data-cursor="link")
 * - Shows a label over [data-cursor="drag"] (carousels, 3D viewers) or [data-cursor-label="…"]
 * Disabled on touch / coarse pointers and with prefers-reduced-motion.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [mode, setMode] = useState<"default" | "link" | "label">("default");
  const [hidden, setHidden] = useState(true);
  const [down, setDown] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    setEnabled(true);
    document.documentElement.classList.add("has-cursor");
    return () => document.documentElement.classList.remove("has-cursor");
  }, []);

  useEffect(() => {
    if (!enabled || !dot.current || !ring.current) return;
    gsap.set(dot.current, { xPercent: -50, yPercent: -50 });
    const dx = gsap.quickTo(dot.current, "x", { duration: 0.08, ease: "power3" });
    const dy = gsap.quickTo(dot.current, "y", { duration: 0.08, ease: "power3" });
    const rx = gsap.quickTo(ring.current, "x", { duration: 0.45, ease: "power3" });
    const ry = gsap.quickTo(ring.current, "y", { duration: 0.45, ease: "power3" });

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      setHidden(false);
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      const t = e.target as HTMLElement | null;
      const el = t?.closest<HTMLElement>("[data-cursor-label],[data-cursor],a,button,[role='button'],input,select,textarea,label");
      if (!el) { setMode("default"); setLabel(null); return; }
      const lbl = el.dataset.cursorLabel ?? (el.dataset.cursor === "drag" ? "DRAG" : null);
      if (lbl) { setMode("label"); setLabel(lbl); }
      else if (el.dataset.cursor === "none") { setMode("default"); setLabel(null); }
      else { setMode("link"); setLabel(null); }
    };
    const onLeave = () => setHidden(true);
    const onDown = () => setDown(true);
    const onUp = () => setDown(false);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [enabled]);

  if (!enabled) return null;

  const ringSize = mode === "label" ? 84 : mode === "link" ? 56 : 32;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[9999]" style={{ opacity: hidden ? 0 : 1, transition: "opacity .25s" }}>
      <div ref={ring} className="fixed left-0 top-0">
        <div
          className="flex items-center justify-center rounded-full border transition-[width,height,margin,background-color,border-color,transform] duration-300 ease-out-expo"
          style={{
            width: ringSize,
            height: ringSize,
            marginLeft: -ringSize / 2,
            marginTop: -ringSize / 2,
            transform: `scale(${down ? 0.85 : 1})`,
            borderColor: mode === "default" ? "rgba(255,255,255,.45)" : "#EFF952",
            backgroundColor: mode === "label" ? "#EFF952" : mode === "link" ? "rgba(239,249,82,.08)" : "transparent",
          }}
        >
          {label && <span className="label !text-[10px] !tracking-[0.2em] text-black">{label}</span>}
        </div>
      </div>
      <div
        ref={dot}
        className="fixed left-0 top-0 h-[6px] w-[6px] rounded-full bg-lime transition-opacity duration-200"
        style={{ opacity: mode === "label" ? 0 : 1 }}
      />
    </div>
  );
}

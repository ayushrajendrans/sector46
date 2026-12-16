"use client";
/**
 * Scroll-scrubbed image sequence on <canvas>.
 * - Preloads the first N frames immediately, lazy-loads the rest in idle batches
 * - Shows frame 1 + a loading bar until the first batch is ready
 * - Uses the mobile set below 768px
 * Pinning/scrub is owned by <Hero> (GSAP ScrollTrigger) and passed in via `progress`.
 */
import { useEffect, useRef, useState } from "react";
import { HERO_SEQUENCE, frameUrl } from "@/lib/config";
import type { ProgressRef } from "@/lib/heroProgress";
import { onIdle } from "@/lib/hooks";

export default function ScrollSequence({
  progress,
  active,
  mobile,
  reduced,
  onReady,
}: {
  progress: ProgressRef;
  active: boolean;
  mobile: boolean;
  reduced: boolean;
  onReady?: () => void;
  onTooSlow?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frames = useRef<(HTMLImageElement | null)[]>([]);
  const [loaded, setLoaded] = useState(0);
  const [ready, setReady] = useState(false);
  const cfg = mobile ? HERO_SEQUENCE.mobile : HERO_SEQUENCE.desktop;
  const firstBatch = Math.min(HERO_SEQUENCE.preload, cfg.count);
  const last = useRef(-1);
  const force = useRef(true);

  // load frames
  useEffect(() => {
    let cancelled = false;
    frames.current = new Array(cfg.count).fill(null);
    setLoaded(0);
    setReady(false);
    last.current = -1;

    const load = (i: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src = frameUrl(cfg.dir, i);
        const done = () => {
          if (cancelled) return resolve();
          frames.current[i] = img;
          setLoaded((n) => n + 1);
          force.current = true;
          resolve();
        };
        img.decode().then(done, () => resolve());
      });

    const idle = (cb: () => void) => onIdle(cb, 400);

    (async () => {
      await Promise.all(Array.from({ length: firstBatch }, (_, i) => load(i)));
      if (cancelled) return;
      setReady(true);
      onReady?.();
      if (reduced) return;
      let next = firstBatch;
      const batch = () => {
        if (cancelled || next >= cfg.count) return;
        const end = Math.min(cfg.count, next + 10);
        const jobs = [];
        for (; next < end; next++) jobs.push(load(next));
        Promise.all(jobs).then(() => idle(batch));
      };
      idle(batch);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.dir, cfg.count]);

  // size canvas to its box
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      force.current = true;
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  // draw loop
  useEffect(() => {
    if (!active && !force.current) return;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const c = canvasRef.current;
      if (!c || !c.width) return;
      const target = reduced ? 0 : Math.round(progress.value * (cfg.count - 1));
      if (target === last.current && !force.current) return;
      // nearest loaded frame (search backwards first so motion never jumps ahead)
      let idx = -1;
      for (let d = 0; d < cfg.count; d++) {
        if (frames.current[target - d]) { idx = target - d; break; }
        if (frames.current[target + d]) { idx = target + d; break; }
      }
      if (idx < 0) return;
      const img = frames.current[idx]!;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const s = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
      last.current = target;
      force.current = false;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active, reduced, cfg.count, progress]);

  const pct = Math.min(1, loaded / firstBatch);
  return (
    <div className="absolute inset-0">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10 transition-opacity duration-700"
        style={{ opacity: ready ? 0 : 1 }}
        role="progressbar"
        aria-label="Loading hero"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct * 100)}
      >
        <div className="h-full origin-left bg-lime transition-transform duration-300" style={{ transform: `scaleX(${pct})` }} />
      </div>
    </div>
  );
}

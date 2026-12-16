"use client";
/**
 * Scroll-scrubbed image sequence on <canvas>.
 * - Frames are decoded ONCE into ImageBitmaps sized to the screen, so scrolling never triggers
 *   image decoding (the main cause of jank with plain <img> sequences on phones).
 * - Neighbouring frames are cross-faded, so ~50 frames scrub as smoothly as 100+.
 * - First N frames load immediately, the rest in idle batches. Mobile set below 768px.
 * Pinning/scrub is owned by <Hero> (GSAP ScrollTrigger) and passed in via `progress`.
 */
import { useEffect, useRef, useState } from "react";
import { HERO_SEQUENCE, frameUrl } from "@/lib/config";
import type { ProgressRef } from "@/lib/heroProgress";
import { onIdle } from "@/lib/hooks";

type Frame = ImageBitmap | HTMLImageElement;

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
  const frames = useRef<(Frame | null)[]>([]);
  const [loaded, setLoaded] = useState(0);
  const [ready, setReady] = useState(false);
  const cfg = mobile ? HERO_SEQUENCE.mobile : HERO_SEQUENCE.desktop;
  const firstBatch = Math.min(HERO_SEQUENCE.preload, cfg.count);
  const last = useRef(-1);
  const force = useRef(true);
  const maxDpr = mobile ? 1.25 : 2;

  // load + decode frames
  useEffect(() => {
    let cancelled = false;
    frames.current = new Array(cfg.count).fill(null);
    setLoaded(0);
    setReady(false);
    last.current = -1;

    // bitmap size: just enough to cover the screen at the capped pixel ratio
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const s = Math.min(1, Math.max((window.innerWidth * dpr) / cfg.width, (window.innerHeight * dpr) / cfg.height));
    const bw = Math.round(cfg.width * s);
    const bh = Math.round(cfg.height * s);

    const load = (i: number) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.src = frameUrl(cfg.dir, i);
        img
          .decode()
          .then(async () => {
            let f: Frame = img;
            if ("createImageBitmap" in window) {
              try {
                f = await createImageBitmap(img, { resizeWidth: bw, resizeHeight: bh, resizeQuality: "medium" });
              } catch {
                f = img;
              }
            }
            if (cancelled) {
              if ("close" in f) f.close();
              return resolve();
            }
            frames.current[i] = f;
            if (i < firstBatch) setLoaded((n) => n + 1);
            force.current = true;
            resolve();
          })
          .catch(() => resolve());
      });

    (async () => {
      await Promise.all(Array.from({ length: firstBatch }, (_, i) => load(i)));
      if (cancelled) return;
      setReady(true);
      onReady?.();
      if (reduced) return;
      let next = firstBatch;
      const batch = () => {
        if (cancelled || next >= cfg.count) return;
        const end = Math.min(cfg.count, next + 6);
        const jobs = [];
        for (; next < end; next++) jobs.push(load(next));
        Promise.all(jobs).then(() => onIdle(batch, 300));
      };
      onIdle(batch, 300);
    })();
    return () => {
      cancelled = true;
      frames.current.forEach((f) => f && "close" in f && f.close());
      frames.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cfg.dir, cfg.count]);

  // size canvas to its box
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ro = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      force.current = true;
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, [maxDpr]);

  // draw loop — only paints when the scroll position actually changed
  useEffect(() => {
    if (!active && !force.current) return;
    const c = canvasRef.current;
    const ctx = c?.getContext("2d", { alpha: false });
    if (!c || !ctx) return;
    let raf = 0;

    const nearest = (i: number) => {
      for (let d = 0; d < cfg.count; d++) {
        if (frames.current[i - d]) return i - d;
        if (frames.current[i + d]) return i + d;
      }
      return -1;
    };
    const blit = (f: Frame) => {
      const w0 = f.width;
      const h0 = f.height;
      const s = Math.max(c.width / w0, c.height / h0);
      const w = w0 * s;
      const h = h0 * s;
      ctx.drawImage(f, (c.width - w) / 2, (c.height - h) / 2, w, h);
    };

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!c.width) return;
      const pos = reduced ? 0 : progress.value * (cfg.count - 1);
      const key = Math.round(pos * 50); // ~2% of a frame
      if (key === last.current && !force.current) return;
      const a = nearest(Math.floor(pos));
      if (a < 0) return;
      ctx.globalAlpha = 1;
      blit(frames.current[a]!);
      // cross-fade into the next frame for in-between scroll positions
      const t = pos - Math.floor(pos);
      const b = Math.floor(pos) + 1;
      if (a === Math.floor(pos) && t > 0.02 && frames.current[b]) {
        ctx.globalAlpha = t;
        blit(frames.current[b]!);
        ctx.globalAlpha = 1;
      }
      last.current = key;
      force.current = false;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [active, reduced, cfg.count, progress]);

  const pct = Math.min(1, loaded / firstBatch);
  return (
    <div className="absolute inset-0">
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full ${mobile && !reduced ? "animate-[heroBreath_10s_ease-in-out_infinite]" : ""}`}
        aria-hidden
      />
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

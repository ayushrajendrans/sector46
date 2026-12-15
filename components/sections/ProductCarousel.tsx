"use client";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { RevealText } from "@/components/ui/Reveal";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";

type Tab = { key: string; label: string; products: Product[] };

/** Horizontal product rail: mouse drag-to-scroll with momentum, touch swipe, arrows, progress. */
export function ProductCarousel({ tabs }: { tabs: Tab[] }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const drag = useRef({ down: false, x: 0, left: 0, v: 0, last: 0, moved: false, raf: 0 });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: 0 });
    const onScroll = () => setProgress(el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth));
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [active]);

  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !track.current) return;
    const d = drag.current;
    cancelAnimationFrame(d.raf);
    d.down = true;
    d.moved = false;
    track.current.dataset.dragged = "";
    d.x = e.clientX;
    d.left = track.current.scrollLeft;
    d.last = e.clientX;
    d.v = 0;
    track.current.style.scrollSnapType = "none";
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down || !track.current) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4 && !d.moved) {
      d.moved = true;
      track.current.dataset.dragged = "true";
    }
    track.current.scrollLeft = d.left - dx;
    d.v = e.clientX - d.last;
    d.last = e.clientX;
  };
  const onUp = () => {
    const d = drag.current;
    if (!d.down || !track.current) return;
    d.down = false;
    const el = track.current;
    let v = -d.v * 1.6;
    const glide = () => {
      el.scrollLeft += v;
      v *= 0.93;
      if (Math.abs(v) > 0.5) d.raf = requestAnimationFrame(glide);
      else el.style.scrollSnapType = "";
    };
    d.raf = requestAnimationFrame(glide);
  };
  // swallow the click that ends a drag so cards don't navigate
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
    drag.current.moved = false;
    if (track.current) track.current.dataset.dragged = "";
  };
  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? 300) + 16) * 2, behavior: "smooth" });
  };

  return (
    <section className="relative py-24 md:py-36" aria-labelledby="rail-title">
      <div className="container-x mb-10 flex flex-col gap-8 md:mb-14 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <SectionLabel sub="Fresh in the garage this month">The drop</SectionLabel>
          <RevealText id="rail-title" text="Built for performance" highlight={["performance"]} className="h2 mt-6" />
        </div>
        <div className="flex items-center justify-between gap-6">
          <div role="tablist" aria-label="Product lists" className="flex gap-1 bg-ink-800 p-1">
            {tabs.map((t, i) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={i === active}
                aria-controls="rail-panel"
                onClick={() => setActive(i)}
                className={clsx(
                  "cut-br px-4 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.16em] transition-colors [--cut:8px]",
                  i === active ? "bg-lime text-black" : "text-white/60 hover:text-white"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="hidden gap-2 md:flex">
            {([-1, 1] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => step(d)}
                aria-label={d < 0 ? "Previous products" : "Next products"}
                className="cut-br flex h-11 w-11 items-center justify-center border border-line bg-ink-800 text-white transition-colors hover:bg-lime hover:text-black [--cut:8px]"
              >
                <ArrowIcon className={d < 0 ? "rotate-180" : ""} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        id="rail-panel"
        role="tabpanel"
        ref={track}
        data-cursor="drag"
        data-lenis-prevent-wheel=""
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        onClickCapture={onClickCapture}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ paddingInline: "var(--gutter)", scrollPaddingInline: "var(--gutter)" }}
      >
        {tabs[active].products.map((p) => (
          <div key={p.id} data-card className="w-[72vw] shrink-0 snap-start select-none sm:w-[44vw] md:w-[30vw] lg:w-[23vw] 2xl:w-[19vw]">
            <ProductCard product={p} />
          </div>
        ))}
        <div className="flex w-[60vw] shrink-0 snap-start items-center justify-center sm:w-[34vw] md:w-[22vw]">
          <ButtonLink href="/shop" variant="outline" icon={<ArrowIcon />}>View all</ButtonLink>
        </div>
      </div>

      <div className="container-x mt-8">
        <div className="relative h-[2px] bg-white/10" aria-hidden>
          <div className="absolute inset-y-0 left-0 bg-lime transition-[width] duration-150" style={{ width: `${Math.max(8, progress * 100)}%` }} />
        </div>
      </div>
    </section>
  );
}

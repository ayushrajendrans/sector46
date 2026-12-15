"use client";
import Image from "next/image";
import { useRef, useState } from "react";

/** Drag / keyboard before-after comparison. */
export function BeforeAfter({ before, after, alt, beforeClass = "", label = ["Before", "After"] }: { before: string; after: string; alt: string; beforeClass?: string; label?: [string, string] }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const move = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <div
      ref={box}
      data-cursor-label="DRAG"
      className="cut-tl-br relative aspect-[16/10] touch-pan-y select-none overflow-hidden bg-ink-800 [--cut:30px]"
      onPointerDown={(e) => {
        drag.current = true;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        move(e.clientX);
      }}
      onPointerMove={(e) => drag.current && move(e.clientX)}
      onPointerUp={() => (drag.current = false)}
      onPointerCancel={() => (drag.current = false)}
    >
      <Image src={after} alt={`${alt} — after`} fill sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" draggable={false} />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Image src={before} alt={`${alt} — before`} fill sizes="(max-width: 1024px) 100vw, 60vw" className={`object-cover ${beforeClass}`} draggable={false} />
      </div>
      <span className="label absolute left-4 top-4 bg-black/70 px-2 py-1">{label[0]}</span>
      <span className="label absolute right-4 top-4 bg-lime px-2 py-1 text-black">{label[1]}</span>
      <div className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-lime" style={{ left: `${pos}%` }}>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(pos)}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Before and after comparison"
          className="absolute inset-0 h-full w-8 -translate-x-1/2 opacity-0"
        />
        <span aria-hidden className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center bg-lime text-black">
          <span className="-rotate-45 font-display text-[11px] font-black">◂▸</span>
        </span>
      </div>
    </div>
  );
}

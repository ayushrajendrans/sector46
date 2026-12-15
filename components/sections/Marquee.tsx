const WORDS = ["Racing DNA", "Road-born passion", "Speed redefined", "Built for performance", "Where innovation meets asphalt", "Next generation"];

function Row({ reverse, className }: { reverse?: boolean; className?: string }) {
  const items = [...WORDS, ...WORDS];
  return (
    <div className={`flex w-max ${className}`} style={{ animation: `${reverse ? "marquee-rev" : "marquee"} 38s linear infinite` }}>
      {[0, 1].map((k) => (
        <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
          {items.map((w, i) => (
            <span key={i} className="flex items-center whitespace-nowrap">
              <span className="px-6 font-display font-black uppercase md:px-10">{w}</span>
              <span className="text-[0.6em]">✦</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Slanted lime band with scrolling brand phrases (+ a thin blue counter-band). */
export function Marquee() {
  return (
    <section aria-label="Sector 46 — Racing DNA" className="relative z-10 -my-6 overflow-hidden py-10 md:-my-8 md:py-14">
      <div className="relative -rotate-[2.2deg] scale-x-[1.04]">
        <div className="bg-lime py-3.5 text-[clamp(1.1rem,2.2vw,2rem)] text-black md:py-5">
          <Row />
        </div>
        <div className="bg-blue py-1.5 text-[11px] tracking-[0.3em] text-white md:text-[12px]">
          <Row reverse className="[&_span]:!font-semibold" />
        </div>
      </div>
    </section>
  );
}

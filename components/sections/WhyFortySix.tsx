"use client";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SPattern } from "@/components/ui/SPattern";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { RevealText, Reveal } from "@/components/ui/Reveal";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const PILLARS = [
  { k: "S", t: "Speed · Strength · Superbike", d: "Sharp, angular lines — the letter that frames everything we build." },
  { k: "46", t: "The number", d: "A tribute to Valentino Rossi: racing heritage, passion and the spirit of a true rider." },
  { k: "//", t: "Speed stripes", d: "Lime and blue, straight from the most famous livery in MotoGP. Motion, speed, racing DNA." },
];

export function WhyFortySix() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q("[data-n4]"), { yPercent: 18 }, { yPercent: -18, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.fromTo(q("[data-n6]"), { yPercent: -10 }, { yPercent: 26, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
      gsap.fromTo(q("[data-pattern]"), { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative overflow-hidden py-24 md:py-40" aria-labelledby="why46-title">
      <div data-pattern className="absolute -inset-y-16 inset-x-0">
        <SPattern opacity={0.07} scale={0.1} />
      </div>
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black via-transparent to-black" />

      {/* giant outlined numerals */}
      <div aria-hidden className="pointer-events-none absolute right-[-4vw] top-1/2 flex -translate-y-1/2 select-none font-display font-black leading-[0.8] tracking-[-0.06em] max-md:right-[-14vw] max-md:top-[18%] max-md:opacity-50">
        <span data-n4 className="text-outline text-[clamp(14rem,40vw,44rem)]">4</span>
        <span data-n6 className="text-outline-lime text-[clamp(14rem,40vw,44rem)]">6</span>
      </div>

      <div className="container-x relative">
        <div className="max-w-2xl">
          <SectionLabel sub="The story behind the badge">Why 46</SectionLabel>
          <RevealText id="why46-title" text="Racing heritage. Road-born passion." highlight={["road-born"]} className="h2 mt-6" />
          <Reveal>
            <p data-reveal className="mt-6 text-white/70 md:text-[17px]">
              Every rider remembers the yellow-and-blue blur of number 46. SECTOR 46 is our tribute to that spirit: a dedicated zone for performance machines, where every service, every part and every piece of gear is chosen the way a racer chooses a line.
            </p>
            <div data-reveal className="mt-14 inline-block">
              <Logo variant="mark" height={56} />
            </div>
          </Reveal>
        </div>

        <Reveal className="mt-16 grid grid-cols-1 gap-px bg-line md:mt-24 md:grid-cols-3">
          {PILLARS.map((p) => (
            <div key={p.k} data-reveal className="bg-black p-7 md:p-9">
              <p className="font-display text-5xl font-black text-lime">{p.k}</p>
              <h3 className="h3 mt-6 !text-lg">{p.t}</h3>
              <p className="mt-3 text-[14px] text-white/65">{p.d}</p>
            </div>
          ))}
        </Reveal>

        <div className="mt-12">
          <ButtonLink href="/about" variant="outline" icon={<ArrowIcon />}>Our story</ButtonLink>
        </div>
      </div>
    </section>
  );
}

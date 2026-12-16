"use client";
import Image from "next/image";
import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { Service } from "@/lib/types";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { formatINR } from "@/lib/format";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** "The Garage" — pinned on desktop: 4 service cards slide in as you scroll over a dark engine photo. */
export function GarageTeaser({ services }: { services: Service[] }) {
  const root = useRef<HTMLElement>(null);
  const counter = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px)", () => {
        const cards = q("[data-card]");
        gsap.set(cards, { yPercent: 120, autoAlpha: 0, rotate: 2 });
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: () => `+=${window.innerHeight * 2.2}`,
            pin: true,
            scrub: 0.6,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const el = counter.current;
              if (!el) return;
              const idx = Math.min(cards.length, Math.max(1, Math.ceil(self.progress * cards.length * 1.12)));
              el.textContent = String(idx).padStart(2, "0");
            },
          },
        });
        tl.to(q("[data-bg]"), { scale: 1.12, ease: "none", duration: cards.length }, 0);
        cards.forEach((c, i) => {
          tl.to(c, { yPercent: 0, autoAlpha: 1, rotate: 0, ease: "power3.out", duration: 0.8 }, i * 0.85);
        });
        tl.to({}, { duration: 0.6 });
      });

      mm.add("(max-width: 1023px)", () => {
        const io = new IntersectionObserver(
          (entries) =>
            entries.forEach((e) => {
              if (!e.isIntersecting) return;
              io.unobserve(e.target);
              gsap.to(e.target, { y: 0, autoAlpha: 1, duration: 0.9, ease: "power3.out" });
            }),
          { rootMargin: "0px 0px -10% 0px" }
        );
        q("[data-card]").forEach((c) => {
          gsap.set(c, { y: 60, autoAlpha: 0 });
          io.observe(c);
        });
        return () => io.disconnect();
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} className="relative overflow-hidden lg:h-[100svh]" aria-labelledby="garage-title">
      <div data-bg className="absolute inset-0">
        <Image src="/media/photos/engine-chrome.webp" alt="" fill sizes="100vw" className="object-cover grayscale" />
      </div>
      <div aria-hidden className="absolute inset-0 bg-black/75" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/20" />

      <div className="container-x relative grid h-full grid-cols-1 gap-12 py-24 lg:grid-cols-12 lg:items-center lg:py-0" style={{ paddingTop: "max(6rem, var(--header-h))" }}>
        <div className="lg:col-span-5">
          <SectionLabel sub="Specialist servicing · Thiruvananthapuram">The Garage</SectionLabel>
          <h2 id="garage-title" className="h2 mt-6">
            Precision work for <span className="text-lime">high-performance</span> machines
          </h2>
          <p className="mt-6 max-w-md text-white/70">
            Superbikes, premium twins and classics. Factory-level tools, torque-spec&apos;d hardware and riders who actually ride what they fix.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <ButtonLink href="/services" size="lg" icon={<ArrowIcon />}>Explore services</ButtonLink>
            <p className="font-display text-sm text-white/50">
              <span ref={counter} className="text-3xl font-black text-lime">01</span>
              <span className="mx-1">/</span>
              {String(services.length).padStart(2, "0")}
            </p>
          </div>
        </div>

        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {services.map((s, i) => (
            <li key={s.slug} data-card className="cut-br group relative overflow-hidden border border-line bg-black/80 p-6 md:bg-black/60 md:backdrop-blur-md [--cut:22px] md:p-7">
              <span aria-hidden className="absolute -right-2 -top-4 font-display text-[110px] font-black leading-none text-white/[0.04]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="label text-lime">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="h3 mt-4">{s.name}</h3>
              <p className="mt-1 text-[13px] text-white/50">{s.tagline}</p>
              <p className="mt-4 text-[14px] leading-relaxed text-white/75">{s.description}</p>
              <div className="mt-6 flex items-center justify-between border-t border-line pt-4 font-display text-[12px]">
                <span className="text-white/50">From <span className="text-[15px] font-bold text-white">{formatINR(s.from)}</span></span>
                <span className="text-white/50">{s.duration}</span>
              </div>
              <span aria-hidden className="absolute bottom-0 left-0 h-[3px] w-full origin-left scale-x-0 bg-lime transition-transform duration-500 ease-out-expo group-hover:scale-x-100" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

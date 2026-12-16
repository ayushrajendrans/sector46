"use client";
import dynamic from "next/dynamic";
import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import clsx from "clsx";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { SplitChars } from "@/components/ui/SplitChars";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Logo } from "@/components/ui/Logo";
import { ChainLinkIcon } from "@/components/ui/Icons";
import { HERO_MODE, HERO_SCROLL_LENGTH } from "@/lib/config";
import { createProgress } from "@/lib/heroProgress";
import { onIdle, useMediaQuery, useReducedMotion } from "@/lib/hooks";
import { onIntroDone } from "@/lib/intro";
import { isSoftwareGL } from "@/lib/gpu";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// 3D / canvas never block first paint: client-only, loaded after hydration
const ChainCanvas = dynamic(() => import("@/components/three/ChainScene"), { ssr: false });
const ScrollSequence = dynamic(() => import("@/components/three/ScrollSequence"), { ssr: false });

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const progress = useRef(createProgress()).current;
  if (typeof window !== "undefined" && (window as Window & { __heroCapture?: boolean }).__heroCapture)
    (window as Window & { __heroProgress?: typeof progress }).__heroProgress = progress;
  const mobile = useMediaQuery("(max-width: 767px)");
  const reduced = useReducedMotion();
  const [active, setActive] = useState(true);
  const [mount3d, setMount3d] = useState(false);
  const [ready, setReady] = useState(false);

  // mount the heavy layer after first paint / idle
  useEffect(() => {
    return onIdle(() => {
      const low = HERO_MODE === "realtime" && !window.matchMedia("(max-width: 767px)").matches && isSoftwareGL();
      // no GPU → keep the pre-rendered poster, skip WebGL entirely
      if (!low) setMount3d(true);
    }, 900);
  }, []);

  // pause rendering when the hero is off-screen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (reduced) {
        gsap.set(q(".char, [data-hero-fade]"), { clearProps: "all" });
        return;
      }

      // ── Intro: speed-stripe sweep → letter-by-letter headline → sub + CTAs
      const intro = gsap.timeline({ delay: 0.15, paused: true });
      intro
        .fromTo(
          q("[data-sweep]"),
          { x: () => -window.innerWidth * 0.9, autoAlpha: 1 },
          { x: () => window.innerWidth * 1.5, duration: 1.15, ease: "power3.inOut", stagger: 0.08 }
        )
        .set(q("[data-sweep]"), { autoAlpha: 0 })
        .from(q("[data-label]"), { autoAlpha: 0, x: -16, duration: 0.6, ease: "power3.out" }, 0.55)
        .from(q(".char"), { yPercent: 115, rotate: 6, duration: 0.9, ease: "expo.out", stagger: 0.022 }, 0.6)
        .from(q("[data-hero-fade]"), { autoAlpha: 0, y: 24, duration: 0.8, ease: "power3.out", stagger: 0.1 }, 0.45)
        .from(q("[data-stripes]"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.9, ease: "expo.out", stagger: 0.08 }, 0.9);

      const offIntro = onIntroDone(() => intro.play());

      // ── Scroll: pin + scrub (drives the 3D / sequence through `progress`)
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current,
          // CSS-sticky "pin": the section is tall from first paint, so nothing shifts when JS loads
          start: "top top",
          end: "bottom bottom",
          scrub: 0.6,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            progress.value = self.progress;
          },
        },
      });
      tl.to(q("[data-content]"), { yPercent: -18, autoAlpha: 0, duration: 0.28 }, 0)
        .to(q("[data-scroll-cue]"), { autoAlpha: 0, duration: 0.06 }, 0)
        .to(q("[data-shade]"), { autoAlpha: 0, duration: 0.3 }, 0.05)
        .to(q("[data-stripes]"), { xPercent: 60, autoAlpha: 0, duration: 0.3 }, 0)
        .fromTo(q("[data-midline]"), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.3)
        .to(q("[data-midline]"), { autoAlpha: 0, y: -30, duration: 0.12 }, 0.56)
        .fromTo(q("[data-end]"), { autoAlpha: 0, scale: 0.86 }, { autoAlpha: 1, scale: 1, duration: 0.2, ease: "power2.out" }, 0.76)
        .to({}, { duration: 0.04 }, 0.96);
      return () => offIntro();
    },
    { scope: root, dependencies: [reduced] }
  );

  // Phones play the pre-rendered frame sequence (smooth on any phone); larger screens render live 3D.
  const capture = typeof window !== "undefined" && !!(window as Window & { __heroCapture?: boolean }).__heroCapture;
  const phoneSequence = mobile && !capture;
  const Layer = HERO_MODE === "sequence" || phoneSequence ? ScrollSequence : ChainCanvas;

  return (
    <section
      ref={root}
      aria-label="Sector 46 — Master the machine, rule the roads"
      className="relative h-[var(--hero-h)] bg-black motion-reduce:h-[100svh]"
      style={{ "--hero-h": `${(1 + HERO_SCROLL_LENGTH) * 100}svh` } as React.CSSProperties}
    >
      <div className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden">
      {/* Poster: a pre-rendered frame of the chain — paints instantly, stays when there's no GPU */}
      <HeroPoster hidden={ready} />

      {/* 3D / sequence layer */}
      <div className={clsx("absolute inset-0 transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}>
        {mount3d && (
          <Layer
            progress={progress}
            active={active}
            mobile={mobile}
            reduced={reduced}
            onReady={() => setReady(true)}
            onTooSlow={() => {
              setReady(false);
              setTimeout(() => setMount3d(false), 1000);
            }}
          />
        )}
      </div>

      {/* legibility gradients */}
      <div data-shade aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/85 via-black/30 to-transparent max-md:bg-gradient-to-t max-md:from-black max-md:via-black/60 max-md:to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black to-transparent" />

      {/* load sweep: lime + blue speed stripes across the screen */}
      {!reduced && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div data-sweep className="absolute inset-y-[-20%] left-0 w-[46vw] invisible skew-x-[-28deg] bg-lime" />
          <div data-sweep className="absolute inset-y-[-20%] left-0 w-[14vw] invisible skew-x-[-28deg] bg-blue" />
        </div>
      )}

      {/* Resting stripes (right edge) */}
      <div aria-hidden className="pointer-events-none absolute bottom-0 right-[6%] z-10 flex h-[46%] gap-2 skew-x-[-28deg] max-md:hidden">
        <span data-stripes className="block w-3 bg-lime" />
        <span data-stripes className="block w-1.5 bg-blue" />
      </div>

      {/* Hero copy */}
      <div data-content className="relative z-10 flex h-full items-end md:items-center" style={{ paddingTop: "var(--header-h)" }}>
        <div className="container-x pb-[16svh] md:pb-0 md:pt-[6vh]">
          <div data-label>
            <SectionLabel className="mb-7" sub="Premium performance garage · Thiruvananthapuram">Racing DNA</SectionLabel>
          </div>
          <h1 className="h1 max-w-[16ch] text-[clamp(2.25rem,5.7vw,7.5rem)]" aria-label="Master the machine, rule the roads">
            <SplitChars text="MASTER THE MACHINE" />
            <SplitChars text="RULE THE ROADS" className="text-lime" />
          </h1>
          <p data-hero-fade className="body mt-7 max-w-md text-white/75 md:mt-9">
            Premium riding gear, performance parts and specialist servicing for high-performance motorcycles.
          </p>
          <div data-hero-fade className="mt-8 flex flex-wrap gap-3 md:mt-10">
            <ButtonLink href="/shop" size="lg" icon={<ArrowIcon />}>Shop Now</ButtonLink>
            <ButtonLink href="/services#book" size="lg" variant="outline">Book a Service</ButtonLink>
          </div>
        </div>
      </div>

      {/* Mid-scroll line */}
      <div data-midline aria-hidden className="pointer-events-none invisible absolute inset-x-0 bottom-[12%] z-10 opacity-0">
        <div className="container-x flex items-end justify-between gap-6">
          <p className="h2 max-w-[14ch]">
            Racing DNA. <span className="whitespace-nowrap text-lime">Road-born</span> passion.
          </p>
          <p className="label hidden text-mute md:block">Precision · Performance · Exclusivity</p>
        </div>
      </div>

      {/* End state: the wordmark (clear space respected: nothing within 1× S height) */}
      <div data-end className="pointer-events-none invisible absolute inset-0 z-10 flex flex-col items-center justify-start pt-[calc(var(--header-h)+6vh)] opacity-0 md:pt-[calc(var(--header-h)+4vh)]">
        <div className="p-[3vh]">
          <Logo variant="full" height={mobile ? 150 : 220} />
        </div>
        <p className="label mt-2 text-white/70">Speed redefined</p>
      </div>

      {/* Scroll cue */}
      <div data-scroll-cue className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-white/70">
        <ChainLinkIcon width={14} height={24} className="animate-[chainbob_1.8s_ease-in-out_infinite] text-lime" />
        <span className="label !text-[10px]">Scroll</span>
      </div>
      </div>
    </section>
  );
}

function HeroPoster({ hidden }: { hidden: boolean }) {
  const common = { alt: "", sizes: "100vw", priority: true, quality: 70 } as const;
  const { props: desk } = getImageProps({ ...common, src: "/media/hero-poster-desktop.webp", width: 1921, height: 1201 });
  const { props: mob } = getImageProps({ ...common, src: "/media/hero-poster-mobile.webp", width: 780, height: 1688 });
  return (
    <picture className={clsx("absolute inset-0 transition-opacity duration-1000", hidden ? "opacity-0" : "opacity-100")}>
      <source media="(max-width: 767px)" srcSet={mob.srcSet} sizes="100vw" />
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <img {...desk} className="h-full w-full object-cover" />
    </picture>
  );
}

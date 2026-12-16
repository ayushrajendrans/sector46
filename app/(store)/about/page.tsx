import type { Metadata } from "next";
import Image from "next/image";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Parallax } from "@/components/ui/Parallax";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal, RevealText } from "@/components/ui/Reveal";
import { SPattern } from "@/components/ui/SPattern";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "About — the story behind SECTOR 46",
  description: "SECTOR 46 is a premium performance motorcycle garage in Thiruvananthapuram, built around precision, performance and exclusivity. The 46 is a tribute to Valentino Rossi.",
  alternates: { canonical: "/about" },
};

const STATS = [
  { n: "46", l: "Point inspection on every service" },
  { n: "18+", l: "Premium brands, all genuine" },
  { n: "5", l: "Service bays · Thiruvananthapuram" },
  { n: "1", l: "Obsession: the machine" },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative flex min-h-[92svh] items-end overflow-hidden pb-16 md:pb-24" style={{ paddingTop: "var(--header-h)" }}>
        <Parallax amount={10}>
          <Image src="/media/photos/rider-smoke.webp" alt="" fill priority sizes="100vw" className="object-cover object-[30%_50%] grayscale" />
        </Parallax>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/20" />
        <div className="container-x relative">
          <SectionLabel sub="Est. Thiruvananthapuram, Kerala">About Sector 46</SectionLabel>
          <RevealText as="h1" text="More than a workshop" highlight={["workshop"]} className="h1 mt-6 max-w-[12ch] !text-[clamp(2.8rem,8vw,8.75rem)]" />
          <p className="mt-6 max-w-xl text-white/75 md:text-[17px]">
            A premium performance motorcycle garage dedicated to high-performance bikes — and a destination for riders who expect exceptional craftsmanship.
          </p>
        </div>
      </section>

      <section className="container-x py-24 md:py-32">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <SectionLabel sub="Precision · performance · exclusivity">Our story</SectionLabel>
          </div>
          <Reveal className="space-y-6 text-white/75 md:col-span-7 md:text-[17px]">
            <p data-reveal className="text-2xl leading-snug text-white md:text-3xl">
              SECTOR 46 exists because high-performance motorcycles deserve <span className="text-lime">specialists</span>, not generalists.
            </p>
            <p data-reveal>
              We offer specialist servicing, diagnostics, performance upgrades and restoration — alongside premium accessories, riding gear and apparel. Every bike that rolls in is treated like it&apos;s heading to the grid.
            </p>
            <p data-reveal>
              The name is a promise: a dedicated zone for performance machines. The number is a tribute — to the rider who made a generation fall in love with racing.
            </p>
          </Reveal>
        </div>

        <Reveal className="mt-20 grid grid-cols-2 gap-px bg-line md:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.l} data-reveal className="bg-black p-6 md:p-8">
              <p className="font-display text-5xl font-black text-lime md:text-6xl">{s.n}</p>
              <p className="mt-3 text-[14px] text-white/60">{s.l}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* racing DNA — the 46 tribute */}
      <section className="relative overflow-hidden border-y border-line bg-ink-900" aria-labelledby="dna-title">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="relative min-h-[70svh] overflow-hidden lg:min-h-[88svh]">
            <Parallax amount={8}>
              <Image src="/media/photos/superbike-lime.webp" alt="Superbike in racing yellow" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            </Parallax>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-ink-900" />
            <span aria-hidden className="text-outline pointer-events-none absolute -bottom-[0.12em] left-4 select-none font-display text-[clamp(9rem,30vw,22rem)] font-black leading-none opacity-70">46</span>
          </div>
          <div className="relative flex items-center px-5 py-20 sm:px-10 lg:px-16 lg:py-24">
            <SPattern opacity={0.04} scale={0.08} />
            <div className="relative max-w-xl">
              <SectionHeading id="dna-title" label="Racing DNA" sub="Why 46" title="Born from the yellow 46" highlight={["46"]} />
              <Reveal className="-mt-4 space-y-5 text-white/75 md:text-[17px]">
                <p data-reveal className="text-xl leading-snug text-white md:text-2xl">
                  Our number is a salute to <span className="text-lime">Valentino Rossi</span> — nine world titles, and the rider who made a generation fall in love with racing.
                </p>
                <p data-reveal>
                  The yellow and blue on everything we do come straight from his livery. So does the attitude: ride with joy, prepare like a professional, and never stop chasing the next corner.
                </p>
              </Reveal>
              <Reveal className="mt-10 grid grid-cols-1 gap-px bg-line sm:grid-cols-3">
                {[
                  ["Passion", "Every bike treated like it’s heading to the grid"],
                  ["Precision", "Factory specs, measured — never guessed"],
                  ["Joy", "Riding is the reward. We just keep it perfect"],
                ].map(([t, d]) => (
                  <div key={t} data-reveal className="bg-ink-900 p-4 md:p-5">
                    <p className="font-display text-[13px] font-bold uppercase tracking-[0.14em] text-lime">{t}</p>
                    <p className="mt-2 text-[13px] leading-snug text-white/60">{d}</p>
                  </div>
                ))}
              </Reveal>
            </div>
          </div>
        </div>

        {/* track → garage → road */}
        <Reveal className="grid grid-cols-1 gap-px bg-line md:grid-cols-3">
          {[
            ["/media/photos/superbike-studio.webp", "Track-bred", "Superbike engineering, brought to the street."],
            ["/media/photos/mechanic-engine.webp", "Garage-built", "Specialist hands on every bolt and setting."],
            ["/media/photos/tyre-dust.webp", "Road-proven", "Tuned for Kerala roads, ready for the track day."],
          ].map(([src, t, d], i) => (
            <figure key={src} data-reveal className="group relative aspect-[4/5] overflow-hidden bg-black md:aspect-[3/4]">
              <Image src={src} alt={t} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition duration-[1200ms] ease-out-expo group-hover:scale-105" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                <span className="font-display text-[12px] font-bold text-lime">0{i + 1}</span>
                <p className="h3 mt-2 !text-2xl md:!text-3xl">{t}</p>
                <p className="mt-2 max-w-xs text-[14px] text-white/70">{d}</p>
                <span aria-hidden className="mt-5 flex gap-1.5">
                  <span className="h-1 w-12 -skew-x-[28deg] bg-lime transition-all duration-500 group-hover:w-20" />
                  <span className="h-1 w-5 -skew-x-[28deg] bg-blue" />
                </span>
              </figcaption>
            </figure>
          ))}
        </Reveal>
      </section>

      {/* garage */}
      <section className="container-x py-24 md:py-32" aria-labelledby="garage-about">
        <SectionHeading id="garage-about" label="The garage" sub="NH 66 Bypass, Kazhakkoottam" title="A dedicated zone for performance machines" highlight={["performance"]} />
        <Reveal className="grid grid-cols-2 gap-3 md:grid-cols-4 md:grid-rows-2 md:gap-4">
          {[
            ["/media/photos/exhaust-headers.webp", "md:col-span-2 md:row-span-2 aspect-square md:aspect-auto"],
            ["/media/photos/chain-sprocket.webp", "aspect-square"],
            ["/media/photos/wheel-brake.webp", "aspect-square"],
            ["/media/photos/engine-chrome.webp", "col-span-2 aspect-[2/1]"],
          ].map(([src, cls]) => (
            <div key={src} data-reveal className={`relative overflow-hidden bg-ink-800 ${cls}`}>
              <Image src={src} alt="" fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover grayscale transition duration-700 hover:scale-105 hover:grayscale-0" />
            </div>
          ))}
        </Reveal>
        <div className="mt-12 flex flex-wrap gap-3">
          <ButtonLink href="/services" size="lg" icon={<ArrowIcon />}>Explore the garage</ButtonLink>
          <ButtonLink href="/contact" size="lg" variant="outline">Visit us</ButtonLink>
        </div>
      </section>
    </>
  );
}


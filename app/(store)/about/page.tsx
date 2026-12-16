import type { Metadata } from "next";
import Image from "next/image";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Parallax } from "@/components/ui/Parallax";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal, RevealText } from "@/components/ui/Reveal";
import { Logo } from "@/components/ui/Logo";
import { SPattern } from "@/components/ui/SPattern";
import { SpeedStripes } from "@/components/ui/SpeedStripes";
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

      {/* logo breakdown */}
      <section className="relative overflow-hidden border-y border-line bg-ink-900 py-24 md:py-32" aria-labelledby="logo-title">
        <SPattern opacity={0.05} scale={0.08} />
        <div className="container-x relative">
          <SectionHeading id="logo-title" label="Logo breakdown" sub="Separated elements & meaning" title="Every line means something" highlight={["means"]} />
          <div className="mb-16 flex justify-center py-14">
            <Logo variant="full" height={200} />
          </div>
          <Reveal className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card title="Letter S" body={`Sharp, angular lines representing Speed, Strength and Superbike-inspired performance.`}>
              <Logo variant="s" height={70} />
            </Card>
            <Card title="Number 46" body="Inspired by Valentino Rossi, the MotoGP legend. Racing heritage, passion and the spirit of a true rider.">
              <span className="font-display text-7xl font-black leading-none text-lime">46</span>
            </Card>
            <Card title="Speed stripes" body="Motion, speed and racing DNA. The yellow and blue come straight from Rossi's iconic livery.">
              <SpeedStripes thickness={14} gap={6} className="w-40 -skew-x-[28deg]" />
            </Card>
            <Card title="Wordmark & tagline" body="Strong, modern, industrial. “Master the machine, rule the roads” — passion for superbikes and the freedom of the open road.">
              <Logo variant="wordmark" height={34} />
            </Card>
          </Reveal>
        </div>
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

function Card({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div data-reveal className="cut-tl-br flex flex-col border border-line bg-black p-7 [--cut:22px]">
      <div className="flex h-28 items-center">{children}</div>
      <h3 className="h3 mt-6 !text-base">{title}</h3>
      <p className="mt-3 text-[14px] text-white/60">{body}</p>
    </div>
  );
}

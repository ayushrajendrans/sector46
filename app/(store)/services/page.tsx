import type { Metadata } from "next";
import Image from "next/image";
import { getBikeCatalog, getServices } from "@/lib/api";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Parallax } from "@/components/ui/Parallax";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal, RevealText } from "@/components/ui/Reveal";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { SPattern } from "@/components/ui/SPattern";
import { BeforeAfter } from "@/components/pages/BeforeAfter";
import { BookingForm } from "@/components/pages/BookingForm";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = {
  title: "The Garage — superbike servicing, diagnostics, upgrades & restoration",
  description: "Specialist servicing, ECU diagnostics, performance upgrades and restoration for high-performance motorcycles in Thiruvananthapuram. Book online.",
  alternates: { canonical: "/services" },
};

const PROCESS = [
  { t: "Book", d: "Pick a slot online or on WhatsApp. Tell us what the bike is doing." },
  { t: "Inspect", d: "Test ride, ECU scan and a 46-point inspection with photos." },
  { t: "Approve", d: "Itemised quote on WhatsApp. Nothing happens without your OK." },
  { t: "Build", d: "Factory-spec torque, genuine parts, every step logged." },
  { t: "Ride out", d: "Final test ride, wash, handover walkthrough and service record." },
];

export default async function ServicesPage() {
  const [services, bikes] = await Promise.all([getServices(), getBikeCatalog()]);

  return (
    <>
      {/* hero */}
      <section className="relative flex min-h-[78svh] items-end overflow-hidden pb-16 md:pb-24" style={{ paddingTop: "var(--header-h)" }}>
        <Parallax amount={10}>
          <Image src="/media/photos/mechanic-engine.webp" alt="" fill priority sizes="100vw" className="object-cover grayscale" />
        </Parallax>
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/40" />
        <div aria-hidden className="absolute bottom-0 right-[8%] flex h-2/3 gap-2 skew-x-[-28deg] max-md:hidden">
          <span className="w-4 bg-lime" />
          <span className="w-2 bg-blue" />
        </div>
        <div className="container-x relative">
          <SectionLabel sub="Specialist servicing · Thiruvananthapuram">The Garage</SectionLabel>
          <RevealText as="h1" text="Where innovation meets asphalt" highlight={["asphalt"]} className="h1 mt-6 max-w-[14ch] !text-[clamp(2.6rem,7vw,7.5rem)]" />
          <p className="mt-6 max-w-xl text-white/75">
            Superbikes, premium twins and classics — serviced by riders, with factory tools and zero guesswork.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="#book" size="lg" icon={<ArrowIcon />}>Book a service</ButtonLink>
            <ButtonLink href="#services" size="lg" variant="outline">What we do</ButtonLink>
          </div>
        </div>
      </section>

      {/* services */}
      <section id="services" className="container-x scroll-mt-24 py-24 md:py-32">
        <SectionHeading id="services-title" label="Services" sub="Transparent pricing · genuine parts" title="Built for performance" highlight={["performance"]} />
        <div className="space-y-24 md:space-y-32">
          {services.map((s, i) => (
            <Reveal key={s.slug} as="article" className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-16">
              <div id={s.slug} data-reveal className={`cut-tl-br relative aspect-[4/3] scroll-mt-28 overflow-hidden [--cut:28px] ${i % 2 ? "md:order-2" : ""}`}>
                <Image src={s.image} alt={s.name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover grayscale transition duration-700 hover:grayscale-0" />
                <span className="absolute left-5 top-5 font-display text-6xl font-black text-white/15">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <div data-reveal>
                <p className="label text-lime">{String(i + 1).padStart(2, "0")} · {s.tagline}</p>
                <h2 className="h2 mt-4">{s.name}</h2>
                <p className="mt-5 max-w-lg text-white/70">{s.description}</p>
                <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                  {s.includes.map((x) => (
                    <li key={x} className="flex gap-3 text-[14px] text-white/80">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-lime" />
                      {x}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-line pt-6">
                  <p className="font-display text-sm text-white/55">
                    From <span className="text-2xl font-bold text-lime">{formatINR(s.from)}</span>
                  </p>
                  <p className="label text-white/50">{s.duration}</p>
                  <ButtonLink href={`/services?service=${s.slug}#book`} variant="outline" icon={<ArrowIcon />}>Book</ButtonLink>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* process */}
      <section className="relative overflow-hidden border-y border-line bg-ink-900 py-24 md:py-32" aria-labelledby="process-title">
        <SPattern opacity={0.05} scale={0.08} />
        <div className="container-x relative">
          <SectionHeading id="process-title" label="The process" sub="Five steps, zero surprises" title="How a bike moves through Sector 46" highlight={["sector"]} />
          <Reveal as="ol" className="relative grid grid-cols-1 gap-10 md:grid-cols-5 md:gap-6">
            <span aria-hidden className="absolute left-[11px] top-3 h-[calc(100%-1.5rem)] w-[2px] bg-gradient-to-b from-lime via-lime/40 to-blue md:left-0 md:top-[11px] md:h-[2px] md:w-full md:bg-gradient-to-r" />
            {PROCESS.map((p, i) => (
              <li key={p.t} data-reveal className="relative pl-10 md:pl-0 md:pt-12">
                <span aria-hidden className="absolute left-0 top-0 flex h-6 w-6 rotate-45 items-center justify-center border-2 border-lime bg-black">
                  <span className="h-2 w-2 bg-lime" />
                </span>
                <p className="label text-lime">Step {String(i + 1).padStart(2, "0")}</p>
                <h3 className="h3 mt-3 !text-xl">{p.t}</h3>
                <p className="mt-2 text-[14px] text-white/65">{p.d}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </section>

      {/* before / after */}
      <section className="container-x py-24 md:py-32" aria-labelledby="ba-title">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <SectionLabel sub="Restoration · 1970s-style cafe build">Before / After</SectionLabel>
            <h2 id="ba-title" className="h2 mt-6">
              Road-born. <span className="text-lime">Reborn.</span>
            </h2>
            <p className="mt-5 max-w-md text-white/70">
              Ten weeks, a full strip-down, powder-coated frame and a rebuilt engine. Drag the handle to see the difference.
            </p>
            <p className="mt-4 text-[12px] text-white/55">Placeholder imagery — swap for real job photos.</p>
          </div>
          <BeforeAfter before="/media/photos/cafe-racer.webp" after="/media/photos/cafe-racer.webp" beforeClass="grayscale sepia brightness-[.55] contrast-[.8] blur-[1px]" alt="Cafe racer restoration" />
        </div>
      </section>

      {/* booking */}
      <section id="book" className="container-x scroll-mt-24 pb-24 md:pb-32" aria-labelledby="book-title">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <SectionLabel sub="Usually confirmed within 2 hours">Book a service</SectionLabel>
            <h2 id="book-title" className="h2 mt-6">
              Master the machine. <span className="text-lime">We&apos;ll handle the rest.</span>
            </h2>
            <ul className="mt-8 space-y-3 text-[14px] text-white/70">
              <li>✦ Free pickup & drop within 10 km of Kazhakkoottam</li>
              <li>✦ Live photo updates on WhatsApp</li>
              <li>✦ 1,000 km / 30-day workmanship warranty</li>
            </ul>
          </div>
          <BookingForm services={services} bikes={bikes} />
        </div>
      </section>
    </>
  );
}

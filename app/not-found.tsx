import type { Metadata } from "next";
import { BrokenChain } from "@/components/pages/BrokenChain";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { SPattern } from "@/components/ui/SPattern";

export const metadata: Metadata = { title: "Chain snapped — page not found" };

export default function NotFound() {
  return (
    <section className="relative flex min-h-[100svh] items-center overflow-hidden" style={{ paddingTop: "var(--header-h)" }}>
      <SPattern opacity={0.05} scale={0.08} />
      <div className="container-x relative flex flex-col items-center py-20 text-center">
        <p className="font-display text-[clamp(5rem,18vw,14rem)] font-black leading-none tracking-[-0.04em] text-white/[0.06]">404</p>
        <div className="-mt-[6vw] w-full">
          <BrokenChain />
        </div>
        <p className="label mt-4 text-lime">Error 404</p>
        <h1 className="h2 mt-4">Chain snapped.</h1>
        <p className="mt-4 max-w-md text-white/65">This page threw its chain somewhere on the road. Let&apos;s get you back on the throttle.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/" size="lg" icon={<ArrowIcon />}>Back home</ButtonLink>
          <ButtonLink href="/shop" size="lg" variant="outline">Shop gear</ButtonLink>
          <ButtonLink href="/services#book" size="lg" variant="outline">Book a service</ButtonLink>
        </div>
      </div>
    </section>
  );
}

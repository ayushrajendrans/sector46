import Link from "next/link";
import { SPattern } from "@/components/ui/SPattern";
import { SpeedStripes } from "@/components/ui/SpeedStripes";
import { Logo } from "@/components/ui/Logo";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { BackToTop } from "@/components/layout/BackToTop";
import type { NavGroup, SiteConfig } from "@/lib/types";

export function Footer({ groups, site }: { groups: NavGroup[]; site: SiteConfig }) {
  const a = site.address;
  return (
    <footer className="relative overflow-hidden border-t border-line bg-black">
      <SPattern opacity={0.06} scale={0.07} />
      {/* gradient fade so the pattern sits back */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black via-black/70 to-black/30" />

      <div className="container-x relative pt-20 md:pt-28">
        {/* Top: tagline + CTA */}
        <div className="flex flex-col gap-10 border-b border-line pb-14 md:flex-row md:items-end md:justify-between md:pb-20">
          <div className="max-w-3xl">
            <SpeedStripes thickness={6} gap={4} className="mb-8 w-24 -skew-x-[28deg]" />
            <h2 className="h2">
              Master the machine,
              <br />
              <span className="text-lime">rule the roads.</span>
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/services#book" size="lg" icon={<ArrowIcon />}>Book a Service</ButtonLink>
            <ButtonLink href="/shop" size="lg" variant="outline">Shop Gear</ButtonLink>
          </div>
        </div>

        {/* Middle: logo, link groups, contact */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 py-14 md:grid-cols-12 md:py-20">
          <div className="col-span-2 md:col-span-4">
            {/* Full logo with clear space (padding = S height ≈ 0.7 × logo height) */}
            <div className="inline-block">
              <Logo variant="full" height={112} />
            </div>
            <p className="mt-8 max-w-sm text-[15px] text-mute">
              A premium performance motorcycle garage in Thiruvananthapuram. Specialist servicing, diagnostics, performance
              upgrades, restoration — and the gear to match.
            </p>
          </div>

          {groups.map((g) => (
            <nav key={g.title} aria-label={g.title} className="md:col-span-2">
              <p className="label mb-5 flex items-center gap-2 text-white">
                <span aria-hidden className="h-3 w-[3px] bg-lime" />
                {g.title}
              </p>
              <ul className="space-y-3">
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-[15px] text-white/70 transition-colors hover:text-lime">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 md:col-span-2">
            <p className="label mb-5 flex items-center gap-2 text-white">
              <span aria-hidden className="h-3 w-[3px] bg-lime" />
              Visit
            </p>
            <address className="space-y-1 text-[15px] not-italic text-white/70">
              <p>{a.line1}</p>
              <p>{a.line2}</p>
              <p>
                {a.city} {a.pin}, {a.state}
              </p>
            </address>
            <div className="mt-5 space-y-1 text-[15px]">
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="block text-white hover:text-lime">{site.phone}</a>
              <a href={`mailto:${site.email}`} className="block text-white/70 hover:text-lime">{site.email}</a>
            </div>
            <dl className="mt-5 space-y-1 text-[13px] text-mute">
              {site.hours.map((h) => (
                <div key={h.days} className="flex gap-2">
                  <dt className="text-white/80">{h.days}</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Socials */}
        <div className="flex flex-wrap gap-2 border-t border-line py-6">
          {site.socials.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              className="cut-br group flex items-center gap-2 bg-ink-700 px-4 py-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80 transition-colors hover:bg-lime hover:text-black [--cut:8px]"
            >
              {s.label}
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>
            </a>
          ))}
        </div>
      </div>

      {/* Giant wordmark */}
      <div aria-hidden className="relative select-none overflow-hidden">
        <p className="container-x whitespace-nowrap font-display font-black uppercase leading-[0.8] tracking-[-0.04em] text-[clamp(2rem,14.6vw,18rem)]">
          <span className="text-white">Sector</span> <span className="text-lime">46</span>
        </p>
        <div className="container-x mt-[1.2vw]">
          <SpeedStripes thickness={14} gap={6} className="-skew-x-[28deg]" />
        </div>
      </div>

      {/* Bottom bar */}
      <div className="container-x relative flex flex-col gap-4 py-8 text-[13px] text-mute md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} SECTOR 46 Performance Garage. All rights reserved.</p>
        <div className="flex items-center gap-6">
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <BackToTop />
        </div>
      </div>
    </footer>
  );
}

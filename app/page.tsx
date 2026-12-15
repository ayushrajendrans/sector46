import { ButtonLink, Button, ArrowIcon } from "@/components/ui/Button";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { SpeedStripes } from "@/components/ui/SpeedStripes";
import { SPattern } from "@/components/ui/SPattern";
import { Logo } from "@/components/ui/Logo";
import { ChainLinkIcon } from "@/components/ui/Icons";
import { getCategories } from "@/lib/api";

/**
 * STAGE 1 — layout shell + live design-system board.
 * The hero below is a static stand-in; Stage 2 replaces it with the 3D chain hero.
 */
export default async function Home() {
  const categories = await getCategories();

  return (
    <>
      {/* ── Hero stand-in ─────────────────────────────── */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden pb-[12vh]" style={{ paddingTop: "var(--header-h)" }}>
        <SPattern opacity={0.05} scale={0.09} />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,rgba(27,86,226,0.18),transparent_55%),radial-gradient(ellipse_at_85%_70%,rgba(239,249,82,0.08),transparent_45%)]" />
        {/* diagonal speed stripes */}
        <div aria-hidden className="absolute -top-20 right-[18%] flex h-[140%] gap-3 skew-x-[-28deg] opacity-90 max-md:right-[-10%]">
          <span className="block w-6 bg-lime md:w-10" />
          <span className="block w-2.5 bg-blue md:w-4" />
        </div>

        <div className="container-x relative">
          <SectionLabel className="mb-8" sub="Premium performance garage · Thiruvananthapuram">Racing DNA</SectionLabel>
          <h1 className="h1 text-[clamp(2.25rem,5.4vw,8.75rem)]">
            Master the machine
            <br />
            <span className="text-lime">Rule the roads</span>
          </h1>
          <p className="body mt-8 max-w-xl text-white/75">
            Premium riding gear, performance parts and specialist servicing for high-performance motorcycles.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/shop" size="lg" icon={<ArrowIcon />}>Shop Now</ButtonLink>
            <ButtonLink href="/services#book" size="lg" variant="outline">Book a Service</ButtonLink>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-white/70">
          <ChainLinkIcon width={14} height={24} className="text-lime" />
          <span className="label !text-[10px]">Scroll</span>
        </div>
      </section>

      {/* ── Design system board ──────────────────────── */}
      <section className="relative border-t border-line bg-ink-900 py-24 md:py-32">
        <div className="container-x">
          <div className="mb-16 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <SectionLabel sub="Stage 1 review — tokens, type, components">Design System</SectionLabel>
              <h2 className="h2 mt-6">Built for <span className="text-lime">performance</span></h2>
            </div>
            <p className="max-w-md text-mute">Everything below is wired to the theme tokens in <code className="text-white">app/globals.css</code>, taken from the brand PDF.</p>
          </div>

          {/* Palette */}
          <SectionLabel className="mb-6">Brand colour palette</SectionLabel>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { n: "Pure Black", h: "#000000", c: "bg-black border border-line text-white", u: "55%" },
              { n: "Lime Yellow", h: "#EFF952", c: "bg-lime text-black", u: "20%" },
              { n: "Pure White", h: "#FFFFFF", c: "bg-white text-black", u: "15%" },
              { n: "Electric Blue", h: "#1B56E2", c: "bg-blue text-white", u: "10%" },
            ].map((s) => (
              <div key={s.n} className={`cut-br flex aspect-[4/5] flex-col justify-between p-5 ${s.c}`}>
                <p className="font-display text-sm font-semibold uppercase tracking-wider">{s.n}</p>
                <div className="flex items-end justify-between font-display text-xs">
                  <span>{s.h}</span>
                  <span className="opacity-70">{s.u}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-3">
            {["bg-ink-900", "bg-ink-800", "bg-ink-700", "bg-ink-600"].map((c) => (
              <div key={c} className={`cut-br h-14 flex-1 border border-line ${c} px-3 py-2 font-display text-[10px] uppercase tracking-wider text-mute`}>{c.replace("bg-", "")}</div>
            ))}
          </div>

          {/* Type */}
          <div className="mt-24 grid grid-cols-1 gap-14 md:grid-cols-12">
            <div className="md:col-span-4">
              <SectionLabel sub="Orbitron — headings, nav, buttons, prices. Poppins — body.">Type hierarchy</SectionLabel>
            </div>
            <div className="space-y-12 md:col-span-8">
              <div>
                <p className="label mb-3 text-mute">H1 · Orbitron Black · −2%</p>
                <p className="h1">Speed <span className="text-lime">redefined</span></p>
              </div>
              <div>
                <p className="label mb-3 text-mute">H2 · Orbitron Medium · 0%</p>
                <p className="h2">Built for performance</p>
              </div>
              <div>
                <p className="label mb-3 text-mute">H3 · Orbitron Medium · +5%</p>
                <p className="h3">Next generation</p>
              </div>
              <div>
                <p className="label mb-3 text-mute">Body · Poppins 400 / 500 · 16 / 1.6</p>
                <p className="body max-w-xl text-white/80">
                  Engineered for those who move forward. A perfect balance of performance, precision and modern design.{" "}
                  <span className="font-medium text-white">Where innovation meets asphalt.</span>
                </p>
              </div>
              <div className="flex items-baseline gap-4">
                <p className="font-display text-3xl font-bold text-lime">₹ 42,990</p>
                <p className="font-display text-lg text-white/40 line-through">₹ 48,500</p>
              </div>
            </div>
          </div>

          {/* Components */}
          <div className="mt-24 grid grid-cols-1 gap-14 md:grid-cols-12">
            <div className="md:col-span-4">
              <SectionLabel sub="Clipped 45° corners, diagonal fill sweep, magnetic pull.">Buttons & surfaces</SectionLabel>
            </div>
            <div className="md:col-span-8">
              <div className="flex flex-wrap gap-3">
                <Button>Add to cart</Button>
                <Button variant="outline">Book a service</Button>
                <Button size="sm">Quick add</Button>
                <Button size="sm" variant="outline">Size guide</Button>
              </div>
              <div className="mt-10 grid gap-3 sm:grid-cols-3">
                {categories.slice(0, 3).map((c, i) => (
                  <div key={c.slug} className="cut-br group relative aspect-[4/5] overflow-hidden bg-ink-700 p-5 [--cut:22px]" data-cursor="link">
                    <SPattern opacity={0.06} scale={0.05} />
                    <span className="cut-br absolute left-4 top-4 bg-lime px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-black [--cut:6px]">
                      {i === 0 ? "New" : i === 1 ? "Sale" : "Garage"}
                    </span>
                    <div className="absolute bottom-0 left-0 h-full w-full translate-y-full bg-gradient-to-t from-blue/30 to-transparent transition-transform duration-700 ease-out-expo group-hover:translate-y-0" />
                    <div className="absolute inset-x-5 bottom-5">
                      <p className="h3 !text-lg">{c.name}</p>
                      <p className="mt-1 text-[13px] text-mute">{c.tagline}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Stripes / pattern / logo */}
          <div className="mt-24 grid grid-cols-1 gap-14 md:grid-cols-12">
            <div className="md:col-span-4">
              <SectionLabel sub="Speed stripes, S-chevron pattern, logo lockups with clear space.">Brand elements</SectionLabel>
            </div>
            <div className="grid grid-cols-1 gap-3 md:col-span-8 md:grid-cols-2">
              <div className="cut-br relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-black [--cut:22px]">
                <SPattern opacity={0.12} scale={0.06} />
                <SpeedStripes thickness={18} gap={8} className="relative w-2/3 -skew-x-[28deg]" />
              </div>
              <div className="cut-br flex aspect-[16/10] items-center justify-center bg-black [--cut:22px]">
                <Logo variant="full" height={150} />
              </div>
              <div
                className="cut-br relative flex aspect-[16/10] items-center justify-center overflow-hidden border border-dashed border-lime/40 bg-ink-800 [--cut:22px] md:col-span-2"
                data-cursor="drag"
              >
                <p className="label px-6 text-center text-mute">Hover here — cursor shows “DRAG” (carousels & 3D viewers)</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

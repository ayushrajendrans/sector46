import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { Category } from "@/lib/types";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { Parallax } from "@/components/ui/Parallax";

// Bento layout (desktop): helmets is the hero tile.
const LAYOUT: Record<string, string> = {
  helmets: "md:col-span-7 md:row-span-2 aspect-[4/5] md:aspect-auto",
  "riding-gear": "md:col-span-5 aspect-[4/3] md:aspect-auto",
  "spare-parts": "md:col-span-5 aspect-[4/3] md:aspect-auto",
  accessories: "md:col-span-6 aspect-[4/3] md:aspect-[16/8]",
  apparel: "md:col-span-6 aspect-[4/3] md:aspect-[16/8]",
};

export function CategoryGrid({ categories }: { categories: (Category & { count: number })[] }) {
  return (
    <section className="container-x relative py-24 md:py-36" aria-labelledby="shop-by-category">
      <SectionHeading
        id="shop-by-category"
        label="Shop by category"
        sub="Gear, parts and garage-made apparel"
        title="Everything the machine demands"
        highlight={["machine"]}
        aside={<ButtonLink href="/shop" variant="outline" icon={<ArrowIcon />}>Shop all</ButtonLink>}
      />
      <Reveal className="grid grid-cols-1 gap-3 md:grid-cols-12 md:grid-rows-[repeat(2,minmax(260px,34vh))] md:gap-4">
        {categories.map((c, i) => (
          <Link
            key={c.slug}
            href={`/shop/${c.slug}`}
            data-reveal
            data-cursor-label="VIEW"
            className={clsx("cut-br group relative block overflow-hidden bg-ink-800 [--cut:26px]", LAYOUT[c.slug])}
          >
            <Parallax amount={6}>
            <Image
              src={c.image}
              alt=""
              fill
              sizes={c.slug === "helmets" ? "(max-width: 768px) 100vw, 58vw" : "(max-width: 768px) 100vw, 42vw"}
              className="object-cover grayscale transition-[transform,filter] duration-[1.2s] ease-out-expo group-hover:scale-[1.08] group-hover:grayscale-0"
            />
            </Parallax>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/10" />

            {/* index */}
            <span className="label absolute left-5 top-5 text-white/60 md:left-7 md:top-7">{String(i + 1).padStart(2, "0")}</span>

            {/* item count — appears on hover */}
            <span className="cut-br absolute right-5 top-5 translate-y-[-8px] bg-lime px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-black opacity-0 transition-all duration-500 ease-out-expo [--cut:6px] group-hover:translate-y-0 group-hover:opacity-100 max-md:translate-y-0 max-md:opacity-100 md:right-7 md:top-7">
              {String(c.count).padStart(2, "0")} products
            </span>

            <div className="absolute inset-x-5 bottom-5 md:inset-x-7 md:bottom-7">
              <h3 className={clsx("font-display font-bold uppercase leading-none tracking-tight", c.slug === "helmets" ? "text-[clamp(2rem,4.4vw,4.5rem)]" : "text-[clamp(1.5rem,2.4vw,2.4rem)]")}>
                {c.name}
              </h3>
              <p className="mt-2 text-[14px] text-white/70">{c.tagline}</p>
              {/* lime stripe slides in */}
              <span aria-hidden className="mt-4 flex h-[5px] w-[min(240px,60%)] origin-left -skew-x-[30deg] scale-x-0 gap-1 transition-transform duration-700 ease-out-expo group-hover:scale-x-100 max-md:scale-x-100">
                <span className="flex-[4] bg-lime" />
                <span className="flex-1 bg-blue" />
              </span>
            </div>
          </Link>
        ))}
      </Reveal>
    </section>
  );
}

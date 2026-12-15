import { SectionHeading } from "@/components/ui/SectionHeading";
import { Reveal } from "@/components/ui/Reveal";
import Link from "next/link";

/** Logo wall — typographic placeholders until official brand logos (SVG) are supplied. */
export function BrandWall({ brands }: { brands: string[] }) {
  return (
    <section className="container-x py-24 md:py-32" aria-labelledby="brands-title">
      <SectionHeading id="brands-title" label="Shop by brand" sub="Authorised & genuine — always" title="The names riders trust" highlight={["trust"]} />
      <Reveal as="ul" className="grid grid-cols-2 border-l border-t border-line sm:grid-cols-3 lg:grid-cols-6" stagger={0.03} y={20}>
        {brands.map((b) => (
          <li key={b} data-reveal className="border-b border-r border-line">
            <Link
              href={`/shop?brand=${encodeURIComponent(b)}`}
              className="group relative flex aspect-[16/9] items-center justify-center overflow-hidden px-4 text-center"
            >
              <span aria-hidden className="absolute inset-0 origin-bottom scale-y-0 bg-lime transition-transform duration-500 ease-out-expo group-hover:scale-y-100" />
              <span className="relative font-display text-[clamp(0.95rem,1.4vw,1.25rem)] font-black uppercase tracking-[0.06em] text-white/55 transition-colors duration-300 group-hover:text-black">
                {b}
              </span>
            </Link>
          </li>
        ))}
      </Reveal>
    </section>
  );
}

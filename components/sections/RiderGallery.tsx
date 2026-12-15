import Image from "next/image";
import type { GalleryItem, SiteConfig } from "@/lib/types";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ButtonLink } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function RiderGallery({ items, site }: { items: GalleryItem[]; site: SiteConfig }) {
  const ig = site.socials.find((s) => s.label === "Instagram")?.href ?? "#";
  return (
    <section className="container-x py-24 md:py-32" aria-labelledby="gallery-title">
      <SectionHeading
        id="gallery-title"
        label="@sector46"
        sub="Tag #RuleTheRoads to get featured"
        title="From the garage floor"
        highlight={["garage"]}
        aside={
          <ButtonLink href={ig} variant="outline" target="_blank" rel="noreferrer">
            Follow on Instagram ↗
          </ButtonLink>
        }
      />
      <Reveal className="columns-2 gap-3 md:columns-3 md:gap-4 xl:columns-4" stagger={0.06}>
        {items.map((g) => (
          <a
            key={g.id}
            href={ig}
            target="_blank"
            rel="noreferrer"
            data-reveal
            data-cursor-label="VIEW"
            className="group relative mb-3 block break-inside-avoid overflow-hidden bg-ink-800 md:mb-4"
            style={{ aspectRatio: g.ratio }}
          >
            <Image src={g.image} alt={g.caption} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover grayscale transition-[transform,filter] duration-700 ease-out-expo group-hover:scale-105 group-hover:grayscale-0" />
            <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/85 via-transparent to-transparent p-4 opacity-0 transition-opacity duration-500 group-hover:opacity-100 max-md:hidden">
              <p className="text-[13px] text-white">{g.caption}</p>
            </div>
          </a>
        ))}
      </Reveal>
    </section>
  );
}

"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Button, ArrowIcon } from "@/components/ui/Button";
import { Price, Badge } from "@/components/product/Price";
import { RevealText, Reveal } from "@/components/ui/Reveal";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";
import clsx from "clsx";

const HelmetScene = dynamic(() => import("@/components/three/HelmetScene"), { ssr: false });

export function FeaturedProduct({ product }: { product: Product }) {
  const stage = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [size, setSize] = useState(product.sizes[2] ?? product.sizes[0]);
  const add = useCart((s) => s.add);
  const push = useToast((s) => s.push);

  // mount the canvas only when near the viewport; pause it when off-screen
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting);
        if (e.isIntersecting) setMounted(true);
      },
      { rootMargin: "300px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const addToCart = () => {
    add({ productId: product.id, slug: product.slug, name: product.name, brand: product.brand, image: product.images[0], price: product.price, size, color: product.colors[0]?.name });
    push({ title: "Added to cart", body: `${product.name} · ${size}`, image: product.images[0] });
  };

  const specs = Object.entries(product.specs).slice(0, 4);

  return (
    <section className="relative overflow-hidden border-y border-line bg-ink-900" aria-labelledby="featured-title">
      {/* stripes */}
      <div aria-hidden className="pointer-events-none absolute -left-[10%] top-0 flex h-full gap-3 skew-x-[-28deg] opacity-[0.07]">
        <span className="w-[18vw] bg-lime" />
        <span className="w-[6vw] bg-blue" />
      </div>
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(239,249,82,.10),transparent_65%)] md:left-[34%]" />

      <div className="container-x relative grid grid-cols-1 items-center gap-10 py-20 md:grid-cols-12 md:py-28">
        <div ref={stage} className="relative aspect-square w-full md:col-span-7 md:aspect-[5/4]" data-cursor="drag">
          {mounted && <HelmetScene model={product.model3d} active={visible} />}
          <p className="label pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 text-white/50">
            <span aria-hidden>⟲</span> Drag to rotate
          </p>
        </div>

        <div className="md:col-span-5">
          <SectionLabel sub={product.brand}>Featured · 3D</SectionLabel>
          <RevealText as="h2" id="featured-title" text={product.name} className="h2 mt-6" />
          <Reveal>
            <div data-reveal className="mt-6 flex items-center gap-3">
              <Price price={product.price} compareAt={product.compareAtPrice} size="lg" />
              <Badge tone="blue">FIM homologated</Badge>
            </div>
            <p data-reveal className="mt-6 max-w-md text-white/70">{product.description}</p>

            <dl data-reveal className="mt-8 grid grid-cols-2 gap-px overflow-hidden bg-line">
              {specs.map(([k, v]) => (
                <div key={k} className="bg-ink-900 p-4">
                  <dt className="label text-white/45">{k}</dt>
                  <dd className="mt-1.5 text-[14px] text-white">{v}</dd>
                </div>
              ))}
            </dl>

            <fieldset data-reveal className="mt-8">
              <legend className="label mb-3 text-white/60">Size</legend>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    aria-pressed={s === size}
                    className={clsx(
                      "cut-br h-10 min-w-12 px-3 font-display text-[12px] font-semibold transition-colors [--cut:7px]",
                      s === size ? "bg-lime text-black" : "bg-ink-700 text-white/80 hover:bg-ink-600"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>

            <div data-reveal className="mt-8 flex flex-wrap items-center gap-4">
              <Button size="lg" onClick={addToCart} icon={<ArrowIcon />}>Add to cart</Button>
              <Link href={`/product/${product.slug}`} className="label text-white underline decoration-lime decoration-2 underline-offset-8 hover:text-lime">
                View details
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

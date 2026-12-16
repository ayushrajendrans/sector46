"use client";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { Product } from "@/lib/types";
import { Price, Badge } from "@/components/product/Price";
import { HeartIcon } from "@/components/ui/Icons";
import { useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { useToast } from "@/store/toast";
import { useHydrated } from "@/lib/hooks";

export function ProductCard({ product, className, priority, sizes = "(max-width: 768px) 70vw, (max-width: 1440px) 25vw, 360px" }: { product: Product; className?: string; priority?: boolean; sizes?: string }) {
  const add = useCart((s) => s.add);
  const toggleWish = useWishlist((s) => s.toggle);
  const wished = useWishlist((s) => s.ids.includes(product.id));
  const hydrated = useHydrated();
  const push = useToast((s) => s.push);
  const isNew = product.tags.includes("new");
  const onSale = !!product.compareAtPrice && product.compareAtPrice > product.price;
  const out = product.stock === 0;

  const quickAdd = () => {
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      image: product.images[0],
      price: product.price,
      size: product.sizes[Math.min(2, product.sizes.length - 1)],
      color: product.colors[0]?.name,
    });
    push({ title: "Added to cart", body: product.name, image: product.images[0] });
  };

  return (
    <article className={clsx("group relative flex flex-col", className)}>
      <div className="cut-br relative aspect-[4/5] overflow-hidden bg-ink-800 [--cut:18px]">
        <Link prefetch={false} href={`/product/${product.slug}`} className="absolute inset-0" aria-label={product.name} draggable={false}>
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes={sizes}
            priority={priority}
            draggable={false}
            className="object-cover transition-[opacity,transform] duration-700 ease-out-expo group-hover:scale-[1.04] group-hover:opacity-0"
          />
          {product.images[1] && (
            <Image
              src={product.images[1]}
              alt=""
              fill
              sizes={sizes}
              draggable={false}
              className="scale-[1.04] object-cover opacity-0 transition-[opacity,transform] duration-700 ease-out-expo group-hover:scale-100 group-hover:opacity-100"
            />
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {isNew && <Badge>New</Badge>}
          {onSale && <Badge tone="blue">Sale</Badge>}
          {out && <Badge tone="white">Sold out</Badge>}
        </div>

        <button
          type="button"
          onClick={() => toggleWish(product.id)}
          aria-pressed={hydrated && wished}
          aria-label={hydrated && wished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={clsx(
            "absolute right-2 top-2 flex h-10 w-10 items-center justify-center transition-colors",
            hydrated && wished ? "text-lime" : "text-white/70 hover:text-white"
          )}
        >
          <HeartIcon width={20} height={20} fill={hydrated && wished ? "currentColor" : "none"} />
        </button>

        {/* quick add — slides up on hover (always visible on touch) */}
        <div className="absolute inset-x-3 bottom-3 translate-y-0 transition-transform duration-500 ease-out-expo md:translate-y-[140%] md:group-focus-within:translate-y-0 md:group-hover:translate-y-0">
          <button
            type="button"
            disabled={out}
            onClick={quickAdd}
            className="cut-br flex h-11 w-full items-center justify-center bg-lime font-display text-[11px] font-bold uppercase tracking-[0.16em] text-black transition-colors hover:bg-white disabled:bg-ink-600 disabled:text-white/55 [--cut:10px]"
          >
            {out ? "Notify me" : "Quick add +"}
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-1.5 lg:flex-row lg:items-start lg:justify-between lg:gap-3">
        <div className="min-w-0">
          <p className="label text-white/50">{product.brand}</p>
          <h3 className="mt-1.5 line-clamp-2 text-[15px] font-medium leading-snug text-white">
            <Link prefetch={false} href={`/product/${product.slug}`} className="hover:text-lime" draggable={false}>
              {product.name}
            </Link>
          </h3>
        </div>
        <Price price={product.price} compareAt={product.compareAtPrice} className="shrink-0 lg:flex-col lg:items-end lg:!gap-0.5" />
      </div>
    </article>
  );
}

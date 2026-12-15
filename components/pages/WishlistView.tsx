"use client";
import { useWishlist } from "@/store/wishlist";
import { useHydrated } from "@/lib/hooks";
import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";

export function WishlistView({ products }: { products: Product[] }) {
  const ids = useWishlist((s) => s.ids);
  const hydrated = useHydrated();
  const list = products.filter((p) => ids.includes(p.id));
  return (
    <div className="container-x pb-24" style={{ paddingTop: "calc(var(--header-h) + 3rem)" }}>
      <SectionLabel sub={hydrated ? `${list.length} saved` : " "}>Wishlist</SectionLabel>
      <h1 className="h1 mt-6 !text-[clamp(2.4rem,6vw,6rem)]">Saved for the ride</h1>
      {!hydrated ? (
        <div className="skeleton mt-12 h-72" />
      ) : list.length ? (
        <ul aria-label="Saved products" className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-4 xl:grid-cols-4">
          {list.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-12 flex flex-col items-start gap-6">
          <p className="max-w-md text-white/65">Tap the heart on anything you like and it lands here — synced to your account in Phase 2.</p>
          <ButtonLink href="/shop" size="lg" icon={<ArrowIcon />}>Browse the store</ButtonLink>
        </div>
      )}
    </div>
  );
}

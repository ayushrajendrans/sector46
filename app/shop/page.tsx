import type { Metadata } from "next";
import { getCategories, getProducts } from "@/lib/api";
import { paramsToFilters } from "@/lib/shop/filter";
import { ShopView } from "@/components/shop/ShopView";

export const metadata: Metadata = {
  title: "Shop riding gear, helmets & performance parts",
  description: "Helmets, riding gear, spare parts, accessories and Sector 46 apparel. Genuine brands, shipped across India from Thiruvananthapuram.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [products, categories, sp] = await Promise.all([getProducts(), getCategories(), searchParams]);
  return (
    <ShopView
      key="all"
      products={products}
      categories={categories}
      initial={paramsToFilters(sp)}
      title="The Store"
      intro="Genuine gear for high-performance riding"
    />
  );
}

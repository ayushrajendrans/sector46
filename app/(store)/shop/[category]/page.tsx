import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategories, getProducts } from "@/lib/api";
import { paramsToFilters } from "@/lib/shop/filter";
import { ShopView } from "@/components/shop/ShopView";
import type { CategorySlug } from "@/lib/types";

type Params = Promise<{ category: string }>;

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category } = await params;
  const c = (await getCategories()).find((x) => x.slug === category);
  if (!c) return {};
  return {
    title: `${c.name} — shop online`,
    description: `${c.name} at SECTOR 46: ${c.tagline}. Genuine brands, expert fitting advice, shipped across India.`,
    alternates: { canonical: `/shop/${c.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: { params: Params; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ category }, sp] = await Promise.all([params, searchParams]);
  const categories = await getCategories();
  const c = categories.find((x) => x.slug === category);
  if (!c) notFound();
  const products = await getProducts();
  return (
    <ShopView
      key={c.slug}
      products={products}
      categories={categories}
      initial={paramsToFilters(sp, c.slug as CategorySlug)}
      title={c.name}
      intro={c.tagline}
    />
  );
}

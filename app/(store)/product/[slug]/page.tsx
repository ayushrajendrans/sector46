import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllProductSlugs, getBikeCatalog, getCategories, getFrequentlyBoughtTogether, getProduct, getRelatedProducts, getReviews, getSizeGuide } from "@/lib/api";
import { ProductGallery, ProductBuyBox, ProductTabs, BoughtTogether } from "@/components/product/ProductDetail";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionLabel } from "@/components/ui/SectionLabel";

type Params = Promise<{ slug: string }>;
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sector46.vercel.app";

export async function generateStaticParams() {
  return (await getAllProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return {};
  return {
    title: `${p.name} — ${p.brand}`,
    description: p.description,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: p.description, images: [{ url: p.images[0], width: 800, height: 1000, alt: p.name }] },
  };
}

export default async function ProductPage({ params }: { params: Params }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();
  const [related, bundle, reviews, sizeGuide, categories, bikes] = await Promise.all([
    getRelatedProducts(product, 4),
    getFrequentlyBoughtTogether(product),
    getReviews(product),
    getSizeGuide(product),
    getCategories(),
    getBikeCatalog(),
  ]);
  const cat = categories.find((c) => c.slug === product.category);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images.map((i) => `${SITE_URL}${i}`),
    description: product.description,
    sku: product.id,
    brand: { "@type": "Brand", name: product.brand },
    aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/product/${product.slug}`,
      priceCurrency: "INR",
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "SECTOR 46" },
    },
  };

  return (
    <div className="container-x pb-24" style={{ paddingTop: "calc(var(--header-h) + 1.5rem)" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex flex-wrap items-center gap-2 text-[12px] text-white/55">
          <li><Link href="/" className="hover:text-lime">Home</Link></li>
          <li aria-hidden>/</li>
          <li><Link href="/shop" className="hover:text-lime">Shop</Link></li>
          {cat && (
            <>
              <li aria-hidden>/</li>
              <li><Link href={`/shop/${cat.slug}`} className="hover:text-lime">{cat.name}</Link></li>
            </>
          )}
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-white/70">{product.name}</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <ProductGallery product={product} />
        <ProductBuyBox product={product} sizeGuide={sizeGuide} bikes={bikes} />
      </div>

      <ProductTabs product={product} reviews={reviews} />
      <BoughtTogether product={product} others={bundle} />

      {related.length > 0 && (
        <section className="mt-24" aria-labelledby="ymal">
          <SectionLabel>You may also like</SectionLabel>
          <h2 id="ymal" className="h2 mb-10 mt-6">Built for <span className="text-lime">performance</span></h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-4">
            {related.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

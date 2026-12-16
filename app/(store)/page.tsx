import { Hero } from "@/components/sections/Hero";
import { Marquee } from "@/components/sections/Marquee";
import { CategoryGrid } from "@/components/sections/CategoryGrid";
import { FeaturedProduct } from "@/components/sections/FeaturedProduct";
import { ProductCarousel } from "@/components/sections/ProductCarousel";
import { GarageTeaser } from "@/components/sections/GarageTeaser";
import { WhyFortySix } from "@/components/sections/WhyFortySix";
import { BrandWall } from "@/components/sections/BrandWall";
import { RiderGallery } from "@/components/sections/RiderGallery";
import { Newsletter } from "@/components/sections/Newsletter";
import { getBrands, getCategories, getFeaturedProduct, getGallery, getProducts, getServices, getSiteConfig } from "@/lib/api";

export default async function Home() {
  const [categories, featured, newArrivals, bestsellers, services, gallery, brands, site] = await Promise.all([
    getCategories(),
    getFeaturedProduct(),
    getProducts({ tag: "new", limit: 10 }),
    getProducts({ tag: "bestseller", limit: 10 }),
    getServices(),
    getGallery(),
    getBrands(),
    getSiteConfig(),
  ]);

  return (
    <>
      <Hero />
      <Marquee />
      <CategoryGrid categories={categories} />
      <FeaturedProduct product={featured} />
      <ProductCarousel
        tabs={[
          { key: "new", label: "New arrivals", products: newArrivals },
          { key: "best", label: "Bestsellers", products: bestsellers },
        ]}
      />
      <GarageTeaser services={services} />
      <WhyFortySix />
      <BrandWall brands={brands} />
      <RiderGallery items={gallery} site={site} />
      <Newsletter />
    </>
  );
}

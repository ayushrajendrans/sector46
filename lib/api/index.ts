/**
 * DATA ACCESS LAYER
 * Components must import from here — never from /lib/data directly.
 * Phase 2: replace each function body with a real API call
 * (Medusa / Shopify Storefront / Supabase). Signatures stay the same.
 */
import type { Category, CategorySlug, GalleryItem, NavGroup, NavLink, Product, ProductQuery, Service, SiteConfig } from "@/lib/types";
import site from "@/lib/data/site.json";
import categories from "@/lib/data/categories.json";
import navigation from "@/lib/data/navigation.json";
import productsData from "@/lib/data/products.json";
import services from "@/lib/data/services.json";
import gallery from "@/lib/data/gallery.json";
import brands from "@/lib/data/brands.json";

const PRODUCTS = productsData as unknown as Product[];

// TODO: Phase 2 – connect to API
export async function getSiteConfig(): Promise<SiteConfig> {
  return site as SiteConfig;
}

// TODO: Phase 2 – connect to API (CMS)
export async function getNavigation(): Promise<{ primary: NavLink[]; footer: NavGroup[] }> {
  return navigation;
}

// TODO: Phase 2 – connect to API
export async function getCategories(): Promise<(Category & { count: number })[]> {
  return (categories as Category[]).map((c) => ({ ...c, count: PRODUCTS.filter((p) => p.category === c.slug).length }));
}

// TODO: Phase 2 – connect to API
export async function getProducts(q: ProductQuery = {}): Promise<Product[]> {
  let list = PRODUCTS;
  if (q.category) list = list.filter((p) => p.category === q.category);
  if (q.tag) list = list.filter((p) => p.tags.includes(q.tag!));
  if (q.brand) list = list.filter((p) => p.brand === q.brand);
  if (q.exclude) list = list.filter((p) => !q.exclude!.includes(p.id));
  return q.limit ? list.slice(0, q.limit) : list;
}

// TODO: Phase 2 – connect to API
export async function getProduct(slug: string): Promise<Product | null> {
  return PRODUCTS.find((p) => p.slug === slug) ?? null;
}

// TODO: Phase 2 – connect to API (merchandising)
export async function getFeaturedProduct(): Promise<Product> {
  return PRODUCTS.find((p) => p.tags.includes("featured")) ?? PRODUCTS[0];
}

// TODO: Phase 2 – connect to API
export async function getCategoryProducts(category: CategorySlug, limit?: number) {
  return getProducts({ category, limit });
}

// TODO: Phase 2 – connect to API
export async function getServices(): Promise<Service[]> {
  return services as Service[];
}

// TODO: Phase 2 – connect to API (Instagram Graph API)
export async function getGallery(): Promise<GalleryItem[]> {
  return gallery as GalleryItem[];
}

// TODO: Phase 2 – connect to API
export async function getBrands(): Promise<string[]> {
  return brands;
}

/**
 * DATA ACCESS LAYER
 * Components must import from here — never from /lib/data directly.
 * Phase 2: replace each function body with a real API call
 * (Medusa / Shopify Storefront / Supabase). Signatures stay the same.
 */
import type { Category, CategorySlug, GalleryItem, NavGroup, NavLink, Product, ProductQuery, Review, Service, SiteConfig } from "@/lib/types";
import site from "@/lib/data/site.json";
import categories from "@/lib/data/categories.json";
import navigation from "@/lib/data/navigation.json";
import productsData from "@/lib/data/products.json";
import services from "@/lib/data/services.json";
import gallery from "@/lib/data/gallery.json";
import brands from "@/lib/data/brands.json";
import sizeGuides from "@/lib/data/size-guides.json";
import bikes from "@/lib/data/bikes.json";
import { rankProducts } from "@/lib/shop/search";
import { unstable_cache } from "next/cache";
import { DB_ENABLED } from "@/lib/supabase/config";
import { productFromRow, stripAdmin } from "@/lib/supabase/map";

const DEMO_PRODUCTS = productsData as unknown as Product[];

/**
 * Live catalogue from Supabase (RLS returns only `active` products), cached and tagged
 * "products" — the admin panel calls /api/revalidate after every change so the store updates
 * within seconds. Falls back to the bundled JSON if the database is unreachable.
 */
const loadProducts = unstable_cache(
  async (): Promise<Product[]> => {
    if (!DB_ENABLED) return DEMO_PRODUCTS;
    try {
      const { supabasePublic } = await import("@/lib/supabase/server");
      const { data, error } = await supabasePublic().from("products").select("*").eq("status", "active").order("id");
      if (error) throw error;
      return (data ?? []).map((r) => stripAdmin(productFromRow(r)));
    } catch (e) {
      console.error("[products] falling back to bundled catalogue:", e);
      return DEMO_PRODUCTS;
    }
  },
  ["products-v1"],
  { tags: ["products"], revalidate: 600 }
);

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
  const PRODUCTS = await loadProducts();
  return (categories as Category[]).map((c) => ({ ...c, count: PRODUCTS.filter((p) => p.category === c.slug).length }));
}

// TODO: Phase 2 – connect to API
export async function getProducts(q: ProductQuery = {}): Promise<Product[]> {
  const PRODUCTS = await loadProducts();
  let list = PRODUCTS;
  if (q.category) list = list.filter((p) => p.category === q.category);
  if (q.tag) list = list.filter((p) => p.tags.includes(q.tag!));
  if (q.brand) list = list.filter((p) => p.brand === q.brand);
  if (q.exclude) list = list.filter((p) => !q.exclude!.includes(p.id));
  return q.limit ? list.slice(0, q.limit) : list;
}

// TODO: Phase 2 – connect to API
export async function getProduct(slug: string): Promise<Product | null> {
  const PRODUCTS = await loadProducts();
  return PRODUCTS.find((p) => p.slug === slug) ?? null;
}

// TODO: Phase 2 – connect to API (merchandising)
export async function getFeaturedProduct(): Promise<Product> {
  const PRODUCTS = await loadProducts();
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

// TODO: Phase 2 – connect to API (search endpoint / Algolia / Meilisearch)
export async function searchProducts(query: string, limit = 8): Promise<Product[]> {
  const PRODUCTS = await loadProducts();
  return rankProducts(PRODUCTS, query, limit);
}

// TODO: Phase 2 – connect to API (recommendations)
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const PRODUCTS = await loadProducts();
  const same = PRODUCTS.filter((p) => p.id !== product.id && p.category === product.category);
  const other = PRODUCTS.filter((p) => p.id !== product.id && p.category !== product.category && p.tags.some((t) => product.tags.includes(t)));
  return [...same, ...other].slice(0, limit);
}

// TODO: Phase 2 – connect to API (bundles / order co-occurrence)
export async function getFrequentlyBoughtTogether(product: Product): Promise<Product[]> {
  const PRODUCTS = await loadProducts();
  const pairs: Record<string, string[]> = {
    helmets: ["riding-gear", "accessories"],
    "riding-gear": ["helmets", "riding-gear"],
    "spare-parts": ["spare-parts", "accessories"],
    accessories: ["accessories", "spare-parts"],
    apparel: ["apparel", "accessories"],
  };
  const want = pairs[product.category];
  const picks: Product[] = [];
  for (const cat of want) {
    const p = PRODUCTS.find((x) => x.category === cat && x.id !== product.id && !picks.includes(x) && x.stock > 0);
    if (p) picks.push(p);
  }
  return picks;
}

const NAMES = [["Arjun", "Kochi"], ["Nikhil", "Thiruvananthapuram"], ["Sreya", "Kozhikode"], ["Rahul", "Bengaluru"], ["Fathima", "Thrissur"], ["Vishnu", "Kollam"], ["Aditya", "Chennai"], ["Meera", "Kottayam"]];
const BIKES = ["KTM 390 Duke", "Triumph Street Triple", "Kawasaki Z900", "RE Interceptor 650", "BMW G 310 R", "Ninja 650"];
const LINES = [
  ["Worth every rupee", "Fit and finish are spot on. Used it through a full monsoon week — no complaints."],
  ["Excellent quality", "Feels premium in hand and the team at Sector 46 helped me pick the right size."],
  ["Great for touring", "Did Trivandrum to Munnar and back. Comfortable all day, zero fatigue."],
  ["Solid upgrade", "Noticeable difference from stock. Fitment was straightforward."],
  ["Runs slightly small", "Quality is great but I'd size up if you're between sizes."],
];

// TODO: Phase 2 – connect to API (reviews provider)
export async function getReviews(product: Product, limit = 4): Promise<Review[]> {
  const seed = [...product.id].reduce((n, c) => n + c.charCodeAt(0), 0);
  return Array.from({ length: limit }, (_, i) => {
    const [author, city] = NAMES[(seed + i * 3) % NAMES.length];
    const [title, body] = LINES[(seed + i) % LINES.length];
    const rating = i === limit - 1 && product.rating < 4.6 ? 4 : 5 - ((seed + i) % 3 === 0 ? 1 : 0);
    const d = new Date(2026, 10 - i, 3 + ((seed * (i + 1)) % 24));
    return {
      id: `${product.id}-r${i}`,
      author,
      city,
      rating,
      title,
      body,
      date: d.toISOString().slice(0, 10),
      verified: (seed + i) % 4 !== 0,
      bike: BIKES[(seed + i * 5) % BIKES.length],
    };
  });
}

export type SizeGuide = { title: string; note: string; columns: string[]; rows: string[][] };

// TODO: Phase 2 – connect to API (CMS)
export async function getSizeGuide(product: Product): Promise<SizeGuide | null> {
  const g = sizeGuides as Record<string, SizeGuide>;
  if (product.category === "helmets") return g.helmets;
  if (product.category === "riding-gear") return g[product.subcategory] ?? null;
  if (product.category === "apparel" && product.sizes.length > 1) return g.jackets;
  return null;
}

export async function getAllProductSlugs(): Promise<string[]> {
  const PRODUCTS = await loadProducts();
  return PRODUCTS.map((p) => p.slug);
}

export type BikeCatalog = Record<string, string[]>;

// TODO: Phase 2 – connect to API (vehicle fitment database)
export async function getBikeCatalog(): Promise<BikeCatalog> {
  return bikes as BikeCatalog;
}

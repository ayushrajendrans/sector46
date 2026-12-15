/**
 * DATA ACCESS LAYER
 * Components must import from here — never from /lib/data directly.
 * Phase 2: replace each function body with a real API call
 * (Medusa / Shopify Storefront / Supabase). Signatures stay the same.
 */
import type { Category, NavGroup, NavLink, SiteConfig } from "@/lib/types";
import site from "@/lib/data/site.json";
import categories from "@/lib/data/categories.json";
import navigation from "@/lib/data/navigation.json";

// TODO: Phase 2 – connect to API
export async function getSiteConfig(): Promise<SiteConfig> {
  return site as SiteConfig;
}

// TODO: Phase 2 – connect to API (CMS)
export async function getNavigation(): Promise<{ primary: NavLink[]; footer: NavGroup[] }> {
  return navigation;
}

// TODO: Phase 2 – connect to API
export async function getCategories(): Promise<Category[]> {
  return categories as Category[];
}

// Products: getProducts / getProduct / searchProducts are added in Stage 4.

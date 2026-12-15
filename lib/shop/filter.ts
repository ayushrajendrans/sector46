/**
 * Pure product filtering/sorting — used by the shop UI today and reusable server-side
 * (or replaced by backend query params) in Phase 2.
 */
import type { CategorySlug, Product } from "@/lib/types";

export type SortKey = "popular" | "newest" | "price-asc" | "price-desc";

export interface ShopFilters {
  category?: CategorySlug;
  brands: string[];
  sizes: string[];
  colors: string[];
  min?: number;
  max?: number;
  inStock: boolean;
  make?: string;
  model?: string;
  q?: string;
  sort: SortKey;
}

export const EMPTY_FILTERS: ShopFilters = { brands: [], sizes: [], colors: [], inStock: false, sort: "popular" };

export function applyFilters(list: Product[], f: ShopFilters): Product[] {
  let out = list.filter((p) => {
    if (f.category && p.category !== f.category) return false;
    if (f.brands.length && !f.brands.includes(p.brand)) return false;
    if (f.sizes.length && !p.sizes.some((s) => f.sizes.includes(s))) return false;
    if (f.colors.length && !p.colors.some((c) => f.colors.includes(c.name))) return false;
    if (f.min != null && p.price < f.min) return false;
    if (f.max != null && p.price > f.max) return false;
    if (f.inStock && p.stock <= 0) return false;
    if (f.make && !(p.compatibility ?? []).some((c) => c.make === f.make && (!f.model || c.model === f.model))) return false;
    if (f.q) {
      const q = f.q.toLowerCase();
      if (![p.name, p.brand, p.subcategory, ...p.tags].some((s) => s.toLowerCase().includes(q))) return false;
    }
    return true;
  });
  const score = (p: Product) => p.reviewCount * p.rating + (p.tags.includes("bestseller") ? 400 : 0);
  out = [...out];
  switch (f.sort) {
    case "newest":
      out.sort((a, b) => Number(b.tags.includes("new")) - Number(a.tags.includes("new")) || b.id.localeCompare(a.id));
      break;
    case "price-asc":
      out.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      out.sort((a, b) => b.price - a.price);
      break;
    default:
      out.sort((a, b) => score(b) - score(a));
  }
  return out;
}

/** Facets for the filter panel, computed from the category-scoped list. */
export function facets(list: Product[]) {
  const uniq = <T,>(a: T[]) => [...new Set(a)];
  const sizeOrder = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
  const sizes = uniq(list.flatMap((p) => p.sizes)).sort((a, b) => {
    const ia = sizeOrder.indexOf(a);
    const ib = sizeOrder.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia - ib;
    return a.localeCompare(b, undefined, { numeric: true });
  });
  const colorMap = new Map<string, string>();
  list.forEach((p) => p.colors.forEach((c) => colorMap.set(c.name, c.hex)));
  const compat = new Map<string, Set<string>>();
  list.forEach((p) => (p.compatibility ?? []).forEach((c) => compat.set(c.make, (compat.get(c.make) ?? new Set()).add(c.model))));
  const prices = list.map((p) => p.price);
  return {
    brands: uniq(list.map((p) => p.brand)).sort(),
    sizes,
    colors: [...colorMap].map(([name, hex]) => ({ name, hex })),
    makes: [...compat].map(([make, models]) => ({ make, models: [...models].sort() })).sort((a, b) => a.make.localeCompare(b.make)),
    priceMin: prices.length ? Math.min(...prices) : 0,
    priceMax: prices.length ? Math.max(...prices) : 0,
  };
}

export function filtersToParams(f: ShopFilters) {
  const p = new URLSearchParams();
  if (f.brands.length) p.set("brand", f.brands.join(","));
  if (f.sizes.length) p.set("size", f.sizes.join(","));
  if (f.colors.length) p.set("color", f.colors.join(","));
  if (f.min != null) p.set("min", String(f.min));
  if (f.max != null) p.set("max", String(f.max));
  if (f.inStock) p.set("stock", "1");
  if (f.make) p.set("make", f.make);
  if (f.model) p.set("model", f.model);
  if (f.q) p.set("q", f.q);
  if (f.sort !== "popular") p.set("sort", f.sort);
  return p;
}

export function paramsToFilters(sp: Record<string, string | string[] | undefined>, category?: CategorySlug): ShopFilters {
  const get = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const list = (k: string) => (get(k)?.split(",").filter(Boolean) ?? []);
  const num = (k: string) => (get(k) != null && !isNaN(Number(get(k))) ? Number(get(k)) : undefined);
  const sort = get("sort") as SortKey | undefined;
  return {
    category,
    brands: list("brand"),
    sizes: list("size"),
    colors: list("color"),
    min: num("min"),
    max: num("max"),
    inStock: get("stock") === "1",
    make: get("make"),
    model: get("model"),
    q: get("q"),
    sort: sort && ["popular", "newest", "price-asc", "price-desc"].includes(sort) ? sort : "popular",
  };
}

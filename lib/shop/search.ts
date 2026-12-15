import type { Product } from "@/lib/types";

/** Simple weighted keyword search (all words must match). Phase 2: swap for a search API. */
export function rankProducts(list: Product[], query: string, limit = 8): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  return list
    .map((p) => {
      const name = p.name.toLowerCase();
      const hay = [p.name, p.brand, p.category.replace("-", " "), p.subcategory, ...p.tags, ...(p.compatibility ?? []).map((c) => `${c.make} ${c.model}`)].join(" ").toLowerCase();
      let score = 0;
      for (const w of words) {
        if (!hay.includes(w)) return { p, score: -1 };
        score += name.includes(w) ? 3 : 1;
        if (name.startsWith(w) || p.brand.toLowerCase().startsWith(w)) score += 2;
      }
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

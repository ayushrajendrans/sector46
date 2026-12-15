import type { MetadataRoute } from "next";
import { getAllProductSlugs, getCategories } from "@/lib/api";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sector46.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [slugs, cats] = await Promise.all([getAllProductSlugs(), getCategories()]);
  const now = new Date();
  const statics = ["", "/shop", "/services", "/about", "/contact"].map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, priority: p ? 0.8 : 1 }));
  return [
    ...statics,
    ...cats.map((c) => ({ url: `${SITE_URL}/shop/${c.slug}`, lastModified: now, priority: 0.7 })),
    ...slugs.map((s) => ({ url: `${SITE_URL}/product/${s}`, lastModified: now, priority: 0.6 })),
  ];
}

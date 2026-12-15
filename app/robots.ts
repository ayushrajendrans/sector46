import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sector46.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/account", "/wishlist", "/order-success", "/styleguide", "/api/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

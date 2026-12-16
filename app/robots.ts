import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sector46.vercel.app";

// Pre-launch: the preview has mock products and placeholder contact details, so keep it out of search
// engines until NEXT_PUBLIC_ALLOW_INDEXING=true is set in Vercel at launch.
const INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";

export default function robots(): MetadataRoute.Robots {
  if (!INDEXING) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/checkout", "/account", "/wishlist", "/order-success", "/styleguide", "/api/", "/admin"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

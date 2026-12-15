import { NextResponse } from "next/server";
import { searchProducts } from "@/lib/api";

/** GET /api/search?q=… — instant search. Phase 2: proxy to the commerce/search backend. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const results = (await searchProducts(q, 8)).map((p) => ({ id: p.id, slug: p.slug, name: p.name, brand: p.brand, price: p.price, image: p.images[0] }));
  return NextResponse.json({ q, results }, { headers: { "Cache-Control": "public, max-age=60" } });
}

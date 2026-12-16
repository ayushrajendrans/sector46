import type { Metadata } from "next";
import { getProducts } from "@/lib/api";
import { WishlistView } from "@/components/pages/WishlistView";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };

export default async function WishlistPage() {
  return <WishlistView products={await getProducts()} />;
}

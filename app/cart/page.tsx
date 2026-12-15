import type { Metadata } from "next";
import { getProducts } from "@/lib/api";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = { title: "Cart", robots: { index: false } };

export default async function CartPage() {
  const suggestions = await getProducts({ tag: "bestseller", limit: 4 });
  return <CartView suggestions={suggestions} />;
}

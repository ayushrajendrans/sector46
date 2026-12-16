import type { Metadata } from "next";
import { getProducts } from "@/lib/api";
import { Account } from "@/components/pages/Account";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage() {
  const sample = await getProducts({ tag: "bestseller", limit: 2 });
  return <Account sample={sample} />;
}

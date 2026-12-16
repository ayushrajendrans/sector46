import { ProductEditor } from "@/components/admin/ProductEditor";
export const metadata = { title: "Edit product" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductEditor id={id} />;
}

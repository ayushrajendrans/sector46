import { StagePlaceholder } from "@/components/sections/StagePlaceholder";

export const metadata = { title: "Product" };
export const dynamicParams = true;
// TODO Stage 4: replace with the real page.
export default function Page() {
  return <StagePlaceholder title="Product" stage={4} />;
}

import { notFound } from "next/navigation";

// Unknown storefront URLs render the on-brand 404 inside the store layout.
export default function Missing() {
  notFound();
}

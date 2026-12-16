import type { Metadata } from "next";
import { LegalPage } from "@/components/pages/LegalPage";

export const metadata: Metadata = { title: "Terms & conditions" };

export default function Page() {
  return (
    <LegalPage
      label="Terms"
      title="Terms & conditions"
      updated="December 2026"
      sections={[
        { h: "Orders & pricing", p: "All prices are in Indian Rupees and include GST. We confirm every order by email; we may cancel and refund if an item is mis-priced or unavailable." },
        { h: "Shipping", p: "Orders ship from Thiruvananthapuram within 24 hours on working days. Delivery times are estimates provided by our courier partners." },
        { h: "Returns", p: "Unused gear and apparel with tags may be returned within 7 days. Electrical items and parts that have been fitted are non-returnable." },
        { h: "Service bookings", p: "Booking requests are confirmed by phone. Work only begins after you approve the itemised quote. Workmanship is covered for 1,000 km or 30 days." },
      ]}
    />
  );
}

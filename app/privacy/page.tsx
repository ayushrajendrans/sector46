import type { Metadata } from "next";
import { LegalPage } from "@/components/pages/LegalPage";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return (
    <LegalPage
      label="Privacy"
      title="Privacy policy"
      updated="December 2026"
      sections={[
        { h: "What we collect", p: "Contact details you give us (name, email, mobile, address), order and service history, and basic analytics about how the site is used." },
        { h: "How we use it", p: "To fulfil orders and service bookings, send delivery and service updates (including on WhatsApp), and — only if you opt in — news about drops and offers." },
        { h: "Payments", p: "Payments are processed by Razorpay. SECTOR 46 never sees or stores your full card details." },
        { h: "Your choices", p: "You can request a copy of your data, ask us to correct it, or delete your account at any time by emailing us." },
      ]}
    />
  );
}

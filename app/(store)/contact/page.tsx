import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/api";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { RevealText } from "@/components/ui/Reveal";
import { ContactForm } from "@/components/pages/ContactForm";
import { SPattern } from "@/components/ui/SPattern";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Contact & visit the garage",
  description: "Visit SECTOR 46 in Thiruvananthapuram, call, email or WhatsApp us. Opening hours, directions and shipping & returns help.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const site = await getSiteConfig();
  const a = site.address;
  const addr = `${a.line1}, ${a.line2}, ${a.city} ${a.pin}, ${a.state}`;
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`SECTOR 46 ${addr}`)}`;
  const wa = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent("Hi SECTOR 46 👋 I have a question about…")}`;

  return (
    <div className="pb-24" style={{ paddingTop: "calc(var(--header-h) + 3rem)" }}>
      <div className="container-x">
        <SectionLabel sub="We reply within one working day">Contact</SectionLabel>
        <RevealText as="h1" text="Talk to the garage" highlight={["garage"]} className="h1 mt-6 !text-[clamp(2.6rem,7vw,7rem)]" />

        <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-10">
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={wa} size="lg" target="_blank" rel="noreferrer" icon={<span aria-hidden>↗</span>}>
                WhatsApp us
              </ButtonLink>
              <ButtonLink href={`tel:${site.phone.replace(/\s/g, "")}`} size="lg" variant="outline">
                Call {site.phone}
              </ButtonLink>
            </div>
            <Block title="Visit">
              <address className="not-italic">{addr}</address>
              <a href={maps} target="_blank" rel="noreferrer" className="mt-2 inline-block text-lime underline underline-offset-4">Get directions ↗</a>
            </Block>
            <Block title="Hours">
              <dl className="space-y-1">
                {site.hours.map((h) => (
                  <div key={h.days} className="flex gap-4">
                    <dt className="w-28 text-white">{h.days}</dt>
                    <dd>{h.time}</dd>
                  </div>
                ))}
              </dl>
            </Block>
            <Block title="Email">
              <a href={`mailto:${site.email}`} className="text-white hover:text-lime">{site.email}</a>
            </Block>
            <div id="shipping" className="scroll-mt-28">
              <Block title="Shipping & returns">
                <ul className="space-y-1.5 text-[14px]">
                  <li>✦ Free shipping over ₹4,999, else ₹149 flat. COD available.</li>
                  <li>✦ Kerala 1–3 days · rest of India 3–7 days.</li>
                  <li>✦ 7-day returns on unused gear; free size exchange on helmets & gear.</li>
                  <li>✦ Electrical and fitted parts are non-returnable.</li>
                </ul>
              </Block>
            </div>
          </div>

          <div className="space-y-6">
            {/* Map placeholder — Phase 2: Google Maps embed (needs API key) */}
            <a
              href={maps}
              target="_blank"
              rel="noreferrer"
              className="cut-tl-br group relative block aspect-[16/9] overflow-hidden bg-ink-800 [--cut:26px]"
              aria-label="Open SECTOR 46 location in Google Maps"
            >
              <SPattern opacity={0.07} scale={0.05} />
              <svg aria-hidden className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 800 450" preserveAspectRatio="none">
                <path d="M-20 300 C150 260 260 330 420 250 S700 120 820 160" stroke="#fff" strokeOpacity=".25" strokeWidth="14" fill="none" />
                <path d="M120 -20 L260 470" stroke="#fff" strokeOpacity=".15" strokeWidth="8" />
                <path d="M520 -20 C480 150 560 300 500 470" stroke="#fff" strokeOpacity=".15" strokeWidth="6" fill="none" />
                <path d="M-20 300 C150 260 260 330 420 250 S700 120 820 160" stroke="#EFF952" strokeWidth="3" fill="none" strokeDasharray="10 12" />
              </svg>
              <span className="absolute left-[52%] top-[52%] -translate-x-1/2 -translate-y-full">
                <span className="relative block h-10 w-10 rotate-45 bg-lime shadow-[0_0_40px_rgba(239,249,82,.6)]">
                  <span className="absolute inset-3 bg-black" />
                </span>
              </span>
              <span className="label absolute bottom-4 left-4 bg-black/70 px-3 py-2 text-white transition-colors group-hover:bg-lime group-hover:text-black">
                Open in Google Maps ↗
              </span>
            </a>
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="label mb-3 flex items-center gap-2">
        <span aria-hidden className="h-3 w-[3px] bg-lime" />
        {title}
      </p>
      <div className="text-[15px] leading-relaxed text-white/70">{children}</div>
    </div>
  );
}

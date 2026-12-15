"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useUI } from "@/store/ui";
import { SPattern } from "@/components/ui/SPattern";
import { ButtonLink } from "@/components/ui/Button";
import type { NavLink, SiteConfig } from "@/lib/types";

const extra: NavLink[] = [
  { label: "Accessories", href: "/shop/accessories" },
  { label: "Apparel", href: "/shop/apparel" },
  { label: "Contact", href: "/contact" },
];

export function MobileMenu({ nav, site }: { nav: NavLink[]; site: SiteConfig }) {
  const open = useUI((s) => s.panel === "menu");
  const links = [...nav, ...extra];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-40 overflow-hidden lg:hidden"
          initial="closed"
          animate="open"
          exit="closed"
          data-lenis-prevent
        >
          {/* stripe wipe in */}
          <motion.div
            aria-hidden
            className="absolute inset-y-0 -left-1/2 w-[200%] skew-x-[-28deg] bg-lime"
            variants={{ closed: { x: "-110%" }, open: { x: "110%" } }}
            transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
          />
          <motion.div
            className="absolute inset-0 bg-black"
            variants={{ closed: { clipPath: "polygon(0 0, 0 0, -30% 100%, -30% 100%)" }, open: { clipPath: "polygon(0 0, 130% 0, 100% 100%, -30% 100%)" } }}
            transition={{ duration: 0.75, ease: [0.76, 0, 0.24, 1], delay: 0.08 }}
          >
            <SPattern opacity={0.05} scale={0.05} />
            <div className="relative flex h-full flex-col overflow-y-auto pb-8" style={{ paddingTop: "calc(var(--header-h) + 16px)" }}>
              <nav aria-label="Mobile" className="container-x">
                <ul>
                  {links.map((l, i) => (
                    <li key={l.href} className="overflow-hidden border-b border-line">
                      <motion.div
                        variants={{ closed: { y: "110%" }, open: { y: 0 } }}
                        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.25 + i * 0.045 }}
                      >
                        <Link href={l.href} className="flex items-baseline gap-4 py-3.5 font-display text-[clamp(1.5rem,7vw,2.5rem)] font-bold uppercase leading-none tracking-tight text-white active:text-lime">
                          <span className="font-display text-[11px] font-semibold tracking-[0.2em] text-lime">{String(i + 1).padStart(2, "0")}</span>
                          {l.label}
                        </Link>
                      </motion.div>
                    </li>
                  ))}
                </ul>
              </nav>
              <motion.div
                className="container-x mt-auto pt-10"
                variants={{ closed: { opacity: 0, y: 20 }, open: { opacity: 1, y: 0 } }}
                transition={{ duration: 0.6, delay: 0.6 }}
              >
                <ButtonLink href="/services#book" size="lg" className="w-full">Book a Service</ButtonLink>
                <div className="mt-8 grid grid-cols-2 gap-6 text-sm text-mute">
                  <div>
                    <p className="label mb-2 text-white">Call</p>
                    <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="text-white">{site.phone}</a>
                  </div>
                  <div>
                    <p className="label mb-2 text-white">Follow</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      {site.socials.slice(0, 3).map((s) => (
                        <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="text-white">{s.label}</a>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

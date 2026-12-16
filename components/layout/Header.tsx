"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { LogoLink } from "@/components/ui/Logo";
import { BagIcon, HeartIcon, SearchIcon, UserIcon } from "@/components/ui/Icons";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { useCart, selectCount } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { useUI } from "@/store/ui";
import { useHydrated, useMediaQuery } from "@/lib/hooks";
import type { NavLink, SiteConfig } from "@/lib/types";

export function Header({ nav, site }: { nav: NavLink[]; site: SiteConfig }) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const cartCount = useCart(selectCount);
  const wishCount = useWishlist((s) => s.ids.length);
  const panel = useUI((s) => s.panel);
  const toggle = useUI((s) => s.toggle);
  const close = useUI((s) => s.close);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 240);
        last = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => close(), [pathname, close]);

  const menuOpen = panel === "menu";
  const isActive = (href: string) => (href === "/shop" ? pathname === "/shop" : pathname.startsWith(href));

  return (
    <>
      <header
        className={clsx(
          "fixed inset-x-0 top-0 z-50 transition-[transform,background-color,border-color] duration-500 ease-out-expo",
          hidden && !menuOpen ? "-translate-y-full" : "translate-y-0",
          scrolled && !menuOpen ? "border-b border-line bg-black/90 md:bg-black/75 md:backdrop-blur-xl" : "border-b border-transparent bg-transparent"
        )}
      >
        <a href="#main" className="label sr-only z-[60] bg-lime px-4 py-3 text-black focus:not-sr-only focus:absolute focus:left-4 focus:top-4">
          Skip to content
        </a>
        <div className="container-x flex items-center" style={{ height: "var(--header-h)" }}>
          {/* Logo — mark height = clear space (1× S height) top & bottom via header height */}
          <LogoLink height={isMobile ? 24 : 32} className="relative z-[61] shrink-0" />

          {/* Desktop nav — starts ≥ 1× mark height away from the logo */}
          <nav aria-label="Primary" className="ml-12 hidden lg:block xl:ml-16">
            <ul className="flex items-center gap-1">
              {nav.map((l, i) => (
                // category shortcuts only where there's room (≥1440); Shop / Garage / About always
                <li key={l.href} className={i >= 1 && i <= 3 ? "hidden xl:block" : undefined}>
                  <Link
                    href={l.href}
                    className={clsx(
                      "group relative block whitespace-nowrap px-3 py-2 font-display text-[12px] font-semibold uppercase tracking-[0.18em] transition-colors xl:px-4",
                      isActive(l.href) ? "text-lime" : "text-white/80 hover:text-white"
                    )}
                    aria-current={isActive(l.href) ? "page" : undefined}
                  >
                    {l.label}
                    <span
                      aria-hidden
                      className={clsx(
                        "absolute inset-x-3 bottom-0 flex h-[3px] origin-left skew-x-[-30deg] gap-[3px] transition-transform duration-400 ease-out-expo xl:inset-x-4",
                        isActive(l.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                      )}
                    >
                      <span className="flex-[3] bg-lime" />
                      <span className="flex-1 bg-blue" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="relative z-[61] ml-auto flex items-center gap-1 md:gap-2">
            <button
              type="button"
              onClick={() => toggle("search")}
              aria-label="Search (⌘K)"
              aria-expanded={panel === "search"}
              className="relative inline-flex h-11 w-11 items-center justify-center text-white/85 transition-colors hover:text-lime"
            >
              <SearchIcon />
            </button>
            <IconLink href="/wishlist" label="Wishlist" count={hydrated ? wishCount : 0} desktopOnly>
              <HeartIcon />
            </IconLink>
            <IconLink href="/account" label="Account" desktopOnly>
              <UserIcon />
            </IconLink>
            <button
              type="button"
              onClick={() => toggle("cart")}
              aria-label={`Cart${hydrated && cartCount ? ` (${cartCount})` : ""}`}
              aria-expanded={panel === "cart"}
              className="relative inline-flex h-11 w-11 items-center justify-center text-white/85 transition-colors hover:text-lime"
            >
              <BagIcon />
              {hydrated && !!cartCount && (
                <span className="cut-br absolute right-0.5 top-1 flex h-[18px] min-w-[18px] items-center justify-center bg-lime px-1 font-display text-[10px] font-bold leading-none text-black [--cut:5px]">
                  {cartCount > 99 ? "99" : cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggle("menu")}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="relative ml-1 flex h-11 w-11 items-center justify-center lg:hidden"
            >
              <span className="relative block h-3 w-6">
                <span
                  className={clsx(
                    "absolute left-0 top-0 h-[2px] w-6 bg-white transition-transform duration-500 ease-out-expo",
                    menuOpen && "translate-y-[5px] rotate-45 !bg-lime"
                  )}
                />
                <span
                  className={clsx(
                    "absolute bottom-0 right-0 h-[2px] bg-white transition-all duration-500 ease-out-expo",
                    menuOpen ? "w-6 -translate-y-[5px] -rotate-45 !bg-lime" : "w-4"
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </header>
      <MobileMenu nav={nav} site={site} />
    </>
  );
}

function IconLink({
  href,
  label,
  count,
  desktopOnly,
  children,
}: {
  href: string;
  label: string;
  count?: number;
  desktopOnly?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={count ? `${label} (${count})` : label}
      className={clsx("relative h-11 w-11 items-center justify-center text-white/85 transition-colors hover:text-lime", desktopOnly ? "hidden md:inline-flex" : "inline-flex")}
    >
      {children}
      {!!count && (
        <span className="cut-br absolute right-0.5 top-1 flex h-[18px] min-w-[18px] items-center justify-center bg-lime px-1 font-display text-[10px] font-bold leading-none text-black [--cut:5px]">
          {count > 99 ? "99" : count}
        </span>
      )}
    </Link>
  );
}

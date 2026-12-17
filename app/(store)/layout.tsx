import { AuthLinkForward } from "@/components/layout/AuthLinkForward";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Cursor } from "@/components/layout/Cursor";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchLauncher } from "@/components/layout/SearchLauncher";
import { Preloader } from "@/components/layout/Preloader";
import { PageTransition } from "@/components/layout/PageTransition";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getCategories, getNavigation, getSiteConfig } from "@/lib/api";

/** Storefront chrome: header, footer, smooth scroll, cursor, cart, search, preloader, page transitions. */
export default async function StoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [nav, site, categories] = await Promise.all([getNavigation(), getSiteConfig(), getCategories()]);
  return (
    <>
      <AuthLinkForward />
      <Preloader />
      <SmoothScroll>
        <Header nav={nav.primary} site={site} />
        <main id="main">{children}</main>
        <Footer groups={nav.footer} site={site} />
      </SmoothScroll>
      <PageTransition />
      <Cursor />
      <CartDrawer />
      <SearchLauncher categories={categories} />
    </>
  );
}

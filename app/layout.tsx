import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { Cursor } from "@/components/layout/Cursor";
import { Toaster } from "@/components/ui/Toaster";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchLauncher } from "@/components/layout/SearchLauncher";
import { Preloader } from "@/components/layout/Preloader";
import { PageTransition } from "@/components/layout/PageTransition";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getCategories, getNavigation, getSiteConfig } from "@/lib/api";

// Self-hosted (same files as Google Fonts) — no build-time network fetch.
const orbitron = localFont({
  src: "./fonts/Orbitron-Variable.woff2",
  variable: "--font-orbitron",
  weight: "400 900",
  display: "swap",
});
const poppins = localFont({
  src: [
    { path: "./fonts/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/poppins-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sector46.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SECTOR 46 — Master the Machine, Rule the Roads",
    template: "%s — SECTOR 46",
  },
  description:
    "Premium riding gear, performance parts and specialist servicing for high-performance motorcycles. Thiruvananthapuram, Kerala.",
  openGraph: {
    type: "website",
    siteName: "SECTOR 46",
    locale: "en_IN",
    images: [{ url: "/brand/logo-full.png", width: 900, height: 656, alt: "SECTOR 46" }],
  },
  twitter: { card: "summary_large_image" },
  // pre-launch: noindex until NEXT_PUBLIC_ALLOW_INDEXING=true (see app/robots.ts)
  robots: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true" ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [nav, site, categories] = await Promise.all([getNavigation(), getSiteConfig(), getCategories()]);
  return (
    <html lang="en-IN" className={`${orbitron.variable} ${poppins.variable}`} suppressHydrationWarning>
      <head>
        <script
          // skip the preloader on repeat visits / reduced motion before first paint
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem('s46-preloaded')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('no-preload')}catch(e){}`,
          }}
        />
      </head>
      <body>
        <Preloader />
        <SmoothScroll>
          <Header nav={nav.primary} site={site} />
          <main id="main">{children}</main>
          <Footer groups={nav.footer} site={site} />
        </SmoothScroll>
        <PageTransition />
        <Cursor />
        <Toaster />
        <CartDrawer />
        <SearchLauncher categories={categories} />
      </body>
    </html>
  );
}

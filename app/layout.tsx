import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/components/ui/Toaster";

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

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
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
        {children}
        <Toaster />
      </body>
    </html>
  );
}

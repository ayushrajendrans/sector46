// Shared domain types. Phase 2 backends (Medusa / Shopify / Supabase) map into these.

export type CategorySlug = "helmets" | "riding-gear" | "spare-parts" | "accessories" | "apparel";

export interface Category {
  slug: CategorySlug;
  name: string;
  tagline: string;
  image: string;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface NavGroup {
  title: string;
  links: NavLink[];
}

export interface SiteConfig {
  name: string;
  tagline: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: { line1: string; line2: string; city: string; state: string; pin: string; country: string };
  hours: { days: string; time: string }[];
  socials: { label: string; href: string }[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: CategorySlug;
  subcategory: string;
  price: number;
  compareAtPrice?: number | null;
  currency: "INR";
  images: string[];
  model3d?: string | null;
  sizes: string[];
  colors: { name: string; hex: string }[];
  stock: number;
  rating: number;
  reviewCount: number;
  tags: string[];
  specs: Record<string, string>;
  compatibility?: { make: string; model: string; years: number[] }[];
  description: string;
}

export interface Service {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  from: number;
  duration: string;
  image: string;
  includes: string[];
}

export interface GalleryItem {
  id: string;
  image: string;
  caption: string;
  ratio: string;
}

export interface ProductQuery {
  category?: CategorySlug;
  tag?: string;
  brand?: string;
  limit?: number;
  exclude?: string[];
}

export interface Review {
  id: string;
  author: string;
  city: string;
  rating: number;
  title: string;
  body: string;
  date: string;
  verified: boolean;
  bike?: string;
}

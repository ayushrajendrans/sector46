/**
 * Supabase connection — LIVE project "sector46-live" (contact@sector46.com's org, Mumbai).
 * The URL and publishable key are public by design — they ship in every browser bundle and
 * Row Level Security decides what they can read/write. Secret keys (service role, Razorpay,
 * Resend…) never go here: they live in Vercel env vars only.
 * To point a preview at another project, set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in Vercel.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://cenrshiffhanvgwhamvi.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_hDD7UPJC5lRvpiLaBWwi9Q_C3nS1feX";
/** Set NEXT_PUBLIC_DATA_SOURCE=demo to run on local demo data (no database). */
export const DB_ENABLED = process.env.NEXT_PUBLIC_DATA_SOURCE !== "demo";
export const PRODUCT_BUCKET = "product-images";

/** Google sign-in for customers. Flip to true once the Google provider is switched on in Supabase Auth. */
/** Google provider is on in Supabase (OAuth client "SECTOR 46 website (Supabase)", project sector46). */
export const GOOGLE_LOGIN = process.env.NEXT_PUBLIC_GOOGLE_LOGIN !== "off";

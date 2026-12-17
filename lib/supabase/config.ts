/**
 * Supabase connection (TEST project "sector46-test").
 * The URL and publishable key are public by design — they ship in every browser bundle and
 * Row Level Security decides what they can read/write. Secret keys (service role, Razorpay,
 * Resend…) never go here: they live in Vercel env vars only.
 * At launch, set NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in Vercel to the LIVE project.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://tsmrkbjnqkhzguvdnxvj.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_okIBVwu0d74JnTHvL502Ow_OIYrt2l6";
/** Set NEXT_PUBLIC_DATA_SOURCE=demo to run on local demo data (no database). */
export const DB_ENABLED = process.env.NEXT_PUBLIC_DATA_SOURCE !== "demo";
export const PRODUCT_BUCKET = "product-images";

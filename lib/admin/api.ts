"use client";
/**
 * ADMIN DATA LAYER — the only file admin screens import data/actions from.
 * Live mode (default): Supabase — email sign-in, RLS-protected reads/writes, photos in Storage.
 * Demo mode (NEXT_PUBLIC_DATA_SOURCE=demo): local mock store, nothing leaves the browser.
 * The zustand store (store/admin.ts) is the in-memory cache the screens read from.
 */
import { useAdmin } from "@/store/admin";
import { DB_ENABLED, PRODUCT_BUCKET } from "@/lib/supabase/config";
import { supabaseBrowser } from "@/lib/supabase/client";
import { mockSettings } from "@/lib/admin/mock";
import {
  bookingFromRow,
  couponFromRow,
  couponToRow,
  orderFromRow,
  orderPatchToRow,
  productFromRow,
  productToRow,
  settingsFromRow,
} from "@/lib/supabase/map";
import type { AdminCoupon, AdminCustomer, AdminOrder, AdminProduct, BookingStatus, StoreSettings } from "./types";

export const LIVE = DB_ENABLED;

// ── reads (hooks) ─────────────────────────────────────────
export const useSession = () => useAdmin((s) => s.session);
export const useLoaded = () => useAdmin((s) => s.loaded);
export const useProducts = () => useAdmin((s) => s.products);
export const useOrders = () => useAdmin((s) => s.orders);
export const useCustomers = () => useAdmin((s) => s.customers);
export const useBookings = () => useAdmin((s) => s.bookings);
export const useCoupons = () => useAdmin((s) => s.coupons);
export const useSettings = () => useAdmin((s) => s.settings);
export const useSeen = () => useAdmin((s) => s.seen);

const st = () => useAdmin.getState();
const sb = () => supabaseBrowser();
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRow = Record<string, any>;
const must = (r: { data: unknown; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
  return r.data as AnyRow & AnyRow[];
};

// ── auth ──────────────────────────────────────────────────
/** Step 1: email the owner a sign-in code (and link). */
export async function sendLoginCode(email: string) {
  if (!LIVE) return;
  const { error } = await sb().auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/admin` },
  });
  if (error) throw new Error(error.message);
}

/** Step 2: verify the 6-digit code. Throws if the email isn't an admin. */
export async function verifyLoginCode(email: string, code: string) {
  if (!LIVE) return st().login(email);
  const { error } = await sb().auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: "email" });
  if (error) throw new Error(error.message);
  await restoreSession();
}

/** Password sign-in (owner accounts created in Supabase → Authentication → Users). */
export async function signInWithPassword(email: string, password: string) {
  if (!LIVE) return st().login(email);
  const { error } = await sb().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error) throw new Error(/invalid/i.test(error.message) ? "Wrong email or password." : error.message);
  const r = await restoreSession();
  if (r !== "admin") throw new Error("That email doesn’t have admin access.");
}

/** Reads the current Supabase session, checks the admin role, then loads everything. */
export async function restoreSession(): Promise<"admin" | "not-admin" | "signed-out"> {
  if (!LIVE) return st().session ? "admin" : "signed-out";
  const { data } = await sb().auth.getSession();
  const user = data.session?.user;
  if (!user) return "signed-out";
  const { data: isAdmin } = await sb().rpc("is_admin");
  if (!isAdmin) {
    await sb().auth.signOut();
    return "not-admin";
  }
  const email = user.email ?? "";
  useAdmin.setState({ session: { email, name: email.split("@")[0].replace(/[._-]+/g, " ") } });
  await loadAll();
  return "admin";
}

export async function signOut() {
  if (LIVE) await sb().auth.signOut();
  st().logout();
}

/** @deprecated kept for older screens — use sendLoginCode/verifyLoginCode */
export const signIn = async (email: string) => st().login(email);

// ── initial load ──────────────────────────────────────────
function deriveCustomers(orders: AdminOrder[]): AdminCustomer[] {
  const map = new Map<string, AdminCustomer>();
  for (const o of [...orders].reverse()) {
    const key = o.customer.phone || o.customer.email;
    const c = map.get(key) ?? {
      id: o.customer.id,
      name: o.customer.name,
      email: o.customer.email,
      phone: o.customer.phone,
      city: o.shipping?.city ?? "",
      joinedAt: o.createdAt,
      orders: 0,
      spent: 0,
    };
    c.orders += 1;
    if (o.status !== "cancelled" && o.status !== "refunded") c.spent += o.total;
    map.set(key, c);
  }
  return [...map.values()];
}

export async function loadAll() {
  const c = sb();
  const [products, orders, bookings, coupons, settings] = await Promise.all([
    c.from("products").select("*").order("updated_at", { ascending: false }),
    c.from("orders").select("*").order("created_at", { ascending: false }).limit(1000),
    c.from("bookings").select("*").order("date", { ascending: true }),
    c.from("coupons").select("*").order("created_at", { ascending: false }),
    c.from("settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  const ord = must(orders).map(orderFromRow);
  st().hydrate({
    products: must(products).map(productFromRow),
    orders: ord,
    customers: deriveCustomers(ord),
    seen: ord.filter((o) => o.seen).map((o) => o.id),
    bookings: must(bookings).map(bookingFromRow),
    coupons: must(coupons).map(couponFromRow),
    settings: settingsFromRow(settings.data ?? null, mockSettings()),
  });
}

/** Tell the storefront to refresh its cached catalogue. */
async function refreshStore(slugs: string[] = []) {
  const { data } = await sb().auth.getSession();
  const token = data.session?.access_token;
  if (!token) return;
  await fetch("/api/revalidate", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ slugs }),
  }).catch(() => {});
}

// ── products ──────────────────────────────────────────────
export async function saveProduct(p: AdminProduct) {
  if (LIVE) {
    const row = must(await sb().from("products").upsert(productToRow(p)).select().single());
    const saved = productFromRow(row);
    useAdmin.setState((s) => ({
      products: s.products.some((x) => x.id === saved.id) ? s.products.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...s.products],
    }));
    await refreshStore([saved.slug]);
    return saved;
  }
  st().saveProduct(p);
  return p;
}

export async function deleteProducts(ids: string[]) {
  if (LIVE) {
    const slugs = st().products.filter((p) => ids.includes(p.id)).map((p) => p.slug);
    must(await sb().from("products").delete().in("id", ids));
    await refreshStore(slugs);
  }
  st().deleteProducts(ids);
}

export async function setProductsStatus(ids: string[], status: AdminProduct["status"]) {
  if (LIVE) {
    must(await sb().from("products").update({ status }).in("id", ids));
    await refreshStore(st().products.filter((p) => ids.includes(p.id)).map((p) => p.slug));
  }
  st().setProductsStatus(ids, status);
}

// ── orders ────────────────────────────────────────────────
export async function updateOrder(id: string, patch: Partial<AdminOrder>, note?: string) {
  const before = st().orders.find((o) => o.id === id);
  st().updateOrder(id, patch, note); // optimistic, also appends the timeline entry
  if (LIVE && before) {
    const after = st().orders.find((o) => o.id === id)!;
    const row = orderPatchToRow({ ...patch, timeline: after.timeline });
    const res = await sb().from("orders").update(row).eq("id", id);
    if (res.error) {
      useAdmin.setState((s) => ({ orders: s.orders.map((o) => (o.id === id ? before : o)) }));
      throw new Error(res.error.message);
    }
    // TODO: Phase 2 (step 3) – status → shipped triggers the customer "shipped" email (Resend)
  }
}

export function markOrderSeen(id: string) {
  if (st().seen.includes(id)) return;
  st().markSeen(id);
  if (LIVE) void sb().from("orders").update({ seen: true }).eq("id", id);
}

// ── bookings / coupons / settings ─────────────────────────
export async function updateBooking(id: string, status: BookingStatus) {
  if (LIVE) must(await sb().from("bookings").update({ status }).eq("id", id));
  st().updateBooking(id, status);
}

export async function saveCoupon(c: AdminCoupon) {
  if (LIVE) {
    const saved = couponFromRow(must(await sb().from("coupons").upsert(couponToRow(c)).select().single()));
    st().saveCoupon(saved);
    return;
  }
  st().saveCoupon(c);
}

export async function deleteCoupon(id: string) {
  if (LIVE) must(await sb().from("coupons").delete().eq("id", id));
  st().deleteCoupon(id);
}

export async function saveSettings(s: StoreSettings) {
  if (LIVE) must(await sb().from("settings").upsert({ id: 1, data: s, updated_at: new Date().toISOString() }));
  st().saveSettings(s);
}

export const resetDemo = () => (LIVE ? loadAll() : st().resetDemo());

// ── images ────────────────────────────────────────────────
/** Downscales to max 1600px WebP. Live: uploads to Storage and returns the public URL. */
export async function readImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const max = LIVE ? 1600 : 900;
  const s = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bitmap.width * s);
  c.height = Math.round(bitmap.height * s);
  c.getContext("2d")!.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  if (!LIVE) return c.toDataURL("image/webp", 0.82);

  const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Could not process image"))), "image/webp", 0.85));
  const path = `products/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.webp`;
  const { error } = await sb().storage.from(PRODUCT_BUCKET).upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return sb().storage.from(PRODUCT_BUCKET).getPublicUrl(path).data.publicUrl;
}

"use client";
/**
 * ADMIN DATA LAYER — the only file admin screens import data/actions from.
 * Design phase: backed by the local demo store (store/admin.ts).
 * Phase 2: re-implement these with Supabase (queries + RLS-protected mutations,
 * Storage for images, Edge Function for order emails). Screens stay unchanged.
 */
import { useAdmin } from "@/store/admin";
import type { AdminOrder, AdminProduct } from "./types";

// ── reads (hooks) ─────────────────────────────────────────
export const useSession = () => useAdmin((s) => s.session);
export const useProducts = () => useAdmin((s) => s.products);
export const useOrders = () => useAdmin((s) => s.orders);
export const useCustomers = () => useAdmin((s) => s.customers);
export const useBookings = () => useAdmin((s) => s.bookings);
export const useCoupons = () => useAdmin((s) => s.coupons);
export const useSettings = () => useAdmin((s) => s.settings);
export const useSeen = () => useAdmin((s) => s.seen);

// ── writes ────────────────────────────────────────────────
// TODO: Phase 2 – Supabase Auth (email OTP / magic link) + `is_admin` role check
export const signIn = async (email: string) => useAdmin.getState().login(email);
export const signOut = async () => useAdmin.getState().logout();

// TODO: Phase 2 – upsert into `products`, upload images to Storage bucket `product-images`
export const saveProduct = async (p: AdminProduct) => useAdmin.getState().saveProduct(p);
export const deleteProducts = async (ids: string[]) => useAdmin.getState().deleteProducts(ids);
export const setProductsStatus = async (ids: string[], status: AdminProduct["status"]) => useAdmin.getState().setProductsStatus(ids, status);

// TODO: Phase 2 – update `orders`; status → shipped triggers the customer "shipped" email
export const updateOrder = async (id: string, patch: Partial<AdminOrder>, note?: string) => useAdmin.getState().updateOrder(id, patch, note);
export const markOrderSeen = (id: string) => useAdmin.getState().markSeen(id);

export const updateBooking = async (...a: Parameters<ReturnType<typeof useAdmin.getState>["updateBooking"]>) => useAdmin.getState().updateBooking(...a);
export const saveCoupon = async (...a: Parameters<ReturnType<typeof useAdmin.getState>["saveCoupon"]>) => useAdmin.getState().saveCoupon(...a);
export const deleteCoupon = async (id: string) => useAdmin.getState().deleteCoupon(id);
export const saveSettings = async (...a: Parameters<ReturnType<typeof useAdmin.getState>["saveSettings"]>) => useAdmin.getState().saveSettings(...a);
export const resetDemo = () => useAdmin.getState().resetDemo();

// Image upload: design phase keeps a local data URL. Phase 2 → Supabase Storage public URL.
export function readImage(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => {
      // downscale to keep localStorage small
      const img = new Image();
      img.onload = () => {
        const max = 900;
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL("image/webp", 0.82));
      };
      img.onerror = rej;
      img.src = String(fr.result);
    };
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
}

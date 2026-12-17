"use client";
/**
 * Admin state for the design phase — seeded with mock data and saved in this browser only.
 * Phase 2: this store goes away; lib/admin/api.ts talks to Supabase instead.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AdminBooking, AdminCoupon, AdminCustomer, AdminOrder, AdminProduct, BookingStatus, OrderStatus, StoreSettings } from "@/lib/admin/types";
import { mockBookings, mockCoupons, mockCustomers, mockOrders, mockProducts, mockSettings } from "@/lib/admin/mock";
import { DB_ENABLED } from "@/lib/supabase/config";

interface AdminState {
  session: { email: string; name: string } | null;
  products: AdminProduct[];
  orders: AdminOrder[];
  customers: AdminCustomer[];
  bookings: AdminBooking[];
  coupons: AdminCoupon[];
  settings: StoreSettings;
  seen: string[]; // order ids the owner has opened
  /** true once real data has been loaded from the database (always true in demo mode) */
  loaded: boolean;
  hydrate: (data: Partial<Pick<AdminState, "products" | "orders" | "customers" | "bookings" | "coupons" | "settings" | "seen" | "session">>) => void;
  login: (email: string) => void;
  logout: () => void;
  saveProduct: (p: AdminProduct) => void;
  deleteProducts: (ids: string[]) => void;
  setProductsStatus: (ids: string[], status: AdminProduct["status"]) => void;
  updateOrder: (id: string, patch: Partial<AdminOrder>, note?: string) => void;
  markSeen: (id: string) => void;
  updateBooking: (id: string, status: BookingStatus) => void;
  saveCoupon: (c: AdminCoupon) => void;
  deleteCoupon: (id: string) => void;
  saveSettings: (s: StoreSettings) => void;
  resetDemo: () => void;
}

const empty = () => ({ products: [], customers: [], orders: [], bookings: [], coupons: [], settings: mockSettings(), seen: [] as string[] });

const seed = () => {
  const customers = mockCustomers();
  const orders = mockOrders(customers);
  return {
    products: mockProducts(),
    customers,
    orders,
    bookings: mockBookings(),
    coupons: mockCoupons(),
    settings: mockSettings(),
    seen: orders.slice(4).map((o) => o.id), // latest 4 show as "new"
  };
};

export const useAdmin = create<AdminState>()(
  persist(
    (set) => ({
      session: null,
      ...(DB_ENABLED ? empty() : seed()),
      loaded: !DB_ENABLED,
      hydrate: (data) => set({ ...data, loaded: true }),
      login: (email) => set({ session: { email, name: email.split("@")[0].replace(/\W/g, " ") } }),
      logout: () => set(DB_ENABLED ? { session: null, ...empty(), loaded: false } : { session: null }),
      saveProduct: (p) =>
        set((s) => {
          const exists = s.products.some((x) => x.id === p.id);
          const next = { ...p, updatedAt: new Date().toISOString() };
          return { products: exists ? s.products.map((x) => (x.id === p.id ? next : x)) : [next, ...s.products] };
        }),
      deleteProducts: (ids) => set((s) => ({ products: s.products.filter((p) => !ids.includes(p.id)) })),
      setProductsStatus: (ids, status) => set((s) => ({ products: s.products.map((p) => (ids.includes(p.id) ? { ...p, status } : p)) })),
      updateOrder: (id, patch, note) =>
        set((s) => ({
          orders: s.orders.map((o) => {
            if (o.id !== id) return o;
            const next = { ...o, ...patch };
            if (patch.status && patch.status !== o.status) next.timeline = [...o.timeline, { status: patch.status, at: new Date().toISOString(), note }];
            return next;
          }),
        })),
      markSeen: (id) => set((s) => (s.seen.includes(id) ? s : { seen: [...s.seen, id] })),
      updateBooking: (id, status) => set((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? { ...b, status } : b)) })),
      saveCoupon: (c) => set((s) => ({ coupons: s.coupons.some((x) => x.id === c.id) ? s.coupons.map((x) => (x.id === c.id ? c : x)) : [c, ...s.coupons] })),
      deleteCoupon: (id) => set((s) => ({ coupons: s.coupons.filter((c) => c.id !== id) })),
      saveSettings: (settings) => set({ settings }),
      resetDemo: () => set({ ...seed() }),
    }),
    {
      name: "s46-admin-demo",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      // live mode: nothing is cached in the browser — the database is the source of truth
      partialize: (s) => (DB_ENABLED ? {} : s),
    }
  )
);

export const STATUS_FLOW: OrderStatus[] = ["pending", "paid", "packed", "shipped", "delivered"];

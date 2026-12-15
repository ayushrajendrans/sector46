"use client";
/**
 * Client cart. Phase 2: swap persistence for a server cart (Medusa / Shopify cart id)
 * — keep this interface so UI components don't change.
 */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface CartLine {
  key: string; // productId|size|color
  productId: string;
  slug: string;
  name: string;
  brand: string;
  image: string;
  price: number;
  size?: string;
  color?: string;
  qty: number;
}

interface CartState {
  lines: CartLine[];
  add: (line: Omit<CartLine, "key" | "qty">, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

export const FREE_SHIPPING_THRESHOLD = 4999;

const keyOf = (l: Pick<CartLine, "productId" | "size" | "color">) =>
  [l.productId, l.size ?? "", l.color ?? ""].join("|");

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, qty = 1) =>
        set((s) => {
          const key = keyOf(line);
          const existing = s.lines.find((l) => l.key === key);
          if (existing) {
            return { lines: s.lines.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l)) };
          }
          return { lines: [...s.lines, { ...line, key, qty }] };
        }),
      setQty: (key, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.key !== key) : s.lines.map((l) => (l.key === key ? { ...l, qty } : l)),
        })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "s46-cart", storage: createJSONStorage(() => localStorage), version: 1 }
  )
);

export const selectCount = (s: CartState) => s.lines.reduce((n, l) => n + l.qty, 0);
export const selectSubtotal = (s: CartState) => s.lines.reduce((n, l) => n + l.qty * l.price, 0);

"use client";
/** Mock order history (localStorage). Phase 2: replace with the customer orders API. */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartLine } from "@/store/cart";

export interface Order {
  id: string;
  date: string;
  status: "Placed" | "Packed" | "Shipped" | "Delivered";
  lines: CartLine[];
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  payment: string;
  delivery: string;
  address: { name: string; line1: string; city: string; state: string; pin: string; phone: string };
  email: string;
}

interface OrdersState {
  orders: Order[];
  last?: string;
  place: (o: Order) => void;
}

export const useOrders = create<OrdersState>()(
  persist(
    (set) => ({
      orders: [],
      place: (o) => set((s) => ({ orders: [o, ...s.orders], last: o.id })),
    }),
    { name: "s46-orders", storage: createJSONStorage(() => localStorage), version: 1 }
  )
);

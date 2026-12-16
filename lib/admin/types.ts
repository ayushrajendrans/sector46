import type { Product } from "@/lib/types";

export type OrderStatus = "pending" | "paid" | "packed" | "shipped" | "delivered" | "cancelled" | "refunded";
export type PaymentMethod = "UPI" | "Card" | "Netbanking" | "COD";

export interface AdminOrderLine {
  productId: string;
  name: string;
  brand: string;
  image: string;
  size?: string;
  color?: string;
  price: number;
  qty: number;
}

export interface AdminOrder {
  id: string;
  number: string;
  createdAt: string;
  status: OrderStatus;
  payment: { method: PaymentMethod; status: "paid" | "pending" | "refunded"; ref?: string };
  customer: { id: string; name: string; email: string; phone: string };
  shipping: { line1: string; line2?: string; city: string; state: string; pin: string };
  delivery: "Standard" | "Express" | "Garage pickup";
  lines: AdminOrderLine[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  tracking?: { courier: string; awb: string };
  notes?: string;
  timeline: { status: OrderStatus; at: string; note?: string }[];
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  joinedAt: string;
  orders: number;
  spent: number;
  bike?: string;
}

export type BookingStatus = "requested" | "confirmed" | "in-progress" | "completed" | "cancelled";

export interface AdminBooking {
  id: string;
  createdAt: string;
  name: string;
  phone: string;
  bike: string;
  reg?: string;
  service: string;
  date: string;
  slot: string;
  notes?: string;
  status: BookingStatus;
}

export interface AdminCoupon {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  uses: number;
  maxUses?: number;
  expiresAt?: string;
  active: boolean;
}

export interface StoreSettings {
  storeName: string;
  orderEmail: string;
  ccEmails: string;
  phone: string;
  whatsapp: string;
  freeShippingOver: number;
  flatShipping: number;
  codEnabled: boolean;
  codFee: number;
  lowStockAt: number;
  notify: { newOrder: boolean; newBooking: boolean; lowStock: boolean; dailySummary: boolean; customerShipped: boolean };
  gstin: string;
}

export type AdminProduct = Product & { status: "active" | "draft"; updatedAt: string; sku: string };

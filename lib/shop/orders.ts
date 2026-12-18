"use client";
/**
 * Customer-facing writes. They go through two database functions (place_order / create_booking)
 * that recompute prices, stock, shipping and fees server-side — nothing the browser sends is trusted.
 */
import { supabaseBrowser } from "@/lib/supabase/client";
import { DB_ENABLED } from "@/lib/supabase/config";
import type { CartLine } from "@/store/cart";

export type PlaceOrderInput = {
  customer: { name: string; email: string; phone: string };
  shipping: { line1: string; line2?: string; city: string; state: string; pin: string };
  delivery: "standard" | "express" | "pickup";
  payment: "upi" | "card" | "netbanking" | "cod";
  lines: CartLine[];
};

export async function placeOrder(input: PlaceOrderInput): Promise<{ id: string; number: string; total: number }> {
  if (!DB_ENABLED) return { id: crypto.randomUUID(), number: `S46-${Date.now().toString().slice(-6)}`, total: 0 };
  const { data, error } = await supabaseBrowser().rpc("place_order", {
    p: { ...input, lines: input.lines.map((l) => ({ productId: l.productId, qty: l.qty, size: l.size ?? "", color: l.color ?? "" })) },
  });
  if (error) throw new Error(error.message.replace(/^.*?:\s*/, "") || "Could not place the order");
  notify("order", (data as { id: string }).id);
  return data as { id: string; number: string; total: number };
}

export async function createBooking(input: Record<string, string>): Promise<{ ref: string }> {
  if (!DB_ENABLED) return { ref: `BK-${Date.now().toString().slice(-5)}` };
  const { data, error } = await supabaseBrowser().rpc("create_booking", { p: input });
  if (error) throw new Error(error.message || "Could not send the booking");
  notify("booking", (data as { id: string }).id);
  return data as { ref: string };
}

/** Fire-and-forget: confirmation email to the customer + alert to the garage. */
function notify(kind: "order" | "booking", id?: string) {
  if (!id) return;
  fetch("/api/notify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, id }), keepalive: true }).catch(() => {});
}

"use client";
/** Customer accounts — passwordless email sign-in (Supabase Auth). Customers can read only their own orders (RLS). */
import { supabaseBrowser } from "@/lib/supabase/client";
import { DB_ENABLED } from "@/lib/supabase/config";
import type { User } from "@/store/auth";
import type { AdminOrder } from "@/lib/admin/types";
import { orderFromRow } from "@/lib/supabase/map";

const sb = () => supabaseBrowser();

export async function sendCustomerCode(email: string, name?: string) {
  if (!DB_ENABLED) return;
  const { error } = await sb().auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { shouldCreateUser: true, data: name ? { name: name.trim() } : undefined, emailRedirectTo: `${window.location.origin}/account` },
  });
  if (error) throw new Error(/rate limit/i.test(error.message) ? "Too many codes requested — please try again in a little while." : error.message);
}

/** One-tap sign-in with Google — returns to /account signed in. */
export async function signInWithGoogle() {
  if (!DB_ENABLED) return;
  const { error } = await sb().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/account`, queryParams: { prompt: "select_account" } },
  });
  if (error) throw new Error(/not enabled/i.test(error.message) ? "Google sign-in isn't available yet — please use email." : error.message);
}

export async function verifyCustomerCode(email: string, code: string) {
  if (!DB_ENABLED) return;
  const { error } = await sb().auth.verifyOtp({ email: email.trim().toLowerCase(), token: code, type: "email" });
  if (error) throw new Error(/expired|invalid/i.test(error.message) ? "That code is wrong or has expired." : error.message);
}

/** Current signed-in customer, or null. */
export async function currentCustomer(): Promise<User | null> {
  if (!DB_ENABLED) return null;
  const { data } = await sb().auth.getSession();
  const u = data.session?.user;
  if (!u) return null;
  const { data: prof } = await sb().from("profiles").select("name, phone").eq("id", u.id).maybeSingle();
  const raw = u.email ?? "";
  const phoneLogin = raw.endsWith("@phone.sector46.com");
  const email = phoneLogin ? "" : raw;
  const phone = prof?.phone || (u.user_metadata?.phone as string) || (u.phone ? `+${u.phone}` : "");
  return {
    name: prof?.name || (u.user_metadata?.name as string) || (u.user_metadata?.full_name as string) || (phoneLogin ? "Rider" : raw.split("@")[0]),
    email,
    phone,
    since: u.created_at,
  };
}

export async function myOrders(): Promise<AdminOrder[]> {
  if (!DB_ENABLED) return [];
  const { data, error } = await sb().from("orders").select("*").order("created_at", { ascending: false }).limit(50);
  if (error) return [];
  return (data ?? []).map(orderFromRow);
}

export async function signOutCustomer() {
  if (DB_ENABLED) await sb().auth.signOut();
}

export const onCustomerAuthChange = (cb: () => void) => {
  if (!DB_ENABLED) return () => {};
  const { data } = sb().auth.onAuthStateChange((ev) => {
    if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") cb();
  });
  return () => data.subscription.unsubscribe();
};

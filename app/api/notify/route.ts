/**
 * Sends order / booking emails via Resend, once per record.
 * Called by the browser right after a successful order or booking. Safe to call by anyone:
 * it only acts on records created in the last 15 minutes that haven't been emailed yet.
 * Server env: SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY (Vercel only).
 */
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { bookingAdminEmail, bookingCustomerEmail, orderAdminEmail, orderCustomerEmail, type BookingRow, type OrderRow } from "@/lib/email/templates";

export const runtime = "nodejs";
const FROM = "SECTOR 46 <orders@sector46.com>";
const FALLBACK_ADMIN = "contact@sector46.com";

async function send(to: string, mail: { subject: string; html: string }) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: FALLBACK_ADMIN, subject: mail.subject, html: mail.html }),
  });
  if (!r.ok) console.error("[notify] resend", r.status, await r.text().catch(() => ""));
  return r.ok;
}
const realEmail = (e?: string | null) => !!e && /@/.test(e) && !e.endsWith("@phone.sector46.com");

export async function POST(req: Request) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !process.env.RESEND_API_KEY) return NextResponse.json({ ok: false, reason: "not-configured" }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { kind?: string; id?: string };
  if (!body.id || !/^[0-9a-f-]{36}$/i.test(body.id) || (body.kind !== "order" && body.kind !== "booking"))
    return NextResponse.json({ ok: false }, { status: 400 });

  const db = createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const table = body.kind === "order" ? "orders" : "bookings";
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  // claim the record atomically so it's only ever emailed once
  const { data: row } = await db
    .from(table)
    .update({ notified_at: new Date().toISOString() })
    .eq("id", body.id)
    .is("notified_at", null)
    .gte("created_at", since)
    .select("*")
    .maybeSingle();
  if (!row) return NextResponse.json({ ok: true, skipped: true });

  const { data: settings } = await db.from("settings").select("data").eq("id", 1).maybeSingle();
  const admin = (settings?.data as { orderEmail?: string } | null)?.orderEmail || FALLBACK_ADMIN;

  const jobs: Promise<boolean>[] = [];
  if (body.kind === "order") {
    const o = row as unknown as OrderRow;
    if (realEmail(o.customer?.email)) jobs.push(send(o.customer.email!, orderCustomerEmail(o)));
    jobs.push(send(admin, orderAdminEmail(o)));
  } else {
    const b = row as unknown as BookingRow;
    if (realEmail(b.email)) jobs.push(send(b.email!, bookingCustomerEmail(b)));
    jobs.push(send(admin, bookingAdminEmail(b)));
  }
  const results = await Promise.all(jobs);
  return NextResponse.json({ ok: results.every(Boolean) });
}

"use client";
import { useEffect, useState } from "react";
import clsx from "clsx";
import type { AdminOrder, StoreSettings } from "@/lib/admin/types";
import { LIVE, resetDemo, saveSettings, useOrders, useSettings } from "@/lib/admin/api";
import { formatINR } from "@/lib/format";
import { toast } from "@/store/toast";
import { Btn, Card, Input, PageHeader, Toggle, fmtDate } from "@/components/admin/ui";

const SECTIONS = [
  ["store", "Store details"],
  ["notifications", "Notifications"],
  ["emails", "Email templates"],
  ["shipping", "Shipping & payments"],
  ["advanced", "Advanced"],
] as const;

export function SettingsView() {
  const saved = useSettings();
  const [s, setS] = useState<StoreSettings>(saved);
  const [sec, setSec] = useState<(typeof SECTIONS)[number][0]>("store");
  const [emailErr, setEmailErr] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => setS(saved), [saved]);
  const dirty = JSON.stringify(s) !== JSON.stringify(saved);
  const set = <K extends keyof StoreSettings>(k: K, v: StoreSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const setN = (k: keyof StoreSettings["notify"], v: boolean) => setS((x) => ({ ...x, notify: { ...x.notify, [k]: v } }));

  const save = async () => {
    const bad = [s.orderEmail, ...s.ccEmails.split(",").map((e) => e.trim()).filter(Boolean)].find((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    if (bad !== undefined) {
      setEmailErr(`“${bad || "(empty)"}” isn’t a valid email`);
      setSec("notifications");
      return;
    }
    setEmailErr("");
    await saveSettings(s);
    toast.success("Settings saved");
  };

  return (
    <>
      <PageHeader
        title="Settings"
        sub="Store details, order alerts and checkout options"
        actions={
          <>
            {dirty && <Btn variant="ghost" onClick={() => setS(saved)}>Discard</Btn>}
            <Btn variant="primary" disabled={!dirty} onClick={save}>Save changes</Btn>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:flex-col">
          {SECTIONS.map(([k, l]) => (
            <button key={k} type="button" onClick={() => setSec(k)} aria-current={sec === k ? "page" : undefined} className={clsx("h-10 shrink-0 rounded-[2px] px-3 text-left text-[13px]", sec === k ? "bg-white/[0.07] text-white" : "text-white/55 hover:text-white")}>
              {l}
            </button>
          ))}
        </nav>

        <div className="min-w-0 space-y-4">
          {sec === "store" && (
            <Card title="Store details">
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Store name" value={s.storeName} onChange={(e) => set("storeName", e.target.value)} />
                <Input label="GSTIN" value={s.gstin} onChange={(e) => set("gstin", e.target.value.toUpperCase())} hint="Printed on invoices" placeholder="32ABCDE1234F1Z5" />
                <Input label="Phone" value={s.phone} onChange={(e) => set("phone", e.target.value)} />
                <Input label="WhatsApp number" value={s.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
              </div>
            </Card>
          )}

          {sec === "notifications" && (
            <>
              <Card title="Where order alerts go">
                <div className="grid gap-4 md:grid-cols-2">
                  <Input label="Order notification email" type="email" value={s.orderEmail} onChange={(e) => { set("orderEmail", e.target.value); setEmailErr(""); }} error={emailErr} hint="Every new order lands here instantly" />
                  <Input label="Also send to (CC)" value={s.ccEmails} onChange={(e) => set("ccEmails", e.target.value)} hint="Comma-separated, e.g. manager@, accounts@" placeholder="optional" />
                </div>
              </Card>
              <Card title="Email me when">
                <div className="divide-y divide-line">
                  <div className="py-2.5"><Toggle checked={s.notify.newOrder} onChange={(v) => setN("newOrder", v)} label="A new order is placed" hint="Includes items, customer, address and payment — see preview under Email templates" /></div>
                  <div className="py-2.5"><Toggle checked={s.notify.newBooking} onChange={(v) => setN("newBooking", v)} label="Someone books a service" /></div>
                  <div className="py-2.5"><Toggle checked={s.notify.lowStock} onChange={(v) => setN("lowStock", v)} label={`A product drops to ${s.lowStockAt} or fewer`} /></div>
                  <div className="py-2.5"><Toggle checked={s.notify.dailySummary} onChange={(v) => setN("dailySummary", v)} label="Daily summary at 9 PM" hint="Sales, orders and what needs shipping tomorrow" /></div>
                </div>
              </Card>
              <Card title="Customer emails">
                <div className="divide-y divide-line">
                  <div className="py-2.5"><Toggle checked label="Order confirmation" hint="Always sent — customers need a receipt" onChange={() => toast.success("Order confirmations are always on")} /></div>
                  <div className="py-2.5"><Toggle checked={s.notify.customerShipped} onChange={(v) => setN("customerShipped", v)} label="Shipped, with tracking link" /></div>
                </div>
              </Card>
            </>
          )}

          {sec === "emails" && <EmailPreviews settings={s} />}

          {sec === "shipping" && (
            <>
              <Card title="Shipping">
                <div className="grid gap-4 md:grid-cols-3">
                  <Input label="Flat shipping fee" type="number" prefix="₹" value={s.flatShipping} onChange={(e) => set("flatShipping", Number(e.target.value))} />
                  <Input label="Free shipping over" type="number" prefix="₹" value={s.freeShippingOver} onChange={(e) => set("freeShippingOver", Number(e.target.value))} hint="0 = never free" />
                  <Input label="Low-stock alert at" type="number" value={s.lowStockAt} onChange={(e) => set("lowStockAt", Number(e.target.value))} hint="units left" />
                </div>
              </Card>
              <Card title="Payments">
                <p className="mb-4 text-[13px] text-white/55">Online payments (UPI, cards, netbanking) go through Razorpay once the backend is connected. Money settles to the owner’s bank in T+2 days.</p>
                <Toggle checked={s.codEnabled} onChange={(v) => set("codEnabled", v)} label="Cash on delivery" hint="Offer COD at checkout" />
                {s.codEnabled && <Input label="COD handling fee" type="number" prefix="₹" value={s.codFee} onChange={(e) => set("codFee", Number(e.target.value))} className="mt-3 md:max-w-[200px]" />}
              </Card>
            </>
          )}

          {sec === "advanced" && (
            <Card title={LIVE ? "Data" : "Demo data"}>
              <p className="text-[13px] text-white/60">{LIVE ? "Connected to the store database. Reload pulls the latest orders, bookings and products." : "This admin is running on sample data stored in this browser only. Reset to start the demo fresh."}</p>
              <div className="mt-4 flex gap-2">
                {confirmReset ? (
                  <>
                    <Btn variant="danger" onClick={async () => { await resetDemo(); setConfirmReset(false); toast.success(LIVE ? "Data reloaded" : "Demo data reset"); }}>{LIVE ? "Yes, reload" : "Yes, reset everything"}</Btn>
                    <Btn variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Btn>
                  </>
                ) : (
                  <Btn variant="danger" onClick={() => setConfirmReset(true)}>{LIVE ? "Reload data" : "Reset demo data"}</Btn>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

/* ── Email template previews ─────────────────────────────── */

function EmailPreviews({ settings }: { settings: StoreSettings }) {
  const orders = useOrders();
  const sample = orders.find((o) => o.lines.length > 1) ?? orders[0];
  const [t, setT] = useState<"owner" | "confirm" | "shipped">("owner");
  if (!sample) return null;
  const tabs = [
    ["owner", "New order → you"],
    ["confirm", "Order confirmed → customer"],
    ["shipped", "Shipped → customer"],
  ] as const;
  const meta = {
    owner: { to: [settings.orderEmail, settings.ccEmails].filter(Boolean).join(", "), subject: `🔔 New order ${sample.number} · ${formatINR(sample.total)} · ${sample.customer.name}` },
    confirm: { to: sample.customer.email, subject: `Your SECTOR 46 order ${sample.number} is confirmed` },
    shipped: { to: sample.customer.email, subject: `Your order ${sample.number} is on its way` },
  }[t];

  return (
    <Card title="Email templates" action={<Btn size="sm" onClick={() => toast.success("Test emails work once the backend is connected", `Will be sent to ${settings.orderEmail}`)}>Send test</Btn>}>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => (
          <button key={k} type="button" onClick={() => setT(k)} aria-pressed={t === k} className={clsx("h-9 border px-3 text-[12px] font-semibold", t === k ? "border-lime bg-lime text-black" : "border-line text-white/70 hover:border-white/40")}>{l}</button>
        ))}
      </div>
      <div className="border border-line">
        <div className="space-y-1 border-b border-line bg-ink-800 px-4 py-3 text-[12px]">
          <p><span className="inline-block w-16 text-white/45">From</span>SECTOR 46 &lt;orders@sector46.in&gt;</p>
          <p className="truncate"><span className="inline-block w-16 text-white/45">To</span>{meta.to}</p>
          <p className="truncate"><span className="inline-block w-16 text-white/45">Subject</span><b>{meta.subject}</b></p>
        </div>
        <div className="bg-[#e9e9e9] p-3 sm:p-6">
          <EmailBody kind={t} o={sample} />
        </div>
      </div>
      <p className="mt-3 text-[12px] text-white/40">Preview uses order {sample.number}. Emails are sent automatically by the backend (Resend) — no action needed from you.</p>
    </Card>
  );
}

function EmailBody({ kind, o }: { kind: "owner" | "confirm" | "shipped"; o: AdminOrder }) {
  const first = o.customer.name.split(" ")[0];
  return (
    <div className="mx-auto max-w-[560px] bg-white font-sans text-[14px] leading-relaxed text-[#111]">
      <div className="flex items-center justify-between bg-black px-6 py-4">
        <span className="font-display text-[16px] font-bold tracking-[0.12em] text-white">SECTOR <span className="text-lime">46</span></span>
        <span className="h-3 w-16 -skew-x-[28deg] bg-lime" />
      </div>
      <div className="px-6 py-6">
        {kind === "owner" && (
          <>
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#1B56E2]">New order</p>
            <h3 className="mt-1 font-display text-[22px] font-bold">{formatINR(o.total)} from {o.customer.name}</h3>
            <p className="mt-1 text-[#555]">{o.number} · {fmtDate(o.createdAt, true)} · {o.payment.method} ({o.payment.status})</p>
          </>
        )}
        {kind === "confirm" && (
          <>
            <h3 className="font-display text-[22px] font-bold">Thanks, {first}. Your order is in.</h3>
            <p className="mt-1 text-[#555]">We’re getting {o.number} ready. You’ll get another email with tracking as soon as it ships.</p>
          </>
        )}
        {kind === "shipped" && (
          <>
            <h3 className="font-display text-[22px] font-bold">It’s on the way, {first}.</h3>
            <p className="mt-1 text-[#555]">Order {o.number} left the garage via {o.tracking?.courier ?? "Delhivery"}.</p>
            <p className="mt-4 bg-[#f4f4f4] px-4 py-3 text-[13px]">Tracking number <b>{o.tracking?.awb ?? "1490 2283 5521"}</b></p>
            <span className="mt-4 inline-block bg-[#EFF952] px-5 py-2.5 text-[13px] font-bold text-black">Track package →</span>
          </>
        )}

        {kind !== "shipped" && (
          <table className="mt-5 w-full border-collapse text-[13px]">
            <tbody>
              {o.lines.map((l, i) => (
                <tr key={i} className="border-b border-[#eee]">
                  <td className="py-2.5">{l.name.startsWith(l.brand) ? l.name : `${l.brand} ${l.name}`}{l.size ? ` · ${l.size}` : ""} <span className="text-[#888]">× {l.qty}</span></td>
                  <td className="py-2.5 text-right">{formatINR(l.price * l.qty)}</td>
                </tr>
              ))}
              <tr><td className="pt-2.5 text-[#666]">Shipping</td><td className="pt-2.5 text-right">{o.shippingFee ? formatINR(o.shippingFee) : "Free"}</td></tr>
              {o.discount > 0 && <tr><td className="text-[#666]">Discount</td><td className="text-right">− {formatINR(o.discount)}</td></tr>}
              <tr className="font-bold"><td className="pt-2">Total</td><td className="pt-2 text-right">{formatINR(o.total)}</td></tr>
            </tbody>
          </table>
        )}

        <div className="mt-5 grid grid-cols-2 gap-4 text-[13px]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#888]">{kind === "owner" ? "Customer" : "Delivering to"}</p>
            <p>{o.customer.name}</p>
            {kind === "owner" && <p>{o.customer.phone}<br />{o.customer.email}</p>}
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#888]">Address</p>
            <p>{o.shipping.line1}, {o.shipping.city} {o.shipping.pin}</p>
          </div>
        </div>

        {kind === "owner" && <span className="mt-6 inline-block bg-black px-5 py-2.5 text-[13px] font-bold text-white">Open order in admin →</span>}
      </div>
      <p className="border-t border-[#eee] px-6 py-4 text-[11px] text-[#888]">SECTOR 46 · Thiruvananthapuram, Kerala · Questions? Reply to this email or WhatsApp us.</p>
    </div>
  );
}

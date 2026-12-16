"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import type { AdminOrder, OrderStatus } from "@/lib/admin/types";
import { markOrderSeen, updateOrder, useOrders, useSettings } from "@/lib/admin/api";
import { formatINR } from "@/lib/format";
import { toast } from "@/store/toast";
import { Btn, BtnLink, Card, Empty, Input, OrderBadge, PageHeader, Select, Textarea, Thumb, fmtDate } from "@/components/admin/ui";

const FLOW: OrderStatus[] = ["pending", "paid", "packed", "shipped", "delivered"];
const NEXT: Partial<Record<OrderStatus, { to: OrderStatus; label: string }>> = {
  pending: { to: "paid", label: "Mark as paid" },
  paid: { to: "packed", label: "Mark as packed" },
  packed: { to: "shipped", label: "Mark as shipped" },
  shipped: { to: "delivered", label: "Mark as delivered" },
};
const COURIERS = ["Delhivery", "Blue Dart", "DTDC", "Xpressbees", "India Post", "Shiprocket", "Own delivery"];

export function OrderDetail({ id }: { id: string }) {
  const orders = useOrders();
  const o = orders.find((x) => x.id === id);
  useEffect(() => {
    if (o) markOrderSeen(o.id);
  }, [o]);

  if (!o) return <Empty title="Order not found" action={<BtnLink href="/admin/orders" size="sm">Back to orders</BtnLink>} />;
  return <OrderView key={o.id} o={o} />;
}

function OrderView({ o }: { o: AdminOrder }) {
  const settings = useSettings();
  const [courier, setCourier] = useState(o.tracking?.courier ?? COURIERS[0]);
  const [awb, setAwb] = useState(o.tracking?.awb ?? "");
  const [awbErr, setAwbErr] = useState("");
  const [note, setNote] = useState(o.notes ?? "");
  const [cancelOpen, setCancelOpen] = useState(false);
  const next = NEXT[o.status];
  const stepIdx = FLOW.indexOf(o.status);
  const closed = o.status === "cancelled" || o.status === "refunded";
  const items = o.lines.reduce((a, l) => a + l.qty, 0);

  const advance = async () => {
    if (!next) return;
    if (next.to === "shipped") {
      if (!awb.trim()) {
        setAwbErr("Add the tracking / AWB number first");
        document.getElementById("awb")?.focus();
        return;
      }
      await updateOrder(o.id, { status: "shipped", tracking: { courier, awb: awb.trim() } }, `${courier} · ${awb.trim()}`);
      toast.success("Marked as shipped", settings.notify.customerShipped ? `${o.customer.name} will get a tracking email.` : undefined);
      return;
    }
    await updateOrder(o.id, { status: next.to, ...(next.to === "paid" ? { payment: { ...o.payment, status: "paid" } } : {}) });
    toast.success(`Order ${next.to}`);
  };

  const cancel = async (refund: boolean) => {
    await updateOrder(o.id, { status: refund ? "refunded" : "cancelled", payment: { ...o.payment, status: refund ? "refunded" : o.payment.status } }, refund ? "Refund issued" : "Cancelled by store");
    setCancelOpen(false);
    toast.success(refund ? "Order refunded" : "Order cancelled");
  };

  return (
    <>
      <div className="print:hidden">
      <PageHeader
        back={{ href: "/admin/orders", label: "Orders" }}
        title={`Order ${o.number}`}
        sub={
          <span className="inline-flex flex-wrap items-center gap-2">
            {fmtDate(o.createdAt, true)} · <OrderBadge status={o.status} /> · {items} item{items > 1 ? "s" : ""}
          </span>
        }
        actions={
          <>
            <Btn onClick={() => window.print()}>Print invoice</Btn>
            {next && !closed && <Btn variant="primary" onClick={advance}>{next.label}</Btn>}
          </>
        }
      />
      </div>

      {/* progress */}
      {!closed ? (
        <Card className="mb-4 print:hidden">
          <ol className="grid grid-cols-5 gap-1">
            {FLOW.map((s, i) => {
              const at = o.timeline.find((t) => t.status === s)?.at;
              return (
                <li key={s} className="min-w-0">
                  <span className={clsx("block h-1", i <= stepIdx ? "bg-lime" : "bg-white/10")} />
                  <p className={clsx("mt-2 truncate text-[12px] font-semibold capitalize", i <= stepIdx ? "text-white" : "text-white/40")}>{s}</p>
                  <p className="truncate text-[11px] text-white/40">{at ? fmtDate(at) : "—"}</p>
                </li>
              );
            })}
          </ol>
        </Card>
      ) : (
        <div className="mb-4 border border-[#ff6b6b]/30 bg-[#ff6b6b]/[0.06] px-5 py-3 text-[13px] text-[#ffb0b0] print:hidden">
          This order was {o.status}. {o.status === "refunded" && `${formatINR(o.total)} refunded to the customer’s ${o.payment.method}.`}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_340px] print:hidden">
        <div className="min-w-0 space-y-4">
          <Card title={`Items (${items})`} pad={false}>
            <ul>
              {o.lines.map((l, i) => (
                <li key={i} className="flex items-center gap-4 border-b border-line/60 px-5 py-3.5 last:border-0">
                  <Thumb src={l.image} size={48} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/products/${l.productId}`} className="block truncate text-[14px] font-medium hover:text-lime">{l.name}</Link>
                    <p className="mt-0.5 text-[12px] text-white/50">
                      {l.brand}
                      {l.size && ` · Size ${l.size}`}
                      {l.color && ` · ${l.color}`}
                      <span className="sm:hidden"> · Qty {l.qty}</span>
                    </p>
                  </div>
                  <p className="hidden text-[13px] text-white/60 sm:block">{formatINR(l.price)} × {l.qty}</p>
                  <p className="shrink-0 text-right sm:w-24 text-[14px] font-semibold">{formatINR(l.price * l.qty)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-5 py-4 text-[13px]">
              <Row k="Subtotal" v={formatINR(o.subtotal)} />
              <Row k={`Shipping · ${o.delivery}`} v={o.shippingFee ? formatINR(o.shippingFee) : "Free"} />
              {o.discount > 0 && <Row k="Discount" v={`− ${formatINR(o.discount)}`} accent />}
              <div className="flex justify-between border-t border-line pt-2.5 text-[15px] font-bold">
                <dt>Total</dt>
                <dd>{formatINR(o.total)}</dd>
              </div>
              <Row k={`Paid via ${o.payment.method}`} v={<span className={clsx("capitalize", o.payment.status === "paid" ? "text-lime" : "text-white/60")}>{o.payment.status}{o.payment.ref ? ` · ${o.payment.ref}` : ""}</span>} />
            </dl>
          </Card>

          {!closed && (o.status === "packed" || o.status === "paid" || o.status === "shipped" || o.status === "delivered") && o.delivery !== "Garage pickup" && (
            <Card title="Shipping & tracking">
              <div className="grid gap-3 md:grid-cols-[200px_1fr_auto] md:items-end">
                <Select label="Courier" value={courier} onChange={(e) => setCourier(e.target.value)} disabled={o.status === "delivered"}>
                  {COURIERS.map((c) => <option key={c}>{c}</option>)}
                </Select>
                <Input id="awb" label="Tracking / AWB number" value={awb} onChange={(e) => { setAwb(e.target.value); setAwbErr(""); }} error={awbErr} placeholder="e.g. 1490 2283 5521" disabled={o.status === "delivered"} />
                {(o.status === "shipped") && (
                  <Btn onClick={async () => { await updateOrder(o.id, { tracking: { courier, awb } }); toast.success("Tracking updated"); }}>Update</Btn>
                )}
              </div>
              {o.status !== "shipped" && o.status !== "delivered" && <p className="mt-3 text-[12px] text-white/45">Add the AWB, then press “Mark as shipped”. {settings.notify.customerShipped && "The customer gets an email with this tracking link."}</p>}
            </Card>
          )}

          <Card title="Timeline">
            <ol className="relative ml-1.5 space-y-5 border-l border-line pl-5">
              {[...o.timeline].reverse().map((t, i) => (
                <li key={i} className="relative">
                  <span className={clsx("absolute -left-[26px] top-1 h-2.5 w-2.5 rotate-45", i === 0 ? "bg-lime" : "bg-white/30")} />
                  <p className="text-[13px] font-medium capitalize">{t.status === "pending" ? "Order placed" : t.status}</p>
                  {t.note && <p className="text-[12px] text-white/55">{t.note}</p>}
                  <p className="text-[11px] text-white/40">{fmtDate(t.at, true)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Customer">
            <p className="text-[14px] font-medium">{o.customer.name}</p>
            <a href={`mailto:${o.customer.email}`} className="mt-1 block text-[13px] text-white/60 hover:text-lime">{o.customer.email}</a>
            <a href={`tel:${o.customer.phone}`} className="block text-[13px] text-white/60 hover:text-lime">{o.customer.phone}</a>
            <div className="mt-4 flex gap-2">
              <BtnLink href={`https://wa.me/${o.customer.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${o.customer.name.split(" ")[0]}, this is SECTOR 46 about your order ${o.number}.`)}`} size="sm" target="_blank" rel="noreferrer">WhatsApp</BtnLink>
              <BtnLink href={`tel:${o.customer.phone}`} size="sm">Call</BtnLink>
            </div>
          </Card>
          <Card title={o.delivery === "Garage pickup" ? "Pickup" : "Ship to"}>
            {o.delivery === "Garage pickup" ? (
              <p className="text-[13px] text-white/70">Customer will collect from the garage. Call when it’s ready.</p>
            ) : (
              <address className="text-[13px] not-italic leading-relaxed text-white/75">
                {o.customer.name}<br />
                {o.shipping.line1}<br />
                {o.shipping.line2 && <>{o.shipping.line2}<br /></>}
                {o.shipping.city}, {o.shipping.state} {o.shipping.pin}
              </address>
            )}
            <p className="mt-3 text-[12px] text-white/45">{o.delivery} delivery</p>
          </Card>
          <Card title="Internal note">
            <Textarea aria-label="Internal note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Only visible to staff" rows={3} />
            <Btn size="sm" className="mt-2" disabled={note === (o.notes ?? "")} onClick={async () => { await updateOrder(o.id, { notes: note }); toast.success("Note saved"); }}>Save note</Btn>
          </Card>
          {!closed && o.status !== "delivered" && (
            <Card title="Cancel order">
              {cancelOpen ? (
                <div className="space-y-2">
                  <p className="text-[13px] text-white/65">{o.payment.status === "paid" ? `Customer paid ${formatINR(o.total)}. Refund it?` : "Cancel this order?"}</p>
                  <div className="flex flex-wrap gap-2">
                    {o.payment.status === "paid" && <Btn size="sm" variant="danger" onClick={() => cancel(true)}>Cancel &amp; refund</Btn>}
                    <Btn size="sm" variant="danger" onClick={() => cancel(false)}>{o.payment.status === "paid" ? "Cancel only" : "Yes, cancel"}</Btn>
                    <Btn size="sm" variant="ghost" onClick={() => setCancelOpen(false)}>Keep order</Btn>
                  </div>
                </div>
              ) : (
                <Btn variant="danger" size="sm" onClick={() => setCancelOpen(true)}>Cancel order…</Btn>
              )}
            </Card>
          )}
        </div>
      </div>

      <Invoice o={o} gstin={settings.gstin} />
    </>
  );
}

function Row({ k, v, accent }: { k: string; v: React.ReactNode; accent?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-white/55">{k}</dt>
      <dd className={clsx(accent && "text-lime")}>{v}</dd>
    </div>
  );
}

/** Print-only tax invoice (window.print). */
function Invoice({ o, gstin }: { o: AdminOrder; gstin: string }) {
  return (
    <div className="hidden bg-white p-10 text-[12px] text-black print:block">
      <div className="flex items-start justify-between border-b-4 border-black pb-4">
        <div>
          <p className="font-display text-2xl font-bold tracking-wide">SECTOR 46</p>
          <p>Premium motorcycle garage · Thiruvananthapuram, Kerala</p>
          {gstin && <p>GSTIN: {gstin}</p>}
        </div>
        <div className="text-right">
          <p className="font-display text-lg font-bold">TAX INVOICE</p>
          <p>Invoice #{o.number.replace("#", "INV-")}</p>
          <p>{fmtDate(o.createdAt)}</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-6">
        <div>
          <p className="font-bold uppercase">Bill / ship to</p>
          <p>{o.customer.name}</p>
          <p>{o.shipping.line1}{o.shipping.line2 ? `, ${o.shipping.line2}` : ""}</p>
          <p>{o.shipping.city}, {o.shipping.state} {o.shipping.pin}</p>
          <p>{o.customer.phone} · {o.customer.email}</p>
        </div>
        <div className="text-right">
          <p className="font-bold uppercase">Payment</p>
          <p>{o.payment.method} · {o.payment.status}</p>
          {o.payment.ref && <p>Ref {o.payment.ref}</p>}
          <p>{o.delivery}</p>
        </div>
      </div>
      <table className="mt-6 w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-black text-left">
            <th className="py-2">Item</th>
            <th className="py-2 text-right">Rate</th>
            <th className="py-2 text-right">Qty</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {o.lines.map((l, i) => (
            <tr key={i} className="border-b border-black/20">
              <td className="py-2">{l.name.startsWith(l.brand) ? l.name : `${l.brand} ${l.name}`}{l.size ? ` (${l.size})` : ""}</td>
              <td className="py-2 text-right">{formatINR(l.price)}</td>
              <td className="py-2 text-right">{l.qty}</td>
              <td className="py-2 text-right">{formatINR(l.price * l.qty)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="ml-auto mt-4 w-64 space-y-1">
        <p className="flex justify-between"><span>Subtotal</span><span>{formatINR(o.subtotal)}</span></p>
        <p className="flex justify-between"><span>Shipping</span><span>{formatINR(o.shippingFee)}</span></p>
        {o.discount > 0 && <p className="flex justify-between"><span>Discount</span><span>− {formatINR(o.discount)}</span></p>}
        <p className="flex justify-between border-t-2 border-black pt-1 text-[14px] font-bold"><span>Total (incl. GST)</span><span>{formatINR(o.total)}</span></p>
      </div>
      <p className="mt-10 text-[10px] text-black/60">Prices include applicable GST. This is a computer-generated invoice. Thank you for riding with SECTOR 46.</p>
    </div>
  );
}

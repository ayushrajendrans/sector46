"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import clsx from "clsx";
import type { OrderStatus } from "@/lib/admin/types";
import { useOrders, useSeen } from "@/lib/admin/api";
import { formatINR } from "@/lib/format";
import { Btn, Card, Empty, Input, OrderBadge, PageHeader, Pill, Select, fmtDate, relTime, td, th } from "@/components/admin/ui";

const TABS: { k: "all" | "to-ship" | OrderStatus; l: string }[] = [
  { k: "all", l: "All" },
  { k: "to-ship", l: "To ship" },
  { k: "pending", l: "Pending" },
  { k: "shipped", l: "Shipped" },
  { k: "delivered", l: "Delivered" },
  { k: "cancelled", l: "Cancelled" },
  { k: "refunded", l: "Refunded" },
];
const PAGE = 20;
const toShip = (s: OrderStatus) => s === "paid" || s === "packed";

export function OrdersList() {
  const orders = useOrders();
  const seen = useSeen();
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]["k"]>("all");
  const [q, setQ] = useState("");
  const [pay, setPay] = useState("");
  const [page, setPage] = useState(0);

  const count = (k: (typeof TABS)[number]["k"]) => (k === "all" ? orders.length : k === "to-ship" ? orders.filter((o) => toShip(o.status)).length : orders.filter((o) => o.status === k).length);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (tab === "all" || (tab === "to-ship" ? toShip(o.status) : o.status === tab)) &&
        (!pay || o.payment.method === pay) &&
        (!s || `${o.number} ${o.customer.name} ${o.customer.phone} ${o.customer.email}`.toLowerCase().includes(s))
    );
  }, [orders, tab, q, pay]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const rows = list.slice(page * PAGE, page * PAGE + PAGE);

  const exportCsv = () => {
    const head = ["Order", "Date", "Customer", "Phone", "Email", "City", "Status", "Payment", "Items", "Total"];
    const body = list.map((o) => [o.number, fmtDate(o.createdAt, true), o.customer.name, o.customer.phone, o.customer.email, o.shipping.city, o.status, o.payment.method, o.lines.reduce((a, l) => a + l.qty, 0), o.total]);
    const csv = [head, ...body].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `sector46-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <>
      <PageHeader title="Orders" sub={`${orders.length} orders · ${count("to-ship")} waiting to ship`} actions={<Btn onClick={exportCsv}>Export CSV</Btn>} />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button key={t.k} type="button" onClick={() => { setTab(t.k); setPage(0); }} className={clsx("relative h-10 shrink-0 px-3 text-[13px]", tab === t.k ? "text-white" : "text-white/50 hover:text-white")}>
            {t.l} <span className="ml-1 text-white/40">{count(t.k)}</span>
            {tab === t.k && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-lime" />}
          </button>
        ))}
      </div>

      <Card pad={false}>
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row">
          <Input aria-label="Search orders" placeholder="Search order #, name, phone or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} className="md:max-w-sm md:flex-1" />
          <Select aria-label="Payment method" value={pay} onChange={(e) => { setPay(e.target.value); setPage(0); }} className="md:w-44">
            <option value="">All payments</option>
            <option>UPI</option>
            <option>Card</option>
            <option>Netbanking</option>
            <option>COD</option>
          </Select>
        </div>

        {rows.length === 0 ? (
          <Empty title="No orders here" body="Orders matching this filter will show up here." />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-[13px]">
                <thead className="border-b border-line">
                  <tr>
                    <th className={th}>Order</th>
                    <th className={th}>Date</th>
                    <th className={th}>Customer</th>
                    <th className={th}>Payment</th>
                    <th className={th}>Status</th>
                    <th className={th}>Items</th>
                    <th className={clsx(th, "text-right")}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => {
                    const isNew = !seen.includes(o.id);
                    return (
                      <tr key={o.id} onClick={() => router.push(`/admin/orders/${o.id}`)} className={clsx("cursor-pointer border-b border-line/60 last:border-0 hover:bg-white/[0.03]", isNew && "bg-lime/[0.04]")}>
                        <td className={td}>
                          <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:text-lime" onClick={(e) => e.stopPropagation()}>{o.number}</Link>
                          {isNew && <span className="ml-2"><Pill tone="lime">New</Pill></span>}
                        </td>
                        <td className={clsx(td, "text-white/60")}>{relTime(o.createdAt)}</td>
                        <td className={td}>
                          <p>{o.customer.name}</p>
                          <p className="text-[11px] text-white/45">{o.shipping.city}</p>
                        </td>
                        <td className={td}>
                          <p>{o.payment.method}</p>
                          <p className={clsx("text-[11px] capitalize", o.payment.status === "paid" ? "text-lime" : "text-white/45")}>{o.payment.status}</p>
                        </td>
                        <td className={td}><OrderBadge status={o.status} /></td>
                        <td className={clsx(td, "text-white/60")}>{o.lines.reduce((a, l) => a + l.qty, 0)}</td>
                        <td className={clsx(td, "text-right font-semibold")}>{formatINR(o.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="md:hidden">
              {rows.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className={clsx("block border-b border-line/60 px-4 py-3", !seen.includes(o.id) && "bg-lime/[0.04]")}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold">{o.number} {!seen.includes(o.id) && <Pill tone="lime">New</Pill>}</span>
                      <span className="font-semibold">{formatINR(o.total)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-3 text-[12px] text-white/55">
                      <span className="truncate">{o.customer.name} · {relTime(o.createdAt)}</span>
                      <OrderBadge status={o.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[12px] text-white/55">
            <span>{page * PAGE + 1}–{Math.min(list.length, (page + 1) * PAGE)} of {list.length}</span>
            <div className="flex gap-2">
              <Btn size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>← Prev</Btn>
              <Btn size="sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next →</Btn>
            </div>
          </div>
        )}
      </Card>
    </>
  );
}

"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { useCustomers, useOrders } from "@/lib/admin/api";
import { formatINR } from "@/lib/format";
import { Card, Empty, Input, OrderBadge, PageHeader, Pill, Select, Stat, fmtDate, relTime, td, th } from "@/components/admin/ui";

export function CustomersView() {
  const customers = useCustomers();
  const orders = useOrders();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"spent" | "orders" | "recent">("spent");
  const [open, setOpen] = useState<string | null>(null);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return customers
      .filter((c) => !s || `${c.name} ${c.email} ${c.phone} ${c.city}`.toLowerCase().includes(s))
      .sort((a, b) => (sort === "spent" ? b.spent - a.spent : sort === "orders" ? b.orders - a.orders : b.joinedAt.localeCompare(a.joinedAt)));
  }, [customers, q, sort]);

  const repeat = customers.filter((c) => c.orders > 1).length;
  const ltv = customers.length ? customers.reduce((a, c) => a + c.spent, 0) / customers.length : 0;
  const sel = customers.find((c) => c.id === open);
  const selOrders = sel ? orders.filter((o) => o.customer.id === sel.id) : [];

  return (
    <>
      <PageHeader title="Customers" sub={`${customers.length} customers`} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Customers" value={String(customers.length)} />
        <Stat label="Repeat buyers" value={`${Math.round((repeat / Math.max(1, customers.length)) * 100)}%`} hint={`${repeat} people`} />
        <Stat label="Avg. lifetime spend" value={formatINR(Math.round(ltv))} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card pad={false}>
          <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row">
            <Input aria-label="Search customers" placeholder="Search name, phone, email or city" value={q} onChange={(e) => setQ(e.target.value)} className="md:max-w-sm md:flex-1" />
            <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="md:w-48">
              <option value="spent">Top spenders</option>
              <option value="orders">Most orders</option>
              <option value="recent">Newest</option>
            </Select>
          </div>
          {list.length === 0 ? (
            <Empty title="No customers found" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13px]">
                <thead className="border-b border-line">
                  <tr>
                    <th className={th}>Customer</th>
                    <th className={th}>City</th>
                    <th className={th}>Orders</th>
                    <th className={clsx(th, "text-right")}>Spent</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((c) => (
                    <tr key={c.id} onClick={() => setOpen(c.id)} className={clsx("cursor-pointer border-b border-line/60 last:border-0 hover:bg-white/[0.03]", open === c.id && "bg-white/[0.05]")}>
                      <td className={td}>
                        <button type="button" className="text-left" onClick={() => setOpen(c.id)}>
                          <span className="block font-medium">{c.name}</span>
                          <span className="block text-[11px] text-white/45">{c.phone}</span>
                        </button>
                      </td>
                      <td className={clsx(td, "text-white/65")}>{c.city}</td>
                      <td className={td}>{c.orders} {c.orders > 2 && <Pill tone="lime">Regular</Pill>}</td>
                      <td className={clsx(td, "text-right font-semibold")}>{formatINR(c.spent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <div className="xl:sticky xl:top-24 xl:self-start">
          {sel ? (
            <Card title="Customer profile">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue font-display text-[15px] font-bold">{sel.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}</span>
                <div>
                  <p className="text-[15px] font-medium">{sel.name}</p>
                  <p className="text-[12px] text-white/50">Customer since {fmtDate(sel.joinedAt)}</p>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-[90px_1fr] gap-y-1.5 text-[13px]">
                <dt className="text-white/45">Email</dt><dd className="truncate"><a href={`mailto:${sel.email}`} className="hover:text-lime">{sel.email}</a></dd>
                <dt className="text-white/45">Phone</dt><dd><a href={`tel:${sel.phone}`} className="hover:text-lime">{sel.phone}</a></dd>
                <dt className="text-white/45">City</dt><dd>{sel.city}</dd>
                {sel.bike && <><dt className="text-white/45">Rides</dt><dd>{sel.bike}</dd></>}
                <dt className="text-white/45">Spent</dt><dd className="font-semibold">{formatINR(sel.spent)} · {sel.orders} orders</dd>
              </dl>
              <p className="mb-2 mt-5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">Orders</p>
              <ul className="space-y-1">
                {selOrders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-2 py-1.5 text-[13px] hover:text-lime">
                      <span>{o.number} <span className="text-white/40">· {relTime(o.createdAt)}</span></span>
                      <span className="flex items-center gap-2"><OrderBadge status={o.status} /> {formatINR(o.total)}</span>
                    </Link>
                  </li>
                ))}
                {!selOrders.length && <li className="text-[13px] text-white/45">No orders yet.</li>}
              </ul>
            </Card>
          ) : (
            <Card><p className="py-10 text-center text-[13px] text-white/45">Select a customer to see their profile and orders.</p></Card>
          )}
        </div>
      </div>
    </>
  );
}

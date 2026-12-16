"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { useBookings, useOrders, useProducts, useSession, useSettings } from "@/lib/admin/api";
import { formatINR } from "@/lib/format";
import { BtnLink, Card, OrderBadge, PageHeader, Pill, Stat, Thumb, relTime, td, th } from "@/components/admin/ui";

const DAY = 86400000;
const COUNTS = (s: string) => s !== "cancelled" && s !== "refunded";

export function Dashboard() {
  const orders = useOrders();
  const products = useProducts();
  const bookings = useBookings();
  const settings = useSettings();
  const session = useSession();
  const [range, setRange] = useState<7 | 30 | 90>(30);

  const m = useMemo(() => {
    const now = Date.now();
    const inRange = (o: { createdAt: string }, from: number, to: number) => {
      const t = new Date(o.createdAt).getTime();
      return t >= from && t < to;
    };
    const cur = orders.filter((o) => COUNTS(o.status) && inRange(o, now - range * DAY, now + DAY));
    const prev = orders.filter((o) => COUNTS(o.status) && inRange(o, now - 2 * range * DAY, now - range * DAY));
    const rev = cur.reduce((a, o) => a + o.total, 0);
    const prevRev = prev.reduce((a, o) => a + o.total, 0);
    const pct = (a: number, b: number) => (b ? ((a - b) / b) * 100 : 0);

    // daily series
    const days = Array.from({ length: range }, (_, i) => {
      const start = new Date(now - (range - 1 - i) * DAY);
      start.setHours(0, 0, 0, 0);
      const s = start.getTime();
      const list = cur.filter((o) => inRange(o, s, s + DAY));
      return { date: start, revenue: list.reduce((a, o) => a + o.total, 0), orders: list.length };
    });

    // top products
    const tally = new Map<string, { name: string; image: string; qty: number; revenue: number; id: string }>();
    cur.forEach((o) =>
      o.lines.forEach((l) => {
        const t = tally.get(l.productId) ?? { name: l.name, image: l.image, qty: 0, revenue: 0, id: l.productId };
        t.qty += l.qty;
        t.revenue += l.qty * l.price;
        tally.set(l.productId, t);
      })
    );
    const top = [...tally.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

    return {
      rev,
      revDelta: pct(rev, prevRev),
      count: cur.length,
      countDelta: pct(cur.length, prev.length),
      aov: cur.length ? rev / cur.length : 0,
      aovDelta: pct(cur.length ? rev / cur.length : 0, prev.length ? prevRev / prev.length : 0),
      toShip: orders.filter((o) => o.status === "paid" || o.status === "packed" || (o.status === "pending" && o.payment.method === "COD")).length,
      days,
      top,
    };
  }, [orders, range]);

  const low = products.filter((p) => p.status === "active" && p.stock <= settings.lowStockAt).sort((a, b) => a.stock - b.stock);
  const upcoming = bookings.filter((b) => b.status === "requested" || b.status === "confirmed").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <>
      <PageHeader
        title="Dashboard"
        sub={<>{greet}, <span className="capitalize">{session?.name}</span>. Here&apos;s how the store is doing.</>}
        actions={
          <>
            <div role="group" aria-label="Date range" className="flex border border-line">
              {([7, 30, 90] as const).map((r) => (
                <button key={r} type="button" onClick={() => setRange(r)} aria-pressed={range === r} className={clsx("h-10 px-3.5 text-[12px] font-semibold", range === r ? "bg-white text-black" : "text-white/60 hover:text-white")}>
                  {r}D
                </button>
              ))}
            </div>
            <BtnLink href="/admin/products/new" variant="primary">+ Add product</BtnLink>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Revenue" value={formatINR(m.rev)} delta={m.revDelta} hint={`vs prev ${range}d`} accent />
        <Stat label="Orders" value={String(m.count)} delta={m.countDelta} hint={`vs prev ${range}d`} />
        <Stat label="Avg. order" value={formatINR(Math.round(m.aov))} delta={m.aovDelta} />
        <Stat label="To ship" value={String(m.toShip)} hint="paid / packed / COD" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card title={`Sales · last ${range} days`} action={<span className="text-[12px] text-white/45">{m.days.reduce((a, d) => a + d.orders, 0)} orders</span>}>
          <SalesChart days={m.days} />
        </Card>
        <Card title="Top products" pad={false}>
          {m.top.length ? (
            <ol>
              {m.top.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 border-b border-line/60 px-5 py-3 last:border-0">
                  <span className="w-4 font-display text-[12px] font-bold text-white/40">{i + 1}</span>
                  <Thumb src={p.image} size={34} />
                  <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1 truncate text-[13px] hover:text-lime">{p.name}</Link>
                  <div className="text-right">
                    <p className="text-[13px] font-semibold">{formatINR(p.revenue)}</p>
                    <p className="text-[11px] text-white/45">{p.qty} sold</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="p-5 text-[13px] text-white/50">No sales in this period.</p>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_360px]">
        <Card title="Recent orders" pad={false} action={<Link href="/admin/orders" className="text-[12px] text-lime hover:underline">View all</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-[13px]">
              <thead className="border-b border-line">
                <tr>
                  <th className={th}>Order</th>
                  <th className={th}>Customer</th>
                  <th className={th}>Status</th>
                  <th className={clsx(th, "text-right")}>Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 7).map((o) => (
                  <tr key={o.id} className="border-b border-line/60 last:border-0 hover:bg-white/[0.03]">
                    <td className={td}>
                      <Link href={`/admin/orders/${o.id}`} className="font-semibold hover:text-lime">{o.number}</Link>
                      <p className="text-[11px] text-white/45">{relTime(o.createdAt)}</p>
                    </td>
                    <td className={td}>{o.customer.name}</td>
                    <td className={td}><OrderBadge status={o.status} /></td>
                    <td className={clsx(td, "text-right font-semibold")}>{formatINR(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="Low stock" pad={false} action={<Pill tone={low.length ? "warn" : "lime"}>{low.length}</Pill>}>
            {low.length ? (
              <ul>
                {low.slice(0, 5).map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3 border-b border-line/60 px-5 py-2.5 last:border-0 hover:bg-white/[0.03]">
                      <span className="min-w-0 flex-1 truncate text-[13px]">{p.name}</span>
                      <Pill tone={p.stock === 0 ? "danger" : "warn"}>{p.stock === 0 ? "Out" : `${p.stock} left`}</Pill>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="p-5 text-[13px] text-white/50">Everything is well stocked.</p>
            )}
          </Card>
          <Card title="Upcoming service" pad={false} action={<Link href="/admin/bookings" className="text-[12px] text-lime hover:underline">All</Link>}>
            <ul>
              {upcoming.map((b) => (
                <li key={b.id} className="flex items-center gap-3 border-b border-line/60 px-5 py-2.5 last:border-0">
                  <div className="w-11 shrink-0 text-center">
                    <p className="font-display text-[15px] font-bold leading-none">{new Date(b.date).getDate()}</p>
                    <p className="text-[10px] uppercase text-white/45">{new Date(b.date).toLocaleString("en-IN", { month: "short" })}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px]">{b.service}</p>
                    <p className="truncate text-[11px] text-white/45">{b.name} · {b.bike}</p>
                  </div>
                  <span className="text-[11px] text-white/55">{b.slot}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function SalesChart({ days }: { days: { date: Date; revenue: number; orders: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 220, P = { l: 48, r: 8, t: 12, b: 24 };
  const max = Math.max(1, ...days.map((d) => d.revenue));
  const nice = Math.ceil(max / 5000) * 5000;
  const bw = (W - P.l - P.r) / days.length;
  const y = (v: number) => P.t + (H - P.t - P.b) * (1 - v / nice);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * nice);
  const every = Math.ceil(days.length / 7);
  const h = hover !== null ? days[hover] : null;

  return (
    <div className="relative">
      <div className="mb-3 h-10">
        {h ? (
          <>
            <p className="font-display text-xl font-bold">{formatINR(h.revenue)}</p>
            <p className="text-[12px] text-white/50">{h.date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} · {h.orders} order{h.orders === 1 ? "" : "s"}</p>
          </>
        ) : (
          <>
            <p className="font-display text-xl font-bold">{formatINR(days.reduce((a, d) => a + d.revenue, 0))}</p>
            <p className="text-[12px] text-white/50">Hover a bar for the day</p>
          </>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Daily revenue chart" onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.08)" />
            <text x={P.l - 8} y={y(t) + 3} textAnchor="end" fontSize="10" fill="rgba(255,255,255,0.45)">
              {t >= 1000 ? `₹${Math.round(t / 1000)}k` : `₹${t}`}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const x = P.l + i * bw;
          const bh = H - P.b - y(d.revenue);
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={x} y={P.t} width={bw} height={H - P.t - P.b} fill="transparent" />
              <rect x={x + bw * 0.18} y={y(d.revenue)} width={bw * 0.64} height={Math.max(bh, d.revenue ? 2 : 0)} fill={hover === i ? "#EFF952" : hover === null ? "#EFF952" : "rgba(239,249,82,0.35)"} />
              {i % every === 0 && (
                <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="10" fill="rgba(255,255,255,0.45)">
                  {d.date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

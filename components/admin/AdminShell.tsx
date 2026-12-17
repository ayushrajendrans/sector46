"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Logo } from "@/components/ui/Logo";
import { LIVE, loadAll, restoreSession, useBookings, useOrders, useProducts, useSeen, useSession, useSettings, signOut } from "@/lib/admin/api";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useAdmin as useAdminSession } from "@/store/admin";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { relTime } from "@/components/admin/ui";
import { toast } from "@/store/toast";

const I = {
  dash: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z",
  orders: "M4 4h16v4H4zM4 10h16v10H4zM9 14h6",
  products: "M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10",
  bookings: "M4 5h16v15H4zM4 10h16M9 3v4M15 3v4",
  customers: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-4 3.6-6 7-6s6.2 2 7 6M16 4a4 4 0 0 1 0 7M22 21c-.5-3-2-4.8-4-5.6",
  coupons: "M3 7h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM9 7v12",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0",
  ext: "M14 3h7v7M10 14 21 3M19 14v7H3V5h7",
  menu: "M3 6h18M3 12h18M3 18h18",
};
export function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={clsx("h-[18px] w-[18px] shrink-0", className)} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const getSessionSnapshot = () => useAdminSession.getState().session;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const session = useSession();
  const orders = useOrders();
  const products = useProducts();
  const bookings = useBookings();
  const seen = useSeen();
  const settings = useSettings();
  const [drawer, setDrawer] = useState(false);
  const isLogin = pathname === "/admin/login";

  // live: pick up new orders/bookings every 30 s while the panel is open
  useEffect(() => {
    if (!LIVE || !session) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") loadAll().catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, [session]);

  // any failed save/upload surfaces as a toast instead of failing silently
  useEffect(() => {
    const onErr = (e: PromiseRejectionEvent) => {
      const msg = e.reason instanceof Error ? e.reason.message : String(e.reason ?? "Something went wrong");
      toast.success("Couldn’t save", msg.includes("duplicate key") ? "Another item already uses that name, slug or code." : msg);
    };
    window.addEventListener("unhandledrejection", onErr);
    return () => window.removeEventListener("unhandledrejection", onErr);
  }, []);

  // live: check the Supabase session (also picks up magic-link sign-ins), then load data
  const [checked, setChecked] = useState(!LIVE);
  useEffect(() => {
    if (!LIVE || isLogin) return;
    let alive = true;
    const run = () =>
      restoreSession()
        .then((r) => {
          if (!alive) return;
          if (r !== "admin") router.replace(`/admin/login?next=${encodeURIComponent(pathname)}${r === "not-admin" ? "&e=not-admin" : ""}`);
          setChecked(true);
        })
        .catch(() => alive && setChecked(true));
    if (!session) run();
    else setChecked(true);
    const { data: sub } = supabaseBrowser().auth.onAuthStateChange((ev) => {
      if (ev === "SIGNED_IN" && !getSessionSnapshot()) run();
      if (ev === "SIGNED_OUT") router.replace("/admin/login");
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLogin]);

  useEffect(() => {
    if (!LIVE && hydrated && !session && !isLogin) router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
  }, [hydrated, session, isLogin, pathname, router]);
  useEffect(() => setDrawer(false), [pathname]);

  const newOrders = orders.filter((o) => !seen.includes(o.id));
  const pendingBookings = bookings.filter((b) => b.status === "requested").length;
  const lowStock = products.filter((p) => p.status === "active" && p.stock <= settings.lowStockAt).length;

  if (isLogin) return <>{children}</>;
  if (!hydrated || !checked || !session)
    return (
      <div className="flex min-h-svh items-center justify-center">
        <span className="h-8 w-8 animate-spin border-2 border-lime border-t-transparent" aria-label="Loading" />
      </div>
    );

  const nav = [
    { href: "/admin", label: "Dashboard", icon: I.dash, exact: true },
    { href: "/admin/orders", label: "Orders", icon: I.orders, badge: newOrders.length },
    { href: "/admin/products", label: "Products", icon: I.products, badge: lowStock, badgeTone: "warn" as const },
    { href: "/admin/bookings", label: "Service bookings", icon: I.bookings, badge: pendingBookings },
    { href: "/admin/customers", label: "Customers", icon: I.customers },
    { href: "/admin/coupons", label: "Coupons", icon: I.coupons },
    { href: "/admin/settings", label: "Settings", icon: I.settings },
  ];
  const active = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-line px-5">
        <Logo variant="mark" height={22} />
        <span className="rounded-[2px] bg-lime px-1.5 py-0.5 font-display text-[9px] font-bold uppercase tracking-[0.18em] text-black">Admin</span>
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-0.5">
          {nav.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={active(n.href, n.exact) ? "page" : undefined}
                className={clsx(
                  "relative flex h-10 items-center gap-3 rounded-[2px] px-3 text-[14px] transition-colors",
                  active(n.href, n.exact) ? "bg-white/[0.07] text-white" : "text-white/60 hover:bg-white/[0.04] hover:text-white"
                )}
              >
                {active(n.href, n.exact) && <span aria-hidden className="absolute left-0 top-2 h-6 w-[3px] bg-lime" />}
                <Icon d={n.icon} className={active(n.href, n.exact) ? "text-lime" : ""} />
                <span className="flex-1">{n.label}</span>
                {!!n.badge && (
                  <span className={clsx("min-w-5 rounded-[2px] px-1.5 text-center text-[11px] font-bold leading-5", n.badgeTone === "warn" ? "bg-[#f5a524]/20 text-[#ffc266]" : "bg-lime text-black")}>
                    {n.badge}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-line p-4">
        <Link href="/" target="_blank" className="flex items-center gap-2 text-[13px] text-white/60 hover:text-lime">
          <Icon d={I.ext} className="h-4 w-4" /> View store
        </Link>
        <div className="mt-4 flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime font-display text-[12px] font-bold uppercase text-black">{session.name.slice(0, 1)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] capitalize">{session.name}</p>
            <p className="truncate text-[11px] text-white/45">{session.email}</p>
          </div>
          <button type="button" onClick={() => signOut().then(() => router.replace("/admin/login"))} className="text-[12px] text-white/50 hover:text-lime">
            Log out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-svh bg-black lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-svh print:!hidden border-r border-line bg-ink-900 lg:block">{sidebar}</aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/70" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] border-r border-line bg-ink-900">{sidebar}</aside>
        </div>
      )}

      <div className="min-w-0">
        <header className="print:hidden sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-line bg-black/85 px-4 backdrop-blur md:px-8">
          <button type="button" onClick={() => setDrawer(true)} className="flex h-10 w-10 items-center justify-center text-white/70 lg:hidden" aria-label="Open menu">
            <Icon d={I.menu} />
          </button>
          <span className="lg:hidden">
            <Logo variant="mark" height={18} />
          </span>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-[2px] border border-dashed border-white/15 px-2.5 py-1 text-[11px] text-white/50 md:flex">
              <span className={clsx("h-1.5 w-1.5 rounded-full", LIVE ? "bg-lime" : "bg-[#f5a524]")} /> {LIVE ? "Test database" : "Demo data · not live"}
            </span>
            <Notifications newOrders={newOrders} />
          </div>
        </header>
        <main className="px-4 py-6 md:px-8 md:py-8 print:p-0">{children}</main>
      </div>
    </div>
  );
}

function Notifications({ newOrders }: { newOrders: ReturnType<typeof useOrders> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const bookings = useBookings();
  const products = useProducts();
  const settings = useSettings();
  const items = useMemo(
    () => [
      ...newOrders.map((o) => ({ id: o.id, href: `/admin/orders/${o.id}`, title: `New order ${o.number}`, body: `${o.customer.name} · ${formatINR(o.total)}`, at: o.createdAt })),
      ...bookings.filter((b) => b.status === "requested").slice(0, 3).map((b) => ({ id: b.id, href: "/admin/bookings", title: "Service booking request", body: `${b.name} · ${b.bike}`, at: b.createdAt })),
      ...products.filter((p) => p.status === "active" && p.stock <= settings.lowStockAt).slice(0, 3).map((p) => ({ id: p.id, href: `/admin/products/${p.id}`, title: p.stock === 0 ? "Out of stock" : `Low stock · ${p.stock} left`, body: p.name, at: p.updatedAt })),
    ],
    [newOrders, bookings, products, settings.lowStockAt]
  );

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Notifications (${items.length})`} className="relative flex h-10 w-10 items-center justify-center text-white/75 hover:text-lime">
        <Icon d={I.bell} />
        {items.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-lime" />}
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-[min(360px,calc(100vw-2rem))] border border-line bg-ink-800 shadow-2xl">
          <p className="border-b border-line px-4 py-3 font-display text-[11px] font-bold uppercase tracking-[0.16em]">Notifications</p>
          <ul className="max-h-96 overflow-y-auto">
            {items.length ? (
              items.map((n) => (
                <li key={n.title + n.id}>
                  <Link href={n.href} onClick={() => setOpen(false)} className="block border-b border-line/60 px-4 py-3 hover:bg-white/[0.04]">
                    <p className="text-[13px] font-medium">{n.title}</p>
                    <p className="mt-0.5 truncate text-[12px] text-white/55">{n.body}</p>
                    <p className="mt-1 text-[11px] text-white/35">{relTime(n.at)}</p>
                  </Link>
                </li>
              ))
            ) : (
              <li className="px-4 py-8 text-center text-[13px] text-white/50">You&apos;re all caught up.</li>
            )}
          </ul>
          <p className="px-4 py-2.5 text-[11px] text-white/40">The same alerts go to your email when the store is live.</p>
        </div>
      )}
    </div>
  );
}

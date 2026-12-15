"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import clsx from "clsx";
import type { Category, Product } from "@/lib/types";
import { applyFilters, facets as getFacets, filtersToParams, type ShopFilters, type SortKey } from "@/lib/shop/filter";
import { ProductCard } from "@/components/product/ProductCard";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { formatINR } from "@/lib/format";

const PAGE = 12;
const SORTS: { key: SortKey; label: string }[] = [
  { key: "popular", label: "Most popular" },
  { key: "newest", label: "Newest" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
];

export function ShopView({
  products,
  categories,
  initial,
  title,
  intro,
}: {
  products: Product[];
  categories: (Category & { count: number })[];
  initial: ShopFilters;
  title: string;
  intro: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [f, setF] = useState<ShopFilters>(initial);
  const [shown, setShown] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [, startTransition] = useTransition();
  const sentinel = useRef<HTMLDivElement>(null);

  const scoped = useMemo(() => (f.category ? products.filter((p) => p.category === f.category) : products), [products, f.category]);
  const fx = useMemo(() => getFacets(scoped), [scoped]);
  const results = useMemo(() => applyFilters(products, f), [products, f]);
  const visible = results.slice(0, shown);

  // keep URL in sync (shareable filtered views)
  useEffect(() => {
    const qs = filtersToParams(f).toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }, [f, pathname, router]);

  // brief skeleton on every filter change (mirrors a network round-trip in Phase 2)
  const update = (patch: Partial<ShopFilters>) => {
    setLoading(true);
    setShown(PAGE);
    setF((prev) => ({ ...prev, ...patch }));
  };
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 280);
    return () => clearTimeout(t);
  }, [loading, f]);

  // infinite scroll
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown((n) => Math.min(n + PAGE, results.length)), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [results.length]);

  const toggle = (key: "brands" | "sizes" | "colors", v: string) =>
    update({ [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] } as Partial<ShopFilters>);

  const chips: { label: string; clear: () => void }[] = [
    ...f.brands.map((b) => ({ label: b, clear: () => toggle("brands", b) })),
    ...f.sizes.map((s) => ({ label: `Size ${s}`, clear: () => toggle("sizes", s) })),
    ...f.colors.map((c) => ({ label: c, clear: () => toggle("colors", c) })),
    ...(f.min != null || f.max != null ? [{ label: `${formatINR(f.min ?? fx.priceMin)} – ${formatINR(f.max ?? fx.priceMax)}`, clear: () => update({ min: undefined, max: undefined }) }] : []),
    ...(f.inStock ? [{ label: "In stock", clear: () => update({ inStock: false }) }] : []),
    ...(f.make ? [{ label: `Fits ${f.make}${f.model ? ` ${f.model}` : ""}`, clear: () => update({ make: undefined, model: undefined }) }] : []),
    ...(f.q ? [{ label: `“${f.q}”`, clear: () => update({ q: undefined }) }] : []),
  ];
  const clearAll = () => update({ brands: [], sizes: [], colors: [], min: undefined, max: undefined, inStock: false, make: undefined, model: undefined, q: undefined });

  const panel = <FilterPanel f={f} fx={fx} update={update} toggle={toggle} />;

  return (
    <div className="container-x pb-24" style={{ paddingTop: "calc(var(--header-h) + 3rem)" }}>
      {/* heading */}
      <div className="mb-10 flex flex-col gap-6 md:mb-12 md:flex-row md:items-end md:justify-between">
        <div>
          <SectionLabel sub={intro}>Shop</SectionLabel>
          <h1 className="h1 mt-6 !text-[clamp(2.4rem,6vw,6rem)]">{title}</h1>
        </div>
        <p className="label text-white/50" aria-live="polite">
          {results.length} {results.length === 1 ? "product" : "products"}
        </p>
      </div>

      {/* category tabs */}
      <nav aria-label="Categories" className="-mx-[var(--gutter)] mb-8 overflow-x-auto px-[var(--gutter)] [scrollbar-width:none]">
        <ul className="flex w-max gap-2">
          <li>
            <CatTab href="/shop" active={!f.category} label="All" count={products.length} />
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <CatTab href={`/shop/${c.slug}`} active={f.category === c.slug} label={c.name} count={c.count} />
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[280px_1fr]">
        {/* desktop sidebar */}
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky" style={{ top: "calc(var(--header-h) + 1rem)" }}>
            {panel}
          </div>
        </aside>

        <div className="min-w-0">
          {/* toolbar */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <button
              type="button"
              onClick={() => setSheet(true)}
              className="cut-br flex h-11 items-center gap-2 bg-ink-700 px-4 font-display text-[11px] font-bold uppercase tracking-[0.16em] lg:hidden [--cut:8px]"
            >
              Filters {chips.length > 0 && <span className="bg-lime px-1.5 text-black">{chips.length}</span>}
            </button>
            <div className="flex flex-wrap gap-2">
              {chips.map((c) => (
                <button key={c.label} type="button" onClick={c.clear} className="flex items-center gap-2 border border-line px-3 py-1.5 text-[12px] text-white/80 hover:border-lime hover:text-lime">
                  {c.label} <span aria-hidden>✕</span>
                  <span className="sr-only">remove filter</span>
                </button>
              ))}
              {chips.length > 1 && (
                <button type="button" onClick={clearAll} className="label px-2 text-lime underline underline-offset-4">
                  Clear all
                </button>
              )}
            </div>
            <label className="ml-auto flex items-center gap-3">
              <span className="label text-white/50">Sort</span>
              <select
                value={f.sort}
                onChange={(e) => update({ sort: e.target.value as SortKey })}
                className="cut-br h-11 appearance-none bg-ink-700 bg-[length:10px] bg-[right_14px_center] bg-no-repeat pl-4 pr-10 font-display text-[12px] font-semibold text-white [--cut:8px]"
                style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='%23EFF952'/%3E%3C/svg%3E\")" }}
              >
                {SORTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <h2 className="sr-only">Products</h2>
          {/* grid */}
          {loading ? (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-4 2xl:grid-cols-4" aria-busy="true" aria-label="Loading products">
              {Array.from({ length: Math.min(PAGE, Math.max(3, results.length)) }, (_, i) => (
                <li key={i}>
                  <div className="skeleton cut-br aspect-[4/5] [--cut:18px]" />
                  <div className="skeleton mt-4 h-3 w-1/3" />
                  <div className="skeleton mt-2 h-4 w-3/4" />
                </li>
              ))}
            </ul>
          ) : results.length ? (
            <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-4 2xl:grid-cols-4">
              {visible.map((p, i) => (
                <motion.li key={p.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: (i % PAGE) * 0.03, ease: [0.16, 1, 0.3, 1] }}>
                  <ProductCard product={p} priority={i < 3} sizes="(max-width: 768px) 50vw, (max-width: 1440px) 28vw, 360px" />
                </motion.li>
              ))}
            </ul>
          ) : (
            <div className="cut-br flex flex-col items-center gap-5 bg-ink-800 px-6 py-20 text-center [--cut:24px]">
              <p className="h3">No machines match</p>
              <p className="max-w-sm text-white/60">Try removing a filter or two — or ask the garage, we can usually source it.</p>
              <button type="button" onClick={clearAll} className="label text-lime underline underline-offset-4">
                Clear all filters
              </button>
            </div>
          )}

          <div ref={sentinel} aria-hidden className="h-px" />
          {!loading && shown < results.length && (
            <div className="mt-12 flex justify-center">
              <button
                type="button"
                onClick={() => setShown((n) => n + PAGE)}
                className="cut-br h-12 border border-line px-8 font-display text-[11px] font-bold uppercase tracking-[0.16em] hover:border-lime hover:text-lime [--cut:10px]"
              >
                Load more ({results.length - shown})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* mobile bottom sheet */}
      <AnimatePresence>
        {sheet && (
          <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Filters">
            <button type="button" aria-label="Close filters" className="absolute inset-0 bg-black/70" onClick={() => setSheet(false)} />
            <motion.div
              className="absolute inset-x-0 bottom-0 flex max-h-[86svh] flex-col bg-ink-800"
              style={{ clipPath: "polygon(0 18px, 18px 0, 100% 0, 100% 100%, 0 100%)" }}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, i) => i.offset.y > 120 && setSheet(false)}
            >
              <div className="mx-auto mt-3 h-1 w-10 bg-white/25" aria-hidden />
              <div className="flex items-center justify-between px-5 py-3">
                <p className="label">Filters</p>
                <button type="button" onClick={() => setSheet(false)} className="h-10 w-10 text-white/60" aria-label="Close">
                  ✕
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 pb-6" data-lenis-prevent>
                {panel}
              </div>
              <div className="flex gap-3 border-t border-line p-4">
                <button type="button" onClick={clearAll} className="h-12 flex-1 border border-line font-display text-[11px] font-bold uppercase tracking-[0.16em]">
                  Clear
                </button>
                <button type="button" onClick={() => setSheet(false)} className="cut-br h-12 flex-[2] bg-lime font-display text-[11px] font-bold uppercase tracking-[0.16em] text-black [--cut:10px]">
                  Show {results.length} products
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CatTab({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "cut-br flex h-11 items-center gap-2 whitespace-nowrap px-5 font-display text-[11px] font-bold uppercase tracking-[0.16em] transition-colors [--cut:8px]",
        active ? "bg-lime text-black" : "bg-ink-700 text-white/70 hover:text-white"
      )}
    >
      {label}
      <span className={active ? "text-black/70" : "text-white/55"}>{count}</span>
    </Link>
  );
}

type Facets = ReturnType<typeof getFacets>;

function FilterPanel({
  f,
  fx,
  update,
  toggle,
}: {
  f: ShopFilters;
  fx: Facets;
  update: (p: Partial<ShopFilters>) => void;
  toggle: (k: "brands" | "sizes" | "colors", v: string) => void;
}) {
  const [lo, setLo] = useState(f.min ?? fx.priceMin);
  const [hi, setHi] = useState(f.max ?? fx.priceMax);
  useEffect(() => {
    setLo(f.min ?? fx.priceMin);
    setHi(f.max ?? fx.priceMax);
  }, [f.min, f.max, fx.priceMin, fx.priceMax]);
  const commit = () => update({ min: lo > fx.priceMin ? lo : undefined, max: hi < fx.priceMax ? hi : undefined });
  const span = Math.max(1, fx.priceMax - fx.priceMin);
  const step = span > 20000 ? 500 : 100;
  const models = fx.makes.find((m) => m.make === f.make)?.models ?? [];

  return (
    <div className="space-y-1">
      {fx.makes.length > 0 && (
        <Group title="Bike compatibility" defaultOpen>
          <div className="space-y-2">
            <Select label="Make" value={f.make ?? ""} onChange={(v) => update({ make: v || undefined, model: undefined })} options={fx.makes.map((m) => m.make)} placeholder="Any make" />
            <Select label="Model" value={f.model ?? ""} onChange={(v) => update({ model: v || undefined })} options={models} placeholder="Any model" disabled={!f.make} />
          </div>
        </Group>
      )}

      <Group title="Price" defaultOpen>
        <div className="relative h-6">
          <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-white/15" />
          <div className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-lime" style={{ left: `${((lo - fx.priceMin) / span) * 100}%`, right: `${100 - ((hi - fx.priceMin) / span) * 100}%` }} />
          <input aria-label="Minimum price" type="range" className="range absolute inset-0 w-full" min={fx.priceMin} max={fx.priceMax} step={step} value={lo} onChange={(e) => setLo(Math.min(Number(e.target.value), hi - step))} onPointerUp={commit} onKeyUp={commit} />
          <input aria-label="Maximum price" type="range" className="range absolute inset-0 w-full" min={fx.priceMin} max={fx.priceMax} step={step} value={hi} onChange={(e) => setHi(Math.max(Number(e.target.value), lo + step))} onPointerUp={commit} onKeyUp={commit} />
        </div>
        <div className="mt-3 flex justify-between font-display text-[12px] text-white/70">
          <span>{formatINR(lo)}</span>
          <span>{formatINR(hi)}</span>
        </div>
      </Group>

      <Group title="Brand" defaultOpen>
        <ul className="max-h-60 space-y-2 overflow-y-auto pr-1" data-lenis-prevent>
          {fx.brands.map((b) => (
            <li key={b}>
              <Check label={b} checked={f.brands.includes(b)} onChange={() => toggle("brands", b)} />
            </li>
          ))}
        </ul>
      </Group>

      {fx.sizes.length > 0 && (
        <Group title="Size">
          <div className="flex flex-wrap gap-2">
            {fx.sizes.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={f.sizes.includes(s)}
                onClick={() => toggle("sizes", s)}
                className={clsx("cut-br h-9 min-w-10 px-2.5 font-display text-[11px] font-semibold [--cut:6px]", f.sizes.includes(s) ? "bg-lime text-black" : "bg-ink-700 text-white/75 hover:bg-ink-600")}
              >
                {s}
              </button>
            ))}
          </div>
        </Group>
      )}

      {fx.colors.length > 0 && (
        <Group title="Colour">
          <div className="flex flex-wrap gap-2">
            {fx.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                aria-pressed={f.colors.includes(c.name)}
                onClick={() => toggle("colors", c.name)}
                title={c.name}
                className={clsx("flex items-center gap-2 border px-2.5 py-1.5 text-[12px]", f.colors.includes(c.name) ? "border-lime text-lime" : "border-line text-white/70 hover:border-white/40")}
              >
                <span className="h-3.5 w-3.5 border border-white/20" style={{ background: c.hex }} aria-hidden />
                {c.name}
              </button>
            ))}
          </div>
        </Group>
      )}

      <Group title="Availability" defaultOpen>
        <Check label="In stock only" checked={f.inStock} onChange={() => update({ inStock: !f.inStock })} />
      </Group>
    </div>
  );
}

function Group({ title, children, defaultOpen }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="group border-b border-line py-4 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between">
        <span className="label flex items-center gap-2">
          <span aria-hidden className="h-3 w-[3px] bg-lime" />
          {title}
        </span>
        <span aria-hidden className="text-white/50 transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="pt-4">{children}</div>
    </details>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-[14px] text-white/80 hover:text-white">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span aria-hidden className={clsx("flex h-4 w-4 items-center justify-center border peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-lime", checked ? "border-lime bg-lime" : "border-white/30")}>
        {checked && <span className="h-1.5 w-1.5 bg-black" />}
      </span>
      {label}
    </label>
  );
}

function Select({ label, value, onChange, options, placeholder, disabled }: { label: string; value: string; onChange: (v: string) => void; options: string[]; placeholder: string; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none border border-line bg-black px-3 text-[14px] text-white disabled:opacity-40"
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

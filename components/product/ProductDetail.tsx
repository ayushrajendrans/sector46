"use client";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import clsx from "clsx";
import type { Product, Review } from "@/lib/types";
import type { SizeGuide } from "@/lib/api";
import { Price, Badge } from "@/components/product/Price";
import { Button, ArrowIcon } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { HeartIcon } from "@/components/ui/Icons";
import { QtyStepper } from "@/components/cart/CartParts";
import { useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { useUI } from "@/store/ui";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD } from "@/store/cart";

const HelmetScene = dynamic(() => import("@/components/three/HelmetScene"), { ssr: false, loading: () => <div className="skeleton absolute inset-0" /> });

/* ───────────────────────── Gallery ───────────────────────── */

export function ProductGallery({ product }: { product: Product }) {
  const [idx, setIdx] = useState(0);
  const [view, setView] = useState<"photos" | "3d">("photos");
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const has3d = !!product.model3d;

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !box.current) return;
    const r = box.current.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  return (
    <div className="lg:sticky" style={{ top: "calc(var(--header-h) + 1rem)" }}>
      {has3d && (
        <div role="tablist" aria-label="Media view" className="mb-3 flex gap-1">
          {(["photos", "3d"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={clsx(
                "cut-br h-9 px-4 font-display text-[10px] font-bold uppercase tracking-[0.16em] [--cut:7px]",
                view === v ? "bg-lime text-black" : "bg-ink-700 text-white/70 hover:text-white"
              )}
            >
              {v === "3d" ? "360° / 3D" : "Photos"}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-[72px_1fr]">
        {view === "photos" && (
          <ul className="order-2 flex gap-2 md:order-1 md:flex-col" aria-label="Product images">
            {product.images.map((src, i) => (
              <li key={src}>
                <button
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`View image ${i + 1}`}
                  aria-current={i === idx}
                  className={clsx("relative block aspect-[4/5] w-16 overflow-hidden border md:w-full", i === idx ? "border-lime" : "border-transparent opacity-60 hover:opacity-100")}
                >
                  <Image src={src} alt="" fill sizes="72px" className="object-cover" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className={clsx("order-1 md:order-2", view === "3d" && "md:col-span-2")}>
          {view === "photos" ? (
            <div
              ref={box}
              onPointerMove={onMove}
              onPointerLeave={() => setZoom(null)}
              onClick={() => setLightbox(true)}
              data-cursor-label="ZOOM"
              className="cut-br relative aspect-[4/5] cursor-zoom-in overflow-hidden bg-ink-800 [--cut:28px]"
            >
              <Image src={product.images[idx]} alt={product.name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              {zoom && (
                <div
                  aria-hidden
                  className="absolute inset-0 bg-no-repeat"
                  style={{ backgroundImage: `url(${product.images[idx]})`, backgroundSize: "220%", backgroundPosition: `${zoom.x}% ${zoom.y}%` }}
                />
              )}
              <span className="label pointer-events-none absolute bottom-4 right-4 bg-black/60 px-2 py-1 text-white/70 md:hidden">Tap to zoom</span>
            </div>
          ) : (
            <div className="cut-br relative aspect-[4/5] overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#1d1e22,#000_70%)] [--cut:28px] md:aspect-[5/4]" data-cursor="drag">
              <HelmetScene model={product.model3d} active />
              <p className="label pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 text-white/50">Drag to rotate</p>
            </div>
          )}
        </div>
      </div>

      <Modal open={lightbox} onClose={() => setLightbox(false)} title={product.name} wide>
        <div className="relative mx-auto aspect-[4/5] max-h-[72svh] w-full max-w-[60svh]">
          <Image src={product.images[idx]} alt={product.name} fill sizes="80vw" className="object-contain" />
        </div>
        <div className="mt-4 flex justify-center gap-2">
          {product.images.map((src, i) => (
            <button key={src} type="button" onClick={() => setIdx(i)} aria-label={`Image ${i + 1}`} className={clsx("h-2 w-8", i === idx ? "bg-lime" : "bg-white/20")} />
          ))}
        </div>
      </Modal>
    </div>
  );
}

/* ───────────────────────── Buy box ───────────────────────── */

export function ProductBuyBox({ product, sizeGuide }: { product: Product; sizeGuide: SizeGuide | null }) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const openPanel = useUI((s) => s.open);
  const toggleWish = useWishlist((s) => s.toggle);
  const wished = useWishlist((s) => s.ids.includes(product.id));
  const hydrated = useHydrated();
  const [color, setColor] = useState(product.colors[0]?.name);
  const [size, setSize] = useState<string | undefined>(product.sizes.length === 1 ? product.sizes[0] : undefined);
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const [needSize, setNeedSize] = useState(false);
  const out = product.stock === 0;
  const low = product.stock > 0 && product.stock <= 5;

  const commit = () => {
    if (product.sizes.length > 1 && !size) {
      setNeedSize(true);
      document.getElementById("size-picker")?.focus();
      return false;
    }
    add({ productId: product.id, slug: product.slug, name: product.name, brand: product.brand, image: product.images[0], price: product.price, size, color }, qty);
    return true;
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/shop?brand=${encodeURIComponent(product.brand)}`} className="label text-white/60 hover:text-lime">
          {product.brand}
        </Link>
        {product.tags.includes("new") && <Badge>New</Badge>}
        {product.compareAtPrice && product.compareAtPrice > product.price && (
          <Badge tone="blue">Save {Math.round((1 - product.price / product.compareAtPrice) * 100)}%</Badge>
        )}
      </div>
      <h1 className="mt-4 font-display text-[clamp(1.8rem,3.2vw,3rem)] font-bold uppercase leading-[1.05]">{product.name}</h1>
      <a href="#reviews" className="mt-4 flex items-center gap-2 text-[13px] text-white/70 hover:text-lime">
        <Stars value={product.rating} />
        <span>
          {product.rating.toFixed(1)} · {product.reviewCount} reviews
        </span>
      </a>
      <Price price={product.price} compareAt={product.compareAtPrice} size="lg" className="mt-6" />
      <p className="mt-1 text-[12px] text-white/45">Inclusive of all taxes</p>

      {product.colors.length > 0 && (
        <fieldset className="mt-8">
          <legend className="label mb-3 text-white/60">
            Colour <span className="ml-2 normal-case tracking-normal text-white">{color}</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {product.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setColor(c.name)}
                aria-pressed={color === c.name}
                aria-label={c.name}
                title={c.name}
                className={clsx("h-11 w-11 border-2 p-1", color === c.name ? "border-lime" : "border-transparent hover:border-white/30")}
              >
                <span className="block h-full w-full border border-white/20" style={{ background: c.hex }} />
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {product.sizes.length > 1 && (
        <fieldset className="mt-8" id="size-picker" tabIndex={-1}>
          <div className="mb-3 flex items-center justify-between">
            <legend className="label text-white/60">Size</legend>
            {sizeGuide && (
              <button type="button" onClick={() => setGuide(true)} className="label text-lime underline underline-offset-4">
                Size guide
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSize(s);
                  setNeedSize(false);
                }}
                aria-pressed={size === s}
                className={clsx(
                  "cut-br h-11 min-w-14 px-3 font-display text-[12px] font-semibold transition-colors [--cut:7px]",
                  size === s ? "bg-lime text-black" : "bg-ink-700 text-white/80 hover:bg-ink-600"
                )}
              >
                {s}
              </button>
            ))}
          </div>
          {needSize && <p role="alert" className="mt-3 text-[13px] text-lime">Pick a size to continue.</p>}
        </fieldset>
      )}

      {product.category === "spare-parts" && product.compatibility && <FitChecker compat={product.compatibility} />}

      <div className="mt-8 flex flex-wrap items-stretch gap-3">
        <QtyStepper value={qty} onChange={(n) => setQty(Math.max(1, n))} max={Math.max(1, Math.min(10, product.stock))} />
        <Button
          size="lg"
          className="flex-1"
          disabled={out}
          onClick={() => {
            if (commit()) openPanel("cart");
          }}
          icon={<ArrowIcon />}
        >
          {out ? "Sold out" : "Add to cart"}
        </Button>
        <button
          type="button"
          onClick={() => toggleWish(product.id)}
          aria-pressed={hydrated && wished}
          aria-label={hydrated && wished ? "Remove from wishlist" : "Add to wishlist"}
          className={clsx("cut-br flex h-14 w-14 items-center justify-center border border-line md:h-16 md:w-16 [--cut:10px]", hydrated && wished ? "text-lime" : "text-white/70 hover:text-white")}
        >
          <HeartIcon fill={hydrated && wished ? "currentColor" : "none"} />
        </button>
      </div>
      {!out && (
        <Button
          variant="outline"
          size="lg"
          className="mt-3 w-full"
          magnetic={false}
          onClick={() => {
            if (commit()) router.push("/checkout");
          }}
        >
          Buy now
        </Button>
      )}

      <ul className="mt-8 space-y-3 border-t border-line pt-6 text-[13px] text-white/70">
        <li className="flex items-center gap-3">
          <span className={clsx("h-2 w-2", out ? "bg-white/30" : low ? "bg-blue" : "bg-lime")} />
          {out ? "Out of stock — we can source it, ask the garage" : low ? `Only ${product.stock} left` : "In stock · ships in 24 hours from Thiruvananthapuram"}
        </li>
        <li className="flex items-center gap-3">
          <span className="h-2 w-2 bg-white/30" />
          Free shipping over {formatINR(FREE_SHIPPING_THRESHOLD)} · COD available
        </li>
        <li className="flex items-center gap-3">
          <span className="h-2 w-2 bg-white/30" />
          100% genuine, with manufacturer warranty
        </li>
      </ul>

      {sizeGuide && (
        <Modal open={guide} onClose={() => setGuide(false)} title={sizeGuide.title}>
          <p className="text-[14px] text-white/70">{sizeGuide.note}</p>
          <table className="mt-6 w-full border-collapse text-left text-[14px]">
            <thead>
              <tr>
                {sizeGuide.columns.map((c) => (
                  <th key={c} scope="col" className="label border-b border-line py-3 pr-3 text-white/60">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sizeGuide.rows.map((r) => (
                <tr key={r[0]} className={clsx(size === r[0] && "bg-lime/10")}>
                  {r.map((c, i) => (
                    <td key={i} className={clsx("border-b border-line py-3 pr-3", i === 0 && "font-display font-bold text-lime")}>
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-6 text-[12px] text-white/45">Still unsure? Visit the garage in Thiruvananthapuram — we&apos;ll fit you properly.</p>
        </Modal>
      )}
    </div>
  );
}

function FitChecker({ compat }: { compat: NonNullable<Product["compatibility"]> }) {
  const MAKES = ["BMW", "Kawasaki", "KTM", "Royal Enfield", "Triumph"];
  const MODELS: Record<string, string[]> = {
    BMW: ["G 310 R", "G 310 GS", "S 1000 R", "S 1000 RR"],
    Kawasaki: ["Ninja 300", "Ninja 650", "Z650", "Z900"],
    KTM: ["200 Duke", "390 Duke", "RC 390", "390 Adventure"],
    "Royal Enfield": ["Classic 350", "Himalayan", "Interceptor 650", "Continental GT 650"],
    Triumph: ["Speed 400", "Trident 660", "Street Triple 765"],
  };
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const years = useMemo(() => Array.from({ length: 10 }, (_, i) => String(2025 - i)), []);
  const result = make && model && year ? compat.some((c) => c.make === make && c.model === model && c.years.includes(Number(year))) : null;

  return (
    <fieldset className="mt-8 border border-line p-5">
      <legend className="label flex items-center gap-2 px-2">
        <span aria-hidden className="h-3 w-[3px] bg-lime" /> Check fit
      </legend>
      <div className="grid grid-cols-3 gap-2">
        <FitSelect label="Make" value={make} onChange={(v) => { setMake(v); setModel(""); }} options={MAKES} />
        <FitSelect label="Model" value={model} onChange={setModel} options={make ? MODELS[make] : []} disabled={!make} />
        <FitSelect label="Year" value={year} onChange={setYear} options={years} disabled={!model} />
      </div>
      <div aria-live="polite" className="mt-4 min-h-8">
        {result === true && (
          <p className="cut-br inline-flex items-center gap-2 bg-lime px-3 py-2 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-black [--cut:8px]">
            ✓ Fits your {year} {make} {model}
          </p>
        )}
        {result === false && (
          <p className="cut-br inline-flex items-center gap-2 bg-ink-600 px-3 py-2 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white [--cut:8px]">
            ✕ Doesn&apos;t fit — <Link href={`/shop/spare-parts?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}`} className="text-lime underline">see parts that do</Link>
          </p>
        )}
        {result === null && <p className="text-[12px] text-white/45">Fits: {[...new Set(compat.map((c) => `${c.make} ${c.model}`))].join(", ")}</p>}
      </div>
    </fieldset>
  );
}

function FitSelect({ label, value, onChange, options, disabled }: { label: string; value: string; onChange: (v: string) => void; options: string[]; disabled?: boolean }) {
  return (
    <label className="block">
      <span className="label mb-1.5 block text-[10px] text-white/45">{label}</span>
      <select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="h-11 w-full appearance-none border border-line bg-black px-2.5 text-[13px] disabled:opacity-40">
        <option value="">Select</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={clsx("flex gap-0.5", className)} aria-label={`${value.toFixed(1)} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className="relative inline-block h-3 w-3" aria-hidden>
            <span className="absolute inset-0 bg-white/20" style={{ clipPath: "polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)" }} />
            <span className="absolute inset-0 bg-lime" style={{ clipPath: "polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)", width: `${fill * 100}%` }} />
          </span>
        );
      })}
    </span>
  );
}

/* ───────────────────────── Tabs ───────────────────────── */

export function ProductTabs({ product, reviews }: { product: Product; reviews: Review[] }) {
  const tabs = ["Description", "Specifications", "Shipping & Returns", `Reviews (${product.reviewCount})`];
  const [t, setT] = useState(0);
  const dist = [5, 4, 3, 2, 1].map((s) => {
    const base = s === 5 ? 0.68 : s === 4 ? 0.22 : s === 3 ? 0.07 : s === 2 ? 0.02 : 0.01;
    return { s, n: Math.round(product.reviewCount * base) };
  });

  return (
    <section id="reviews" className="mt-24 scroll-mt-28" aria-label="Product information">
      <div role="tablist" aria-label="Product information" className="-mx-[var(--gutter)] flex overflow-x-auto border-b border-line px-[var(--gutter)] [scrollbar-width:none]">
        {tabs.map((label, i) => (
          <button
            key={label}
            role="tab"
            id={`tab-${i}`}
            aria-selected={t === i}
            aria-controls={`panel-${i}`}
            onClick={() => setT(i)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") setT((t + 1) % tabs.length);
              if (e.key === "ArrowLeft") setT((t - 1 + tabs.length) % tabs.length);
            }}
            className={clsx("relative whitespace-nowrap px-5 py-4 font-display text-[11px] font-bold uppercase tracking-[0.16em] transition-colors", t === i ? "text-lime" : "text-white/55 hover:text-white")}
          >
            {label}
            {t === i && <span className="absolute inset-x-5 bottom-0 h-[3px] -skew-x-[30deg] bg-lime" />}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${t}`} aria-labelledby={`tab-${t}`} className="py-10">
        {t === 0 && (
          <div className="grid gap-10 md:grid-cols-2">
            <p className="max-w-xl text-[17px] leading-relaxed text-white/80">{product.description}</p>
            <ul className="space-y-3 text-white/70">
              {Object.entries(product.specs).map(([k, v]) => (
                <li key={k} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-lime" />
                  <span>
                    <span className="text-white">{k}:</span> {v}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {t === 1 && (
          <dl className="grid max-w-3xl grid-cols-1 gap-px bg-line sm:grid-cols-2">
            {[["Brand", product.brand], ["Category", product.subcategory.replace("-", " ")], ...Object.entries(product.specs), ["SKU", product.id.toUpperCase()]].map(([k, v]) => (
              <div key={k} className="bg-black p-4">
                <dt className="label text-white/45">{k}</dt>
                <dd className="mt-1.5 capitalize text-white">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {t === 2 && (
          <div className="grid max-w-4xl gap-8 text-white/75 md:grid-cols-2">
            <div>
              <h3 className="h3 !text-base">Shipping</h3>
              <ul className="mt-4 space-y-2 text-[14px]">
                <li>✦ Dispatch within 24 hours (Mon–Sat) from Thiruvananthapuram</li>
                <li>✦ Kerala: 1–3 days · Rest of India: 3–7 days</li>
                <li>✦ Free over {formatINR(FREE_SHIPPING_THRESHOLD)}, else ₹149 flat</li>
                <li>✦ Cash on delivery up to ₹20,000</li>
              </ul>
            </div>
            <div>
              <h3 className="h3 !text-base">Returns</h3>
              <ul className="mt-4 space-y-2 text-[14px]">
                <li>✦ 7-day returns on unused gear and apparel with tags</li>
                <li>✦ Free size exchange on helmets & riding gear</li>
                <li>✦ Electrical and fitted parts are non-returnable</li>
                <li>✦ GST invoice included with every order</li>
              </ul>
            </div>
          </div>
        )}
        {t === 3 && (
          <div className="grid gap-12 md:grid-cols-[260px_1fr]">
            <div>
              <p className="font-display text-6xl font-black text-lime">{product.rating.toFixed(1)}</p>
              <Stars value={product.rating} className="mt-3" />
              <p className="mt-2 text-[13px] text-white/50">{product.reviewCount} verified ratings</p>
              <ul className="mt-6 space-y-2">
                {dist.map((d) => (
                  <li key={d.s} className="flex items-center gap-3 text-[12px] text-white/60">
                    <span className="w-3">{d.s}</span>
                    <span className="h-1.5 flex-1 bg-white/10">
                      <span className="block h-full bg-lime" style={{ width: `${(d.n / product.reviewCount) * 100}%` }} />
                    </span>
                    <span className="w-8 text-right">{d.n}</span>
                  </li>
                ))}
              </ul>
            </div>
            <ul className="divide-y divide-line">
              {reviews.map((r) => (
                <li key={r.id} className="py-6 first:pt-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <Stars value={r.rating} />
                    <p className="font-display text-[13px] font-bold uppercase">{r.title}</p>
                  </div>
                  <p className="mt-3 text-white/75">{r.body}</p>
                  <p className="mt-3 text-[12px] text-white/45">
                    {r.author}, {r.city} · {r.bike} · {new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    {r.verified && <span className="ml-2 text-lime">✓ Verified buyer</span>}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/* ─────────────────── Frequently bought together ─────────────────── */

export function BoughtTogether({ product, others }: { product: Product; others: Product[] }) {
  const all = [product, ...others];
  const [on, setOn] = useState<string[]>(all.map((p) => p.id));
  const add = useCart((s) => s.add);
  const openPanel = useUI((s) => s.open);
  const chosen = all.filter((p) => on.includes(p.id));
  const total = chosen.reduce((n, p) => n + p.price, 0);
  if (!others.length) return null;

  return (
    <section className="mt-24" aria-labelledby="fbt">
      <h2 id="fbt" className="h3">Frequently bought together</h2>
      <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:grid-cols-[1fr_300px]">
        <ul className="flex flex-wrap items-center gap-3">
          {all.map((p, i) => (
            <li key={p.id} className="flex items-center gap-3">
              {i > 0 && <span className="font-display text-2xl text-white/30">+</span>}
              <label className={clsx("group relative block w-32 cursor-pointer md:w-40", !on.includes(p.id) && "opacity-40")}>
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={on.includes(p.id)}
                  disabled={i === 0}
                  onChange={() => setOn((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))}
                />
                <span className="cut-br relative block aspect-[4/5] overflow-hidden bg-ink-800 [--cut:12px] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-lime">
                  <Image src={p.images[0]} alt="" fill sizes="160px" className="object-cover" />
                  <span className={clsx("absolute right-2 top-2 flex h-5 w-5 items-center justify-center border", on.includes(p.id) ? "border-lime bg-lime text-black" : "border-white/40")}>
                    {on.includes(p.id) && "✓"}
                  </span>
                </span>
                <span className="mt-2 block line-clamp-2 text-[12px] leading-snug text-white/80">{p.name}</span>
                <span className="font-display text-[12px] font-bold text-lime">{formatINR(p.price)}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="cut-br bg-ink-800 p-6 [--cut:18px]">
          <p className="label text-white/60">Bundle total ({chosen.length})</p>
          <p className="mt-2 font-display text-3xl font-bold text-lime">{formatINR(total)}</p>
          <Button
            className="mt-5 w-full"
            magnetic={false}
            onClick={() => {
              chosen.forEach((p) =>
                add({ productId: p.id, slug: p.slug, name: p.name, brand: p.brand, image: p.images[0], price: p.price, size: p.sizes[Math.min(2, p.sizes.length - 1)], color: p.colors[0]?.name })
              );
              openPanel("cart");
            }}
          >
            Add {chosen.length} to cart
          </Button>
        </div>
      </div>
    </section>
  );
}

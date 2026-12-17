"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import type { AdminProduct } from "@/lib/admin/types";
import type { CategorySlug } from "@/lib/types";
import { deleteProducts, readImage, saveProduct, useProducts } from "@/lib/admin/api";
import { formatINR } from "@/lib/format";
import { toast } from "@/store/toast";
import { Btn, Card, Empty, BtnLink, Input, PageHeader, Pill, Select, Textarea, Thumb, Toggle, fmtDate } from "@/components/admin/ui";

export const CATEGORY_OPTIONS: { value: CategorySlug; label: string; subs: string[] }[] = [
  { value: "helmets", label: "Helmets", subs: ["full-face", "modular", "adventure", "open-face", "off-road"] },
  { value: "riding-gear", label: "Riding gear", subs: ["jackets", "gloves", "boots", "pants", "protection"] },
  { value: "spare-parts", label: "Spare parts", subs: ["brakes", "drivetrain", "engine", "controls", "protection", "exhaust", "tyres", "electrical"] },
  { value: "accessories", label: "Accessories", subs: ["mounts", "luggage", "comms", "lighting", "security", "care", "garage"] },
  { value: "apparel", label: "Apparel", subs: ["tees", "hoodies", "caps", "jackets"] },
];
const SIZE_PRESETS = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];
const TAGS = [
  { v: "new", l: "New arrival" },
  { v: "bestseller", l: "Bestseller" },
  { v: "sale", l: "On sale" },
  { v: "featured", l: "Featured on home" },
];

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const blank = (): AdminProduct => ({
  id: `p${Date.now().toString(36)}`,
  slug: "",
  name: "",
  brand: "",
  category: "helmets",
  subcategory: "full-face",
  price: 0,
  compareAtPrice: null,
  currency: "INR",
  images: [],
  model3d: null,
  sizes: [],
  colors: [],
  stock: 0,
  rating: 0,
  reviewCount: 0,
  tags: [],
  specs: {},
  compatibility: [],
  description: "",
  status: "draft",
  updatedAt: new Date().toISOString(),
  sku: "",
});

export function ProductEditor({ id }: { id?: string }) {
  const router = useRouter();
  const products = useProducts();
  const existing = id ? products.find((p) => p.id === id) : undefined;
  const [p, setP] = useState<AdminProduct>(() => existing ?? blank());
  const [specRows, setSpecRows] = useState<[string, string][]>(() => Object.entries(existing?.specs ?? {}));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [drag, setDrag] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // after hydration the persisted product appears — load it once
  const loaded = useRef(!!existing);
  useEffect(() => {
    if (!loaded.current && existing) {
      loaded.current = true;
      setP(existing);
      setSpecRows(Object.entries(existing.specs));
    }
  }, [existing]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  if (id && !existing && products.length && !loaded.current)
    return <Empty title="Product not found" body="It may have been deleted." action={<BtnLink href="/admin/products" size="sm">Back to products</BtnLink>} />;

  const set = <K extends keyof AdminProduct>(k: K, v: AdminProduct[K]) => {
    setP((s) => ({ ...s, [k]: v }));
    setDirty(true);
    if (errors[k as string]) setErrors((e) => ({ ...e, [k]: "" }));
  };
  const cat = CATEGORY_OPTIONS.find((c) => c.value === p.category)!;
  const discount = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const imgs = await Promise.all([...files].filter((f) => f.type.startsWith("image/")).slice(0, 8 - p.images.length).map(readImage));
      set("images", [...p.images, ...imgs].slice(0, 8));
    } finally {
      setUploading(false);
    }
  };
  const moveImage = (from: number, to: number) => {
    const next = [...p.images];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m);
    set("images", next);
  };

  const save = async (status?: AdminProduct["status"]) => {
    const next = { ...p, status: status ?? p.status };
    if (status) setP(next);
    const e: Record<string, string> = {};
    if (!next.name.trim()) e.name = "Product name is required";
    if (!next.brand.trim()) e.brand = "Brand is required";
    if (!(next.price > 0)) e.price = "Enter a price";
    if (next.compareAtPrice && next.compareAtPrice <= next.price) e.compareAtPrice = "Should be higher than the price";
    if (next.status === "active" && !next.images.length) e.images = "Add at least one photo before publishing";
    setErrors(e);
    if (Object.keys(e).length) {
      toast.success("Please fix the highlighted fields");
      document.querySelector("[aria-invalid=true],[data-invalid=true]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const specs = Object.fromEntries(specRows.filter(([k, v]) => k.trim() && v.trim()));
    const final: AdminProduct = {
      ...next,
      specs,
      slug: next.slug || slugify(`${next.brand} ${next.name}`),
      sku: next.sku || `S46-${next.category.slice(0, 3).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
      updatedAt: new Date().toISOString(),
    };
    await saveProduct(final);
    setDirty(false);
    toast.success(existing ? "Product saved" : "Product created", final.status === "active" ? "It’s live in the store." : "Saved as a draft.");
    if (!existing) router.replace(`/admin/products/${final.id}`);
    else setP(final);
  };

  const remove = async () => {
    await deleteProducts([p.id]);
    toast.success("Product deleted");
    router.replace("/admin/products");
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      noValidate
    >
      <PageHeader
        back={{ href: "/admin/products", label: "Products" }}
        title={existing ? p.name || "Edit product" : "Add product"}
        sub={existing ? <>Last updated {fmtDate(p.updatedAt, true)} · SKU {p.sku}</> : "Fill in the details. Save as draft any time — publish when it’s ready."}
        actions={
          <>
            {existing && (
              <a href={`/product/${p.slug}`} target="_blank" rel="noreferrer" className="h-10 px-3 text-[13px] leading-10 text-white/60 hover:text-lime">
                View in store ↗
              </a>
            )}
            <Btn type="button" onClick={() => save("draft")}>Save draft</Btn>
            <Btn type="button" variant="primary" onClick={() => save("active")}>{p.status === "active" && existing ? "Save" : "Publish"}</Btn>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Card title="Basic details">
            <div className="grid gap-4 md:grid-cols-2">
              <Input label="Product name" name="name" required value={p.name} onChange={(e) => set("name", e.target.value)} error={errors.name} placeholder="e.g. Pista GP RR Carbon" className="md:col-span-2" />
              <Input label="Brand" name="brand" required value={p.brand} onChange={(e) => set("brand", e.target.value)} error={errors.brand} placeholder="e.g. AGV" list="brands" />
              <datalist id="brands">
                {[...new Set(products.map((x) => x.brand))].sort().map((b) => <option key={b} value={b} />)}
              </datalist>
              <Input label="SKU" name="sku" value={p.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} placeholder="Auto-generated if empty" />
              <Select label="Category" name="category" value={p.category} onChange={(e) => { const c = CATEGORY_OPTIONS.find((x) => x.value === e.target.value)!; set("category", c.value); set("subcategory", c.subs[0]); }}>
                {CATEGORY_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
              <Select label="Type" name="subcategory" value={p.subcategory} onChange={(e) => set("subcategory", e.target.value)}>
                {[...new Set([...cat.subs, p.subcategory])].map((s) => <option key={s} value={s} className="capitalize">{s.replace("-", " ")}</option>)}
              </Select>
              <Textarea label="Description" name="description" value={p.description} onChange={(e) => set("description", e.target.value)} placeholder="What makes it good, who it's for, what's in the box…" className="md:col-span-2" rows={5} />
            </div>
          </Card>

          <Card title="Photos" action={<span className="text-[12px] text-white/45">{p.images.length}/8 · first photo is the cover</span>}>
            <div
              onDragOver={(e) => { e.preventDefault(); if (dragIdx === null) setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); if (dragIdx === null) addFiles(e.dataTransfer.files); }}
              className={clsx("grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5", drag && "outline outline-2 outline-offset-4 outline-lime")}
            >
              {p.images.map((src, i) => (
                <div
                  key={src.slice(-40) + i}
                  draggable
                  onDragStart={() => setDragIdx(i)}
                  onDragEnd={() => setDragIdx(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragIdx !== null && dragIdx !== i) moveImage(dragIdx, i); setDragIdx(null); }}
                  className={clsx("group relative cursor-grab border", i === 0 ? "border-lime" : "border-line", dragIdx === i && "opacity-40")}
                >
                  <Thumb src={src} size={160} className="!h-auto !w-full aspect-[4/5]" />
                  {i === 0 && <span className="absolute left-1.5 top-1.5 bg-lime px-1.5 py-0.5 text-[10px] font-bold uppercase text-black">Cover</span>}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/75 p-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                    <button type="button" aria-label="Make cover" disabled={i === 0} onClick={() => moveImage(i, 0)} className="px-1.5 text-[11px] text-white/80 hover:text-lime disabled:opacity-30">★ Cover</button>
                    <button type="button" aria-label="Remove photo" onClick={() => set("images", p.images.filter((_, j) => j !== i))} className="px-1.5 text-[11px] text-[#ff8a8a] hover:text-white">Remove</button>
                  </div>
                </div>
              ))}
              {p.images.length < 8 && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  data-invalid={!!errors.images}
                  className="flex aspect-[4/5] flex-col items-center justify-center gap-2 border border-dashed border-white/25 text-center text-[12px] text-white/55 transition-colors hover:border-lime hover:text-lime data-[invalid=true]:border-[#ff6b6b]"
                >
                  <span className="text-2xl leading-none">{uploading ? "…" : "+"}</span>
                  {uploading ? "Uploading" : "Add photos"}
                  <span className="hidden text-[10px] text-white/35 sm:block">or drag &amp; drop</span>
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            {errors.images && <p className="mt-3 text-[12px] text-[#ff8a8a]">{errors.images}</p>}
            <p className="mt-3 text-[12px] text-white/40">Tip: use clear photos on a plain background, at least 1200px tall. Drag photos to reorder.</p>
          </Card>

          <Card title="Pricing">
            <div className="grid gap-4 md:grid-cols-3">
              <Input label="Selling price" name="price" required type="number" min={0} inputMode="numeric" prefix="₹" value={p.price || ""} onChange={(e) => set("price", Number(e.target.value))} error={errors.price} />
              <Input label="MRP / compare-at price" name="compareAtPrice" type="number" min={0} inputMode="numeric" prefix="₹" value={p.compareAtPrice || ""} onChange={(e) => set("compareAtPrice", e.target.value ? Number(e.target.value) : null)} error={errors.compareAtPrice} hint="Shown struck-through if higher" />
              <div className="flex items-end">
                <div className="w-full border border-line bg-black px-3 py-2">
                  <p className="text-[11px] text-white/45">Customer sees</p>
                  <p className="text-[14px]">
                    <span className="font-semibold">{formatINR(p.price || 0)}</span>
                    {discount > 0 && <><span className="ml-2 text-white/40 line-through">{formatINR(p.compareAtPrice!)}</span><span className="ml-2 font-semibold text-lime">−{discount}%</span></>}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <Card title="Variants">
            <p className="mb-2 text-[12px] font-medium text-white/70">Sizes</p>
            <div className="flex flex-wrap gap-2">
              {[...new Set([...SIZE_PRESETS, ...p.sizes])].map((s) => {
                const on = p.sizes.includes(s);
                return (
                  <button key={s} type="button" aria-pressed={on} onClick={() => set("sizes", on ? p.sizes.filter((x) => x !== s) : [...p.sizes, s])} className={clsx("h-9 min-w-11 border px-3 text-[13px] font-semibold", on ? "border-lime bg-lime text-black" : "border-line text-white/70 hover:border-white/40")}>
                    {s}
                  </button>
                );
              })}
              <AddChip placeholder="Custom (e.g. 42, Free)" onAdd={(v) => !p.sizes.includes(v) && set("sizes", [...p.sizes, v])} />
            </div>
            <p className="mt-1.5 text-[12px] text-white/40">Leave empty for one-size items like parts.</p>

            <p className="mb-2 mt-6 text-[12px] font-medium text-white/70">Colours</p>
            <div className="flex flex-wrap items-center gap-2">
              {p.colors.map((c, i) => (
                <span key={c.name + i} className="inline-flex h-9 items-center gap-2 border border-line pl-1.5 pr-2 text-[13px]">
                  <span className="h-6 w-6 border border-white/20" style={{ background: c.hex }} />
                  {c.name}
                  <button type="button" aria-label={`Remove ${c.name}`} onClick={() => set("colors", p.colors.filter((_, j) => j !== i))} className="ml-1 text-white/40 hover:text-[#ff8a8a]">×</button>
                </span>
              ))}
              <ColorAdder onAdd={(c) => set("colors", [...p.colors, c])} />
            </div>
          </Card>

          <Card title="Specifications" action={<Btn size="sm" variant="ghost" onClick={() => { setSpecRows((r) => [...r, ["", ""]]); setDirty(true); }}>+ Add row</Btn>}>
            {specRows.length === 0 && <p className="text-[13px] text-white/45">Add specs like Shell, Weight, Certification, Warranty.</p>}
            <div className="space-y-2">
              {specRows.map(([k, v], i) => (
                <div key={i} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
                  <Input aria-label="Spec name" placeholder="Name (e.g. Weight)" value={k} onChange={(e) => { const r = [...specRows]; r[i] = [e.target.value, v]; setSpecRows(r); setDirty(true); }} />
                  <Input aria-label="Spec value" placeholder="Value (e.g. 1,450 g)" value={v} onChange={(e) => { const r = [...specRows]; r[i] = [k, e.target.value]; setSpecRows(r); setDirty(true); }} />
                  <button type="button" aria-label="Remove row" onClick={() => { setSpecRows(specRows.filter((_, j) => j !== i)); setDirty(true); }} className="w-10 text-white/40 hover:text-[#ff8a8a]">×</button>
                </div>
              ))}
            </div>
          </Card>

          {p.category === "spare-parts" && (
            <Card title="Bike fitment" action={<Btn size="sm" variant="ghost" onClick={() => set("compatibility", [...(p.compatibility ?? []), { make: "", model: "", years: [] }])}>+ Add bike</Btn>}>
              {!p.compatibility?.length && <p className="text-[13px] text-white/45">Which bikes does this part fit? Customers can filter by their bike.</p>}
              <div className="space-y-2">
                {p.compatibility?.map((c, i) => (
                  <div key={i} className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_1fr_1fr_auto]">
                    <Input aria-label="Make" placeholder="Make (Royal Enfield)" value={c.make} onChange={(e) => { const r = [...p.compatibility!]; r[i] = { ...c, make: e.target.value }; set("compatibility", r); }} />
                    <Input aria-label="Model" placeholder="Model (Himalayan 450)" value={c.model} onChange={(e) => { const r = [...p.compatibility!]; r[i] = { ...c, model: e.target.value }; set("compatibility", r); }} />
                    <Input aria-label="Years" placeholder="Years (2022-2025)" defaultValue={c.years.length ? `${Math.min(...c.years)}-${Math.max(...c.years)}` : ""} onBlur={(e) => { const [a, b] = e.target.value.split(/[-–]/).map((n) => parseInt(n)); const years = a ? Array.from({ length: (b || a) - a + 1 }, (_, k) => a + k) : []; const r = [...p.compatibility!]; r[i] = { ...c, years }; set("compatibility", r); }} />
                    <button type="button" aria-label="Remove bike" onClick={() => set("compatibility", p.compatibility!.filter((_, j) => j !== i))} className="w-10 text-white/40 hover:text-[#ff8a8a]">×</button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* side column */}
        <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card title="Visibility">
            <Toggle checked={p.status === "active"} onChange={(v) => set("status", v ? "active" : "draft")} label={p.status === "active" ? "Live in store" : "Draft (hidden)"} hint={p.status === "active" ? "Customers can see and buy it." : "Only you can see it here."} />
          </Card>
          <Card title="Inventory">
            <Input label="Stock quantity" name="stock" type="number" min={0} inputMode="numeric" value={p.stock} onChange={(e) => set("stock", Math.max(0, Number(e.target.value)))} />
            <div className="mt-3 flex gap-2">
              {[-1, 1, 5, 10].map((n) => (
                <Btn key={n} size="sm" onClick={() => set("stock", Math.max(0, p.stock + n))}>{n > 0 ? `+${n}` : n}</Btn>
              ))}
            </div>
            {p.stock === 0 && <p className="mt-3"><Pill tone="danger">Shows as “Sold out” in store</Pill></p>}
          </Card>
          <Card title="Labels">
            <div className="space-y-1">
              {TAGS.map((t) => (
                <Toggle key={t.v} checked={p.tags.includes(t.v)} onChange={(on) => set("tags", on ? [...p.tags, t.v] : p.tags.filter((x) => x !== t.v))} label={t.l} />
              ))}
            </div>
          </Card>
          <Card title="Preview">
            <div className="mx-auto max-w-[220px]">
              <div className="relative">
                <Thumb src={p.images[0]} size={220} className="!w-full" />
                {discount > 0 && <span className="absolute left-2 top-2 bg-lime px-1.5 py-0.5 font-display text-[10px] font-bold text-black">−{discount}%</span>}
              </div>
              <p className="mt-3 text-[11px] uppercase tracking-[0.14em] text-white/45">{p.brand || "Brand"}</p>
              <p className="mt-1 line-clamp-2 text-[14px] font-medium">{p.name || "Product name"}</p>
              <p className="mt-1.5 text-[14px] font-semibold">{formatINR(p.price || 0)}</p>
            </div>
          </Card>
          {existing && (
            <Card title="Danger zone">
              {confirmDel ? (
                <div className="space-y-3">
                  <p className="text-[13px] text-white/70">Delete <b>{p.name}</b>? This can’t be undone. Past orders keep their details.</p>
                  <div className="flex gap-2">
                    <Btn variant="danger" onClick={remove}>Yes, delete</Btn>
                    <Btn variant="ghost" onClick={() => setConfirmDel(false)}>Cancel</Btn>
                  </div>
                </div>
              ) : (
                <Btn variant="danger" className="w-full" onClick={() => setConfirmDel(true)}>Delete product</Btn>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* mobile sticky save */}
      <div className="sticky bottom-0 -mx-4 mt-6 flex gap-2 border-t border-line bg-black/90 p-3 backdrop-blur md:hidden">
        <Btn className="flex-1" onClick={() => save("draft")}>Save draft</Btn>
        <Btn variant="primary" className="flex-1" onClick={() => save("active")}>Publish</Btn>
      </div>
    </form>
  );
}

function AddChip({ placeholder, onAdd }: { placeholder: string; onAdd: (v: string) => void }) {
  const [v, setV] = useState("");
  return (
    <input
      aria-label="Add custom size"
      value={v}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (v.trim()) onAdd(v.trim().toUpperCase());
          setV("");
        }
      }}
      placeholder={placeholder}
      className="h-9 w-44 border border-dashed border-white/25 bg-transparent px-3 text-[13px] placeholder:text-white/35 focus:border-lime focus:outline-none"
    />
  );
}

function ColorAdder({ onAdd }: { onAdd: (c: { name: string; hex: string }) => void }) {
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#1B56E2");
  const add = () => {
    if (!name.trim()) return;
    onAdd({ name: name.trim(), hex });
    setName("");
  };
  return (
    <span className="inline-flex h-9 items-center border border-dashed border-white/25">
      <input type="color" aria-label="Colour" value={hex} onChange={(e) => setHex(e.target.value)} className="h-full w-9 cursor-pointer border-0 bg-transparent p-1" />
      <input aria-label="Colour name" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="Colour name" className="h-full w-28 bg-transparent px-2 text-[13px] placeholder:text-white/35 focus:outline-none" />
      <button type="button" onClick={add} className="h-full px-3 text-[12px] font-semibold text-lime hover:bg-lime hover:text-black">Add</button>
    </span>
  );
}

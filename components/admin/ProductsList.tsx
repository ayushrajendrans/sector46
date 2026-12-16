"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { deleteProducts, setProductsStatus, useProducts, useSettings } from "@/lib/admin/api";
import { formatINR } from "@/lib/format";
import { toast } from "@/store/toast";
import { Btn, BtnLink, Card, Empty, Input, PageHeader, Pill, Select, Thumb, relTime, td, th } from "@/components/admin/ui";
import { CATEGORY_OPTIONS } from "@/components/admin/ProductEditor";

type Sort = "updated" | "name" | "price-asc" | "price-desc" | "stock";

export function ProductsList() {
  const products = useProducts();
  const settings = useSettings();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [tab, setTab] = useState<"all" | "active" | "draft" | "low">("all");
  const [sort, setSort] = useState<Sort>("updated");
  const [sel, setSel] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);

  const counts = {
    all: products.length,
    active: products.filter((p) => p.status === "active").length,
    draft: products.filter((p) => p.status === "draft").length,
    low: products.filter((p) => p.stock <= settings.lowStockAt).length,
  };

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const r = products.filter(
      (p) =>
        (!s || `${p.name} ${p.brand} ${p.sku}`.toLowerCase().includes(s)) &&
        (!cat || p.category === cat) &&
        (tab === "all" || (tab === "low" ? p.stock <= settings.lowStockAt : p.status === tab))
    );
    const by: Record<Sort, (a: (typeof r)[0], b: (typeof r)[0]) => number> = {
      updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
      name: (a, b) => a.name.localeCompare(b.name),
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      stock: (a, b) => a.stock - b.stock,
    };
    return r.sort(by[sort]);
  }, [products, q, cat, tab, sort, settings.lowStockAt]);

  const allSel = list.length > 0 && list.every((p) => sel.includes(p.id));
  const toggleAll = () => setSel(allSel ? [] : list.map((p) => p.id));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const bulk = async (action: "active" | "draft" | "delete") => {
    if (action === "delete") {
      await deleteProducts(sel);
      toast.success(`${sel.length} product${sel.length > 1 ? "s" : ""} deleted`);
      setConfirm(false);
    } else {
      await setProductsStatus(sel, action);
      toast.success(action === "active" ? "Published to store" : "Moved to drafts");
    }
    setSel([]);
  };

  return (
    <>
      <PageHeader
        title="Products"
        sub={`${counts.active} live in the store · ${counts.draft} draft`}
        actions={<BtnLink href="/admin/products/new" variant="primary">+ Add product</BtnLink>}
      />

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {(
          [
            ["all", "All"],
            ["active", "Active"],
            ["draft", "Draft"],
            ["low", "Low stock"],
          ] as const
        ).map(([k, label]) => (
          <button key={k} type="button" onClick={() => { setTab(k); setSel([]); }} className={clsx("relative h-10 shrink-0 px-3 text-[13px]", tab === k ? "text-white" : "text-white/50 hover:text-white")}>
            {label} <span className="ml-1 text-white/40">{counts[k]}</span>
            {tab === k && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-lime" />}
          </button>
        ))}
      </div>

      <Card pad={false}>
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center">
          <Input aria-label="Search products" placeholder="Search name, brand or SKU" value={q} onChange={(e) => setQ(e.target.value)} className="md:max-w-xs md:flex-1" />
          <div className="grid grid-cols-2 gap-3 md:flex">
            <Select aria-label="Category" value={cat} onChange={(e) => setCat(e.target.value)} className="md:w-44">
              <option value="">All categories</option>
              {CATEGORY_OPTIONS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </Select>
            <Select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="md:w-44">
              <option value="updated">Recently updated</option>
              <option value="name">Name A–Z</option>
              <option value="price-asc">Price: low → high</option>
              <option value="price-desc">Price: high → low</option>
              <option value="stock">Stock: lowest first</option>
            </Select>
          </div>
        </div>

        {sel.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-lime/[0.06] px-4 py-2.5">
            <span className="mr-2 text-[13px] font-semibold">{sel.length} selected</span>
            <Btn size="sm" onClick={() => bulk("active")}>Publish</Btn>
            <Btn size="sm" onClick={() => bulk("draft")}>Move to draft</Btn>
            {confirm ? (
              <>
                <span className="text-[12px] text-[#ff8a8a]">Delete permanently?</span>
                <Btn size="sm" variant="danger" onClick={() => bulk("delete")}>Yes, delete</Btn>
                <Btn size="sm" variant="ghost" onClick={() => setConfirm(false)}>Cancel</Btn>
              </>
            ) : (
              <Btn size="sm" variant="danger" onClick={() => setConfirm(true)}>Delete</Btn>
            )}
            <Btn size="sm" variant="ghost" className="ml-auto" onClick={() => setSel([])}>Clear</Btn>
          </div>
        )}

        {list.length === 0 ? (
          <Empty title="No products found" body="Try a different search or filter — or add a new product." action={<BtnLink href="/admin/products/new" variant="primary" size="sm">+ Add product</BtnLink>} />
        ) : (
          <>
            {/* desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-[13px]">
                <thead className="border-b border-line">
                  <tr>
                    <th className={clsx(th, "w-10")}>
                      <input type="checkbox" aria-label="Select all" checked={allSel} onChange={toggleAll} className="accent-[#EFF952]" />
                    </th>
                    <th className={th}>Product</th>
                    <th className={th}>Status</th>
                    <th className={th}>Stock</th>
                    <th className={th}>Category</th>
                    <th className={clsx(th, "text-right")}>Price</th>
                    <th className={th}>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((p) => (
                    <tr key={p.id} className={clsx("border-b border-line/60 last:border-0 hover:bg-white/[0.03]", sel.includes(p.id) && "bg-white/[0.04]")}>
                      <td className={td}>
                        <input type="checkbox" aria-label={`Select ${p.name}`} checked={sel.includes(p.id)} onChange={() => toggle(p.id)} className="accent-[#EFF952]" />
                      </td>
                      <td className={td}>
                        <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                          <Thumb src={p.images[0]} size={36} />
                          <span className="min-w-0">
                            <span className="block max-w-[320px] truncate font-medium hover:text-lime">{p.name}</span>
                            <span className="block text-[11px] text-white/45">{p.brand} · {p.sku}</span>
                          </span>
                        </Link>
                      </td>
                      <td className={td}>{p.status === "active" ? <Pill tone="lime">Active</Pill> : <Pill>Draft</Pill>}</td>
                      <td className={td}>
                        <span className={clsx(p.stock === 0 ? "text-[#ff8a8a]" : p.stock <= settings.lowStockAt ? "text-[#ffc266]" : "text-white/80")}>
                          {p.stock === 0 ? "Out of stock" : `${p.stock} in stock`}
                        </span>
                      </td>
                      <td className={clsx(td, "capitalize text-white/70")}>{p.category.replace("-", " ")}</td>
                      <td className={clsx(td, "text-right")}>
                        <span className="font-semibold">{formatINR(p.price)}</span>
                        {p.compareAtPrice ? <span className="block text-[11px] text-white/40 line-through">{formatINR(p.compareAtPrice)}</span> : null}
                      </td>
                      <td className={clsx(td, "text-white/50")}>{relTime(p.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* mobile cards */}
            <ul className="md:hidden">
              {list.map((p) => (
                <li key={p.id} className="flex items-center gap-3 border-b border-line/60 px-4 py-3 last:border-0">
                  <input type="checkbox" aria-label={`Select ${p.name}`} checked={sel.includes(p.id)} onChange={() => toggle(p.id)} className="accent-[#EFF952]" />
                  <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <Thumb src={p.images[0]} size={44} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium">{p.name}</span>
                      <span className="mt-0.5 block text-[12px] text-white/50">{formatINR(p.price)} · <span className={clsx(p.stock <= settings.lowStockAt && "text-[#ffc266]")}>{p.stock} in stock</span></span>
                      <span className="mt-1 block">{p.status === "active" ? <Pill tone="lime">Active</Pill> : <Pill>Draft</Pill>}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}

/** Row ⇄ app-type mapping (snake_case DB ⇄ camelCase app). */
import type { Product } from "@/lib/types";
import type { AdminBooking, AdminCoupon, AdminOrder, AdminProduct, StoreSettings } from "@/lib/admin/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export const productFromRow = (r: Row): AdminProduct => ({
  id: r.id,
  slug: r.slug,
  sku: r.sku,
  name: r.name,
  brand: r.brand,
  category: r.category,
  subcategory: r.subcategory,
  price: r.price,
  compareAtPrice: r.compare_at_price,
  currency: "INR",
  images: r.images ?? [],
  model3d: r.model3d,
  sizes: r.sizes ?? [],
  colors: r.colors ?? [],
  stock: r.stock,
  rating: Number(r.rating ?? 0),
  reviewCount: r.review_count ?? 0,
  tags: r.tags ?? [],
  specs: r.specs ?? {},
  compatibility: r.compatibility ?? null,
  description: r.description ?? "",
  status: r.status,
  updatedAt: r.updated_at,
});

export const productToRow = (p: AdminProduct): Row => ({
  id: p.id,
  slug: p.slug,
  sku: p.sku,
  name: p.name,
  brand: p.brand,
  category: p.category,
  subcategory: p.subcategory,
  price: p.price,
  compare_at_price: p.compareAtPrice || null,
  images: p.images,
  model3d: p.model3d ?? null,
  sizes: p.sizes,
  colors: p.colors,
  stock: p.stock,
  tags: p.tags,
  specs: p.specs,
  compatibility: p.compatibility?.length ? p.compatibility : null,
  description: p.description,
  status: p.status,
});

export const stripAdmin = (p: AdminProduct): Product => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { status, updatedAt, sku, ...rest } = p;
  return rest;
};

export const orderFromRow = (r: Row): AdminOrder & { seen: boolean } => ({
  id: r.id,
  number: r.number,
  createdAt: r.created_at,
  status: r.status,
  payment: r.payment,
  customer: { id: r.customer_id ?? r.customer?.phone ?? r.id, ...r.customer },
  shipping: r.shipping,
  delivery: r.delivery,
  lines: r.lines ?? [],
  subtotal: r.subtotal,
  shippingFee: r.shipping_fee,
  discount: r.discount,
  total: r.total,
  tracking: r.tracking ?? undefined,
  notes: r.notes ?? undefined,
  timeline: r.timeline ?? [],
  seen: !!r.seen,
});

export const orderPatchToRow = (p: Partial<AdminOrder>): Row => {
  const r: Row = {};
  if (p.status !== undefined) r.status = p.status;
  if (p.payment !== undefined) r.payment = p.payment;
  if (p.tracking !== undefined) r.tracking = p.tracking;
  if (p.notes !== undefined) r.notes = p.notes;
  if (p.timeline !== undefined) r.timeline = p.timeline;
  return r;
};

export const bookingFromRow = (r: Row): AdminBooking => ({
  id: r.id,
  createdAt: r.created_at,
  name: r.name,
  phone: r.phone,
  bike: r.bike,
  reg: r.reg ?? undefined,
  service: r.service,
  date: r.date,
  slot: r.slot,
  notes: r.notes ?? undefined,
  status: r.status,
});

export const couponFromRow = (r: Row): AdminCoupon => ({
  id: r.id,
  code: r.code,
  type: r.type,
  value: r.value,
  minOrder: r.min_order,
  uses: r.uses,
  maxUses: r.max_uses ?? undefined,
  expiresAt: r.expires_at ?? undefined,
  active: r.active,
});

export const couponToRow = (c: AdminCoupon): Row => ({
  id: c.id,
  code: c.code,
  type: c.type,
  value: c.value,
  min_order: c.minOrder || 0,
  max_uses: c.maxUses ?? null,
  expires_at: c.expiresAt ?? null,
  active: c.active,
});

export const settingsFromRow = (r: Row | null | undefined, fallback: StoreSettings): StoreSettings => ({ ...fallback, ...(r?.data ?? {}) });

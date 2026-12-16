/**
 * Deterministic mock data for the admin panel (design phase).
 * Phase 2: delete this file — lib/admin/api.ts will read from Supabase instead.
 */
import productsData from "@/lib/data/products.json";
import type { Product } from "@/lib/types";
import type { AdminBooking, AdminCoupon, AdminCustomer, AdminOrder, AdminProduct, OrderStatus, PaymentMethod, StoreSettings } from "./types";

const P = productsData as unknown as Product[];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Arjun", "Nikhil", "Sreya", "Rahul", "Fathima", "Vishnu", "Aditya", "Meera", "Anand", "Gokul", "Akhil", "Neha", "Jithin", "Ameen", "Devika", "Sanjay", "Abhijith", "Rohan", "Varun", "Anjali"];
const LAST = ["Nair", "Menon", "Pillai", "Thomas", "Kumar", "Joseph", "Varghese", "Krishnan", "Rajan", "Das", "Mathew", "Iyer"];
const CITIES: [string, string, string][] = [
  ["Thiruvananthapuram", "Kerala", "695004"], ["Kochi", "Kerala", "682016"], ["Kozhikode", "Kerala", "673001"], ["Thrissur", "Kerala", "680001"],
  ["Kollam", "Kerala", "691001"], ["Kottayam", "Kerala", "686001"], ["Bengaluru", "Karnataka", "560034"], ["Chennai", "Tamil Nadu", "600040"],
  ["Coimbatore", "Tamil Nadu", "641002"], ["Mumbai", "Maharashtra", "400050"], ["Hyderabad", "Telangana", "500081"],
];
const BIKES = ["KTM 390 Duke", "Triumph Street Triple 765", "Kawasaki Z900", "RE Interceptor 650", "BMW G 310 R", "Kawasaki Ninja 650", "RE Himalayan 450", "Triumph Speed 400", "Honda CB350", "Yamaha R15 V4"];

const NOW = new Date("2026-12-16T10:00:00+05:30").getTime();
const day = 86400000;

export const mockProducts = (): AdminProduct[] =>
  P.map((p, i) => ({
    ...p,
    status: i === 39 ? "draft" : "active",
    sku: `S46-${p.category.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
    updatedAt: new Date(NOW - (i % 12) * day * 2.5).toISOString(),
  }));

export function mockCustomers(): AdminCustomer[] {
  const r = rng(146);
  return Array.from({ length: 48 }, (_, i) => {
    const first = FIRST[Math.floor(r() * FIRST.length)];
    const last = LAST[Math.floor(r() * LAST.length)];
    const city = CITIES[Math.floor(r() * CITIES.length)];
    return {
      id: `c${i + 1}`,
      name: `${first} ${last}`,
      email: `${first.toLowerCase()}.${last.toLowerCase()}${i}@gmail.com`,
      phone: `+91 9${Math.floor(r() * 9) + 1}${String(Math.floor(r() * 1e8)).padStart(8, "0")}`,
      city: city[0],
      joinedAt: new Date(NOW - Math.floor(r() * 220) * day).toISOString(),
      orders: 0,
      spent: 0,
      bike: BIKES[Math.floor(r() * BIKES.length)],
    };
  });
}

export function mockOrders(customers: AdminCustomer[]): AdminOrder[] {
  const r = rng(46);
  const methods: PaymentMethod[] = ["UPI", "UPI", "UPI", "Card", "Card", "Netbanking", "COD", "COD"];
  const orders: AdminOrder[] = [];
  for (let i = 0; i < 86; i++) {
    const ageDays = Math.pow(r(), 1.4) * 75; // more recent orders
    const created = new Date(NOW - ageDays * day - Math.floor(r() * 10) * 3600000);
    const c = customers[Math.floor(r() * customers.length)];
    const city = CITIES.find((x) => x[0] === c.city) ?? CITIES[0];
    const nLines = r() < 0.65 ? 1 : r() < 0.8 ? 2 : 3;
    const lines = Array.from({ length: nLines }, () => {
      const p = P[Math.floor(Math.pow(r(), 1.3) * P.length)];
      return {
        productId: p.id,
        name: p.name,
        brand: p.brand,
        image: p.images[0],
        size: p.sizes.length ? p.sizes[Math.min(p.sizes.length - 1, Math.floor(r() * p.sizes.length))] : undefined,
        color: p.colors[0]?.name,
        price: p.price,
        qty: r() < 0.88 ? 1 : 2,
      };
    });
    const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
    const method = methods[Math.floor(r() * methods.length)];
    const shippingFee = subtotal >= 4999 ? 0 : 149;
    const codFee = method === "COD" ? 49 : 0;
    const discount = r() < 0.15 ? Math.round(subtotal * 0.1) : 0;
    const total = subtotal + shippingFee + codFee - discount;

    let status: OrderStatus;
    if (ageDays < 0.6) status = r() < 0.5 ? "paid" : "pending";
    else if (ageDays < 2) status = r() < 0.5 ? "packed" : "paid";
    else if (ageDays < 6) status = r() < 0.6 ? "shipped" : "delivered";
    else status = r() < 0.92 ? "delivered" : r() < 0.5 ? "cancelled" : "refunded";
    if (method === "COD" && status === "pending") status = "paid";

    const flow: OrderStatus[] = ["pending", "paid", "packed", "shipped", "delivered"];
    const idx = flow.indexOf(status);
    const timeline =
      idx >= 0
        ? flow.slice(0, idx + 1).map((s, k) => ({ status: s, at: new Date(created.getTime() + k * day * 0.9).toISOString() }))
        : [{ status: "pending" as OrderStatus, at: created.toISOString() }, { status: "paid" as OrderStatus, at: created.toISOString() }, { status, at: new Date(created.getTime() + day).toISOString() }];

    orders.push({
      id: `o${i + 1}`,
      number: `S46-${10120 + i}`,
      createdAt: created.toISOString(),
      status,
      payment: {
        method,
        status: status === "refunded" ? "refunded" : method === "COD" && status !== "delivered" ? "pending" : status === "pending" ? "pending" : "paid",
        ref: method === "COD" ? undefined : `pay_${Math.floor(r() * 1e14).toString(36)}`,
      },
      customer: { id: c.id, name: c.name, email: c.email, phone: c.phone },
      shipping: { line1: `${Math.floor(r() * 90) + 1}/${Math.floor(r() * 900) + 10}, ${["MG Road", "Pattom", "Edappally", "Kaloor", "Vazhuthacaud", "Indiranagar", "Anna Nagar"][Math.floor(r() * 7)]}`, city: city[0], state: city[1], pin: city[2] },
      delivery: r() < 0.08 ? "Garage pickup" : r() < 0.2 ? "Express" : "Standard",
      lines,
      subtotal,
      shippingFee: shippingFee + codFee,
      discount,
      total,
      tracking: idx >= 3 ? { courier: ["Delhivery", "Blue Dart", "Xpressbees", "DTDC"][Math.floor(r() * 4)], awb: String(Math.floor(1e11 + r() * 9e11)) } : undefined,
      timeline,
    });
  }
  orders.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  // roll up customer stats
  for (const o of orders) {
    const c = customers.find((x) => x.id === o.customer.id)!;
    if (o.status !== "cancelled" && o.status !== "refunded") {
      c.orders++;
      c.spent += o.total;
    }
  }
  return orders;
}

export function mockBookings(): AdminBooking[] {
  const r = rng(7);
  const services = ["Servicing", "Diagnostics", "Performance Upgrades", "Restoration"];
  const slots = ["Morning (9:30–12:30)", "Afternoon (12:30–4:00)", "Evening (4:00–7:30)"];
  return Array.from({ length: 22 }, (_, i) => {
    const offset = Math.round((r() - 0.35) * 16);
    const date = new Date(NOW + offset * day);
    const status = offset < -1 ? (r() < 0.85 ? "completed" : "cancelled") : offset < 1 ? (r() < 0.5 ? "in-progress" : "confirmed") : r() < 0.55 ? "requested" : "confirmed";
    return {
      id: `b${i + 1}`,
      createdAt: new Date(date.getTime() - (2 + Math.floor(r() * 5)) * day).toISOString(),
      name: `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`,
      phone: `+91 9${String(Math.floor(r() * 1e9)).padStart(9, "0")}`,
      bike: BIKES[Math.floor(r() * BIKES.length)],
      reg: `KL ${String(Math.floor(r() * 80) + 1).padStart(2, "0")} ${"ABCDEFGHJK"[Math.floor(r() * 10)]}${"ABCDEFGHJK"[Math.floor(r() * 10)]} ${Math.floor(1000 + r() * 8999)}`,
      service: services[Math.floor(Math.pow(r(), 1.6) * services.length)],
      date: date.toISOString().slice(0, 10),
      slot: slots[Math.floor(r() * slots.length)],
      notes: r() < 0.5 ? ["Chain noise at high RPM", "Due for 10,000 km service", "Want quickshifter fitted", "Check engine light on", "Brake pads feel soft"][Math.floor(r() * 5)] : undefined,
      status: status as AdminBooking["status"],
    };
  }).sort((a, b) => a.date.localeCompare(b.date));
}

export const mockCoupons = (): AdminCoupon[] => [
  { id: "cp1", code: "RIDE46", type: "percent", value: 10, minOrder: 0, uses: 38, active: true },
  { id: "cp2", code: "MONSOON500", type: "flat", value: 500, minOrder: 4999, uses: 12, maxUses: 100, expiresAt: "2027-01-31", active: true },
  { id: "cp3", code: "GARAGE15", type: "percent", value: 15, minOrder: 9999, uses: 4, maxUses: 50, active: true },
  { id: "cp4", code: "ONAM2026", type: "percent", value: 20, minOrder: 2999, uses: 96, expiresAt: "2026-09-20", active: false },
];

export const mockSettings = (): StoreSettings => ({
  storeName: "SECTOR 46",
  orderEmail: "orders@sector46.in",
  ccEmails: "",
  phone: "+91 98950 00046",
  whatsapp: "+91 98950 00046",
  freeShippingOver: 4999,
  flatShipping: 149,
  codEnabled: true,
  codFee: 49,
  lowStockAt: 5,
  notify: { newOrder: true, newBooking: true, lowStock: true, dailySummary: false, customerShipped: true },
  gstin: "32ABCDE1234F1Z5",
});

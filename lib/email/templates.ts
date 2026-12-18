/** Branded transactional emails (inline styles only — email clients ignore <style>). */
const SITE = "https://www.sector46.com";
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function shell(title: string, body: string) {
  return `<div style="background:#0b0b0c;padding:32px 12px;font-family:Arial,Helvetica,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#141416;padding:32px;border-top:4px solid #c8ff00">
<p style="margin:0 0 24px;font-size:20px;font-weight:bold;letter-spacing:4px;color:#ffffff">SECTOR 46</p>
<h2 style="margin:0 0 16px;font-size:20px;color:#ffffff">${title}</h2>
${body}
<p style="margin:28px 0 0;font-size:12px;line-height:1.6;color:#77777b">SECTOR 46 Performance Garage · Thiruvananthapuram<br><a href="${SITE}" style="color:#c8ff00">www.sector46.com</a> · Reply to this email for help</p>
</div></div>`;
}
const p = (t: string) => `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#b5b5b8">${t}</p>`;
const row = (k: string, v: string) =>
  `<tr><td style="padding:6px 0;color:#77777b;font-size:13px;width:38%">${k}</td><td style="padding:6px 0;color:#ffffff;font-size:13px">${v}</td></tr>`;

export type OrderRow = {
  number: string;
  created_at: string;
  customer: { name?: string; email?: string; phone?: string };
  shipping: { line1?: string; line2?: string; city?: string; state?: string; pin?: string };
  delivery: string;
  payment: { method?: string };
  lines: { name: string; brand?: string; size?: string; color?: string; price: number; qty: number }[];
  subtotal: number;
  shipping_fee: number;
  discount: number;
  total: number;
};

function orderTable(o: OrderRow) {
  const items = o.lines
    .map(
      (l) => `<tr><td style="padding:8px 0;border-bottom:1px solid #26262a;color:#ffffff;font-size:13px">${esc(l.name)}${
        l.size || l.color ? `<br><span style="color:#77777b;font-size:12px">${esc([l.size, l.color].filter(Boolean).join(" · "))}</span>` : ""
      }</td><td style="padding:8px 0;border-bottom:1px solid #26262a;color:#b5b5b8;font-size:13px;text-align:center">× ${l.qty}</td><td style="padding:8px 0;border-bottom:1px solid #26262a;color:#ffffff;font-size:13px;text-align:right">${inr(l.price * l.qty)}</td></tr>`,
    )
    .join("");
  const tot = (k: string, v: string, strong = false) =>
    `<tr><td colspan="2" style="padding:4px 0;color:${strong ? "#ffffff" : "#77777b"};font-size:${strong ? 15 : 13}px;${strong ? "font-weight:bold" : ""}">${k}</td><td style="padding:4px 0;text-align:right;color:${strong ? "#c8ff00" : "#ffffff"};font-size:${strong ? 15 : 13}px;${strong ? "font-weight:bold" : ""}">${v}</td></tr>`;
  return `<table style="width:100%;border-collapse:collapse;margin:8px 0 16px">${items}
${tot("Subtotal", inr(o.subtotal))}${o.discount ? tot("Discount", "− " + inr(o.discount)) : ""}${tot("Shipping & fees", o.shipping_fee ? inr(o.shipping_fee) : "Free")}${tot("Total (incl. GST)", inr(o.total), true)}</table>`;
}
const address = (o: OrderRow) =>
  o.delivery === "Garage pickup"
    ? "Pickup from the SECTOR 46 garage"
    : esc([o.shipping.line1, o.shipping.line2, o.shipping.city, o.shipping.state, o.shipping.pin].filter(Boolean).join(", "));

export function orderCustomerEmail(o: OrderRow) {
  const cod = /cash/i.test(o.payment.method ?? "") || /cod/i.test(o.payment.method ?? "");
  return {
    subject: `Order ${o.number} confirmed — SECTOR 46`,
    html: shell(
      "Thanks — your order is in",
      p(`Hi ${esc(o.customer.name || "rider")}, we've received order <b style="color:#ffffff">${esc(o.number)}</b>. We'll message you when it's packed and on its way.`) +
        orderTable(o) +
        `<table style="width:100%;border-collapse:collapse">${row("Delivery", esc(o.delivery))}${row("Address", address(o))}${row("Payment", esc(o.payment.method) + (cod ? " — pay when it arrives" : ""))}</table>` +
        `<p style="margin:24px 0 0"><a href="${SITE}/account" style="display:inline-block;background:#c8ff00;color:#000000;padding:12px 22px;font-size:13px;font-weight:bold;letter-spacing:2px;text-decoration:none">VIEW YOUR ORDER</a></p>`,
    ),
  };
}

export function orderAdminEmail(o: OrderRow) {
  return {
    subject: `🛒 New order ${o.number} — ${inr(o.total)} (${o.payment.method ?? ""})`,
    html: shell(
      `New order ${esc(o.number)}`,
      `<table style="width:100%;border-collapse:collapse">${row("Customer", esc(o.customer.name))}${row("Phone", esc(o.customer.phone))}${row("Email", esc(o.customer.email))}${row("Delivery", esc(o.delivery))}${row("Address", address(o))}${row("Payment", esc(o.payment.method))}</table>` +
        orderTable(o) +
        `<p style="margin:16px 0 0"><a href="${SITE}/admin/orders" style="display:inline-block;background:#c8ff00;color:#000000;padding:12px 22px;font-size:13px;font-weight:bold;letter-spacing:2px;text-decoration:none">OPEN IN ADMIN</a></p>`,
    ),
  };
}

export type BookingRow = { id: string; name: string; phone: string; email?: string | null; bike: string; reg?: string | null; service: string; date: string; slot: string; notes?: string | null };
const bkRef = (b: BookingRow) => "BK-" + b.id.slice(0, 6).toUpperCase();
const bkDate = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const bkTable = (b: BookingRow) =>
  `<table style="width:100%;border-collapse:collapse">${row("Reference", esc(bkRef(b)))}${row("Service", esc(b.service))}${row("Date", esc(bkDate(b.date)))}${row("Time", esc(b.slot))}${row("Bike", esc(b.bike))}${b.reg ? row("Registration", esc(b.reg)) : ""}${b.notes ? row("Notes", esc(b.notes)) : ""}</table>`;

export function bookingCustomerEmail(b: BookingRow) {
  return {
    subject: `Booking ${bkRef(b)} received — SECTOR 46`,
    html: shell("Your garage slot is requested", p(`Hi ${esc(b.name)}, thanks for booking with SECTOR 46. We'll call you on ${esc(b.phone)} to confirm the slot.`) + bkTable(b)),
  };
}
export function bookingAdminEmail(b: BookingRow) {
  return {
    subject: `🔧 New booking ${bkRef(b)} — ${b.service}, ${bkDate(b.date)} ${b.slot}`,
    html: shell(
      `New service booking`,
      `<table style="width:100%;border-collapse:collapse">${row("Customer", esc(b.name))}${row("Phone", esc(b.phone))}${b.email ? row("Email", esc(b.email)) : ""}</table>` +
        bkTable(b) +
        `<p style="margin:16px 0 0"><a href="${SITE}/admin/bookings" style="display:inline-block;background:#c8ff00;color:#000000;padding:12px 22px;font-size:13px;font-weight:bold;letter-spacing:2px;text-decoration:none">OPEN IN ADMIN</a></p>`,
    ),
  };
}

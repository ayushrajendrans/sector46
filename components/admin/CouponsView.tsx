"use client";
import { useState } from "react";
import clsx from "clsx";
import type { AdminCoupon } from "@/lib/admin/types";
import { deleteCoupon, saveCoupon, useCoupons } from "@/lib/admin/api";
import { formatINR } from "@/lib/format";
import { toast } from "@/store/toast";
import { Btn, Card, Empty, Input, PageHeader, Pill, Select, Toggle, fmtDate } from "@/components/admin/ui";

const blank = (): AdminCoupon => ({ id: `c${Date.now().toString(36)}`, code: "", type: "percent", value: 10, minOrder: 0, uses: 0, active: true });

export function CouponsView() {
  const coupons = useCoupons();
  const [edit, setEdit] = useState<AdminCoupon | null>(null);
  const [err, setErr] = useState<Record<string, string>>({});
  const [del, setDel] = useState<string | null>(null);

  const expired = (c: AdminCoupon) => !!c.expiresAt && new Date(c.expiresAt) < new Date();
  const label = (c: AdminCoupon) => (c.type === "percent" ? `${c.value}% off` : `${formatINR(c.value)} off`);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    const x: Record<string, string> = {};
    if (!/^[A-Z0-9]{3,16}$/.test(edit.code)) x.code = "3–16 letters/numbers, no spaces";
    else if (coupons.some((c) => c.code === edit.code && c.id !== edit.id)) x.code = "This code already exists";
    if (!(edit.value > 0) || (edit.type === "percent" && edit.value > 90)) x.value = edit.type === "percent" ? "Between 1 and 90" : "Enter an amount";
    setErr(x);
    if (Object.keys(x).length) return;
    await saveCoupon(edit);
    toast.success(coupons.some((c) => c.id === edit.id) ? "Coupon saved" : "Coupon created", `${edit.code} · ${label(edit)}`);
    setEdit(null);
  };

  return (
    <>
      <PageHeader title="Coupons" sub="Discount codes customers can enter at checkout" actions={<Btn variant="primary" onClick={() => { setEdit(blank()); setErr({}); }}>+ New coupon</Btn>} />
      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="grid content-start gap-3 md:grid-cols-2">
          {coupons.length === 0 && <Card className="md:col-span-2"><Empty title="No coupons yet" /></Card>}
          {coupons.map((c) => {
            const live = c.active && !expired(c) && (!c.maxUses || c.uses < c.maxUses);
            return (
              <div key={c.id} className={clsx("cut-br relative overflow-hidden border bg-ink-900 p-5 [--cut:18px]", live ? "border-lime/40" : "border-line opacity-70")}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-xl font-bold tracking-[0.08em]">{c.code}</p>
                    <p className="mt-1 text-[14px] text-lime">{label(c)}{c.minOrder ? <span className="text-white/55"> on orders over {formatINR(c.minOrder)}</span> : null}</p>
                  </div>
                  {live ? <Pill tone="lime">Active</Pill> : <Pill>{expired(c) ? "Expired" : !c.active ? "Paused" : "Used up"}</Pill>}
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-[12px] text-white/55">
                    <span>{c.uses} used{c.maxUses ? ` of ${c.maxUses}` : ""}</span>
                    <span>{c.expiresAt ? `Ends ${fmtDate(c.expiresAt)}` : "No end date"}</span>
                  </div>
                  {c.maxUses ? <div className="mt-1.5 h-1 bg-white/10"><div className="h-full bg-lime" style={{ width: `${Math.min(100, (c.uses / c.maxUses) * 100)}%` }} /></div> : null}
                </div>
                <div className="mt-4 flex gap-2">
                  <Btn size="sm" onClick={() => { setEdit(c); setErr({}); }}>Edit</Btn>
                  <Btn size="sm" variant="ghost" onClick={async () => { await saveCoupon({ ...c, active: !c.active }); toast.success(c.active ? "Coupon paused" : "Coupon activated"); }}>{c.active ? "Pause" : "Activate"}</Btn>
                  {del === c.id ? (
                    <Btn size="sm" variant="danger" className="ml-auto" onClick={async () => { await deleteCoupon(c.id); setDel(null); toast.success("Coupon deleted"); }}>Confirm delete</Btn>
                  ) : (
                    <Btn size="sm" variant="ghost" className="ml-auto text-[#ff8a8a]" onClick={() => setDel(c.id)}>Delete</Btn>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="xl:sticky xl:top-24 xl:self-start">
          {edit ? (
            <Card title={coupons.some((c) => c.id === edit.id) ? `Edit ${edit.code}` : "New coupon"}>
              <form onSubmit={submit} className="space-y-4" noValidate>
                <Input label="Code" name="code" required value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase().replace(/\s/g, "") })} error={err.code} placeholder="e.g. RIDE46" className="[&_input]:font-display [&_input]:tracking-[0.1em]" />
                <div className="grid grid-cols-2 gap-3">
                  <Select label="Type" value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value as AdminCoupon["type"] })}>
                    <option value="percent">% off</option>
                    <option value="flat">₹ off</option>
                  </Select>
                  <Input label="Value" type="number" min={1} prefix={edit.type === "flat" ? "₹" : undefined} value={edit.value || ""} onChange={(e) => setEdit({ ...edit, value: Number(e.target.value) })} error={err.value} />
                </div>
                <Input label="Minimum order" type="number" min={0} prefix="₹" value={edit.minOrder || ""} onChange={(e) => setEdit({ ...edit, minOrder: Number(e.target.value) })} hint="0 = no minimum" />
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Usage limit" type="number" min={0} value={edit.maxUses ?? ""} onChange={(e) => setEdit({ ...edit, maxUses: e.target.value ? Number(e.target.value) : undefined })} hint="Empty = unlimited" />
                  <Input label="Ends on" type="date" value={edit.expiresAt?.slice(0, 10) ?? ""} onChange={(e) => setEdit({ ...edit, expiresAt: e.target.value ? new Date(e.target.value + "T23:59:00+05:30").toISOString() : undefined })} />
                </div>
                <Toggle checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} label="Active" hint="Customers can use it right away" />
                <div className="flex gap-2 pt-2">
                  <Btn type="submit" variant="primary" className="flex-1">Save coupon</Btn>
                  <Btn variant="ghost" onClick={() => setEdit(null)}>Cancel</Btn>
                </div>
              </form>
            </Card>
          ) : (
            <Card>
              <p className="text-[13px] leading-relaxed text-white/55">Create codes for festivals, Instagram campaigns or loyal riders. Percentage and flat discounts, minimum order, usage limits and end dates are supported.</p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

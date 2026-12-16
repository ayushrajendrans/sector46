"use client";
import { useMemo, useState } from "react";
import clsx from "clsx";
import type { AdminBooking, BookingStatus } from "@/lib/admin/types";
import { updateBooking, useBookings } from "@/lib/admin/api";
import { toast } from "@/store/toast";
import { BookingBadge, Btn, BtnLink, Card, Empty, PageHeader, Select, fmtDate, relTime } from "@/components/admin/ui";

const STATUSES: BookingStatus[] = ["requested", "confirmed", "in-progress", "completed", "cancelled"];

export function BookingsView() {
  const bookings = useBookings();
  const [tab, setTab] = useState<"upcoming" | "requests" | "past" | "all">("upcoming");
  const [open, setOpen] = useState<string | null>(null);
  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const list = useMemo(() => {
    const t = today.getTime();
    const f = bookings.filter((b) => {
      const d = new Date(b.date).getTime();
      if (tab === "requests") return b.status === "requested";
      if (tab === "upcoming") return d >= t && b.status !== "cancelled" && b.status !== "completed";
      if (tab === "past") return d < t || b.status === "completed" || b.status === "cancelled";
      return true;
    });
    return f.sort((a, b) => (tab === "past" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  }, [bookings, tab, today]);

  // group by day
  const groups = list.reduce<Record<string, AdminBooking[]>>((acc, b) => {
    const k = b.date.slice(0, 10);
    (acc[k] ||= []).push(b);
    return acc;
  }, {});
  const counts = { requests: bookings.filter((b) => b.status === "requested").length };

  const setStatus = async (b: AdminBooking, status: BookingStatus) => {
    await updateBooking(b.id, status);
    toast.success(`Booking ${status.replace("-", " ")}`, status === "confirmed" ? `Send ${b.name.split(" ")[0]} a confirmation on WhatsApp.` : undefined);
  };
  const dayLabel = (iso: string) => {
    const d = new Date(iso);
    const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
    const base = d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
    return diff === 0 ? `Today · ${base}` : diff === 1 ? `Tomorrow · ${base}` : base;
  };

  return (
    <>
      <PageHeader title="Service bookings" sub={`${counts.requests} new request${counts.requests === 1 ? "" : "s"} waiting for confirmation`} />
      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {(
          [
            ["upcoming", "Upcoming"],
            ["requests", `Requests · ${counts.requests}`],
            ["past", "Past"],
            ["all", "All"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={clsx("relative h-10 shrink-0 px-3 text-[13px]", tab === k ? "text-white" : "text-white/50 hover:text-white")}>
            {l}
            {tab === k && <span className="absolute inset-x-0 -bottom-px h-[2px] bg-lime" />}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Card><Empty title="Nothing here" body="New bookings from the Services page show up here." /></Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(groups).map(([day, items]) => (
            <section key={day}>
              <h2 className="mb-2 font-display text-[12px] font-bold uppercase tracking-[0.14em] text-white/60">{dayLabel(day)}</h2>
              <Card pad={false}>
                <ul>
                  {items.map((b) => (
                    <li key={b.id} className="border-b border-line/60 last:border-0">
                      <button type="button" onClick={() => setOpen(open === b.id ? null : b.id)} aria-expanded={open === b.id} className="grid w-full grid-cols-[1fr_auto] items-center gap-3 px-5 py-3.5 text-left hover:bg-white/[0.03] md:grid-cols-[180px_1fr_200px_120px]">
                        <span className="hidden text-[12px] text-white/55 md:block">{b.slot}</span>
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-medium">{b.service}</span>
                          <span className="block truncate text-[12px] text-white/50">{b.name} · {b.bike}</span>
                        </span>
                        <span className="hidden text-[12px] text-white/50 md:block">{b.reg}</span>
                        <span className="justify-self-end"><BookingBadge status={b.status} /></span>
                      </button>
                      {open === b.id && (
                        <div className="grid gap-4 border-t border-line/60 bg-black/40 px-5 py-4 md:grid-cols-[1fr_260px]">
                          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[13px]">
                            <dt className="text-white/45">Customer</dt><dd>{b.name}</dd>
                            <dt className="text-white/45">Phone</dt><dd><a href={`tel:${b.phone}`} className="hover:text-lime">{b.phone}</a></dd>
                            <dt className="text-white/45">Bike</dt><dd>{b.bike}{b.reg ? ` · ${b.reg}` : ""}</dd>
                            <dt className="text-white/45">Slot</dt><dd>{fmtDate(b.date)} · {b.slot}</dd>
                            <dt className="text-white/45">Requested</dt><dd>{relTime(b.createdAt)}</dd>
                            {b.notes && <><dt className="text-white/45">Notes</dt><dd>{b.notes}</dd></>}
                          </dl>
                          <div className="space-y-2">
                            {b.status === "requested" && <Btn variant="primary" className="w-full" onClick={() => setStatus(b, "confirmed")}>Confirm booking</Btn>}
                            {b.status === "confirmed" && <Btn variant="primary" className="w-full" onClick={() => setStatus(b, "in-progress")}>Bike received — start job</Btn>}
                            {b.status === "in-progress" && <Btn variant="primary" className="w-full" onClick={() => setStatus(b, "completed")}>Mark completed</Btn>}
                            <Select aria-label="Change status" value={b.status} onChange={(e) => setStatus(b, e.target.value as BookingStatus)}>
                              {STATUSES.map((s) => <option key={s} value={s}>{s.replace("-", " ")}</option>)}
                            </Select>
                            <BtnLink className="w-full" href={`https://wa.me/${b.phone.replace(/\D/g, "")}?text=${encodeURIComponent(`Hi ${b.name.split(" ")[0]}, your ${b.service} at SECTOR 46 is confirmed for ${fmtDate(b.date)}, ${b.slot}. See you!`)}`} target="_blank" rel="noreferrer">Message on WhatsApp</BtnLink>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

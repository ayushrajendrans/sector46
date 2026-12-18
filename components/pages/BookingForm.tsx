"use client";
import { useEffect, useState } from "react";
import { Field, SelectField, TextArea, validators } from "@/components/forms/Field";
import { Button, ArrowIcon } from "@/components/ui/Button";
import type { BikeCatalog } from "@/lib/api";
import type { Service } from "@/lib/types";

import { createBooking } from "@/lib/shop/orders";
import { useAuth } from "@/store/auth";
// TODO: notify the garage by email/WhatsApp (Resend step)

export function BookingForm({ services, bikes }: { services: Service[]; bikes: BikeCatalog }) {
  const account = useAuth((s) => s.user);
  const today = new Date();
  const min = new Date(today.getTime() + 86400000).toISOString().slice(0, 10);
  const [f, setF] = useState({ name: "", phone: "", make: "", model: "", year: "", reg: "", service: services[0]?.slug ?? "", date: "", slot: "Morning (9:30–12:30)", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [ref, setRef] = useState("");
  // preselect from ?service=slug (links on the service cards)
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("service");
    if (want && services.some((s) => s.slug === want)) setF((s) => ({ ...s, service: want }));
  }, [services]);
  const set = (k: keyof typeof f, v: string) => {
    setF((s) => ({ ...s, [k]: v, ...(k === "make" ? { model: "" } : {}) }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {
      name: validators.required(f.name),
      phone: validators.phoneIN(f.phone),
      make: validators.required(f.make),
      model: validators.required(f.model),
      date: f.date ? "" : "Pick a date",
    };
    const clean = Object.fromEntries(Object.entries(er).filter(([, v]) => v));
    setErrors(clean);
    if (Object.keys(clean).length) {
      document.getElementById(`bk-${Object.keys(clean)[0]}`)?.focus();
      return;
    }
    setState("busy");
    try {
      const r = await createBooking({
        name: f.name,
        phone: f.phone,
        email: account?.email ?? "",
        bike: [f.make, f.model, f.year].filter(Boolean).join(" "),
        reg: f.reg,
        service: services.find((s) => s.slug === f.service)?.name ?? f.service,
        date: f.date,
        slot: f.slot,
        notes: f.notes,
      });
      setRef(r.ref);
      setState("done");
    } catch (x) {
      setErrors({ date: x instanceof Error ? x.message : "Could not send the booking. Please call us." });
      setState("idle");
    }
  };

  if (state === "done")
    return (
      <div role="status" className="cut-tl-br bg-ink-800 p-8 [--cut:24px] md:p-12">
        <p className="label text-lime">Request received · {ref}</p>
        <h3 className="h2 mt-4">See you at the garage, {f.name.split(" ")[0]}.</h3>
        <p className="mt-4 max-w-lg text-white/70">
          We&apos;ll call {f.phone} within working hours to confirm your {services.find((s) => s.slug === f.service)?.name.toLowerCase()} slot on{" "}
          {new Date(f.date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}.
        </p>
        <button type="button" onClick={() => setState("idle")} className="label mt-8 text-white/60 underline underline-offset-4 hover:text-lime">
          Book another bike
        </button>
      </div>
    );

  return (
    <form onSubmit={onSubmit} noValidate className="cut-tl-br grid gap-5 bg-ink-800 p-6 [--cut:24px] md:grid-cols-2 md:p-10">
      <Field id="bk-name" label="Your name" name="name" autoComplete="name" required value={f.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
      <Field id="bk-phone" label="Mobile" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="98950 00046" value={f.phone} onChange={(e) => set("phone", e.target.value)} error={errors.phone} />
      <SelectField id="bk-make" label="Bike make" name="make" required value={f.make} onChange={(e) => set("make", e.target.value)} error={errors.make}>
        <option value="">Select make</option>
        {Object.keys(bikes).map((m) => (
          <option key={m}>{m}</option>
        ))}
        <option>Other</option>
      </SelectField>
      {f.make === "Other" ? (
        <Field id="bk-model" label="Bike model" name="model" required value={f.model} onChange={(e) => set("model", e.target.value)} error={errors.model} />
      ) : (
        <SelectField id="bk-model" label="Bike model" name="model" required value={f.model} onChange={(e) => set("model", e.target.value)} error={errors.model} disabled={!f.make}>
          <option value="">{f.make ? "Select model" : "Pick a make first"}</option>
          {(bikes[f.make] ?? []).map((m) => (
            <option key={m}>{m}</option>
          ))}
        </SelectField>
      )}
      <Field label="Year" name="year" inputMode="numeric" maxLength={4} placeholder="2022" value={f.year} onChange={(e) => set("year", e.target.value.replace(/\D/g, ""))} />
      <Field label="Registration no." name="reg" placeholder="KL 01 AB 1234" value={f.reg} onChange={(e) => set("reg", e.target.value.toUpperCase())} />
      <SelectField className="md:col-span-2" label="Service type" name="service" required value={f.service} onChange={(e) => set("service", e.target.value)}>
        {services.map((s) => (
          <option key={s.slug} value={s.slug}>
            {s.name} — {s.tagline}
          </option>
        ))}
      </SelectField>
      <Field id="bk-date" label="Preferred date" name="date" type="date" min={min} required value={f.date} onChange={(e) => set("date", e.target.value)} error={errors.date} className="[color-scheme:dark]" />
      <SelectField label="Preferred slot" name="slot" value={f.slot} onChange={(e) => set("slot", e.target.value)}>
        <option>Morning (9:30–12:30)</option>
        <option>Afternoon (12:30–4:00)</option>
        <option>Evening (4:00–7:30)</option>
      </SelectField>
      <TextArea className="md:col-span-2" label="What's going on with the bike?" name="notes" placeholder="Odometer, symptoms, parts you want fitted…" value={f.notes} onChange={(e) => set("notes", e.target.value)} />
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <Button type="submit" size="lg" disabled={state === "busy"} icon={<ArrowIcon />} magnetic={false}>
          {state === "busy" ? "Sending…" : "Request booking"}
        </Button>
        <p className="text-[12px] text-white/55">No payment now. We confirm by phone.</p>
      </div>
    </form>
  );
}

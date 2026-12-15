"use client";
import { useState } from "react";
import { Field, SelectField, TextArea, validators } from "@/components/forms/Field";
import { Button, ArrowIcon } from "@/components/ui/Button";

// TODO: Phase 2 – connect to API (CRM / email)
async function sendMessage(data: Record<string, string>) {
  console.log("[contact] message", data);
  await new Promise((r) => setTimeout(r, 600));
  return { ok: true };
}

export function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", phone: "", topic: "Product question", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const set = (k: keyof typeof f, v: string) => {
    setF((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = Object.fromEntries(
      Object.entries({
        name: validators.required(f.name),
        email: validators.email(f.email),
        phone: f.phone ? validators.phoneIN(f.phone) : "",
        message: f.message.trim().length < 10 ? "Tell us a little more (10+ characters)" : "",
      }).filter(([, v]) => v)
    );
    setErrors(er);
    if (Object.keys(er).length) return;
    setState("busy");
    await sendMessage(f);
    setState("done");
  };

  if (state === "done")
    return (
      <div role="status" className="cut-tl-br bg-ink-800 p-8 [--cut:24px] md:p-10">
        <p className="label text-lime">Message sent</p>
        <p className="h3 mt-4">Thanks, {f.name.split(" ")[0]}. We reply within one working day.</p>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate className="cut-tl-br grid gap-5 bg-ink-800 p-6 [--cut:24px] md:grid-cols-2 md:p-10">
      <Field label="Name" name="name" autoComplete="name" required value={f.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
      <Field label="Email" name="email" type="email" autoComplete="email" required value={f.email} onChange={(e) => set("email", e.target.value)} error={errors.email} />
      <Field label="Mobile (optional)" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} error={errors.phone} />
      <SelectField label="Topic" name="topic" value={f.topic} onChange={(e) => set("topic", e.target.value)}>
        <option>Product question</option>
        <option>Order & delivery</option>
        <option>Returns & exchange</option>
        <option>Service enquiry</option>
        <option>Partnerships</option>
      </SelectField>
      <TextArea className="md:col-span-2" label="Message" name="message" required value={f.message} onChange={(e) => set("message", e.target.value)} error={errors.message} />
      <div className="md:col-span-2">
        <Button type="submit" size="lg" disabled={state === "busy"} icon={<ArrowIcon />} magnetic={false}>
          {state === "busy" ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}

"use client";
import clsx from "clsx";
import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

const base =
  "w-full border border-line bg-black px-4 text-[15px] text-white placeholder:text-white/30 transition-colors focus:border-lime focus:outline-none aria-[invalid=true]:border-lime/80";

type Common = { label: string; error?: string; hint?: string; className?: string };

export const Field = forwardRef<HTMLInputElement, Common & InputHTMLAttributes<HTMLInputElement>>(function Field(
  { label, error, hint, className, id, ...rest },
  ref
) {
  const fid = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={fid} className="label mb-2 block text-white/60">
        {label}
        {rest.required && <span className="text-lime"> *</span>}
      </label>
      <input ref={ref} id={fid} aria-invalid={!!error} aria-describedby={error ? `${fid}-err` : hint ? `${fid}-hint` : undefined} className={clsx(base, "h-12")} {...rest} />
      {error ? (
        <p id={`${fid}-err`} className="mt-1.5 text-[12px] text-lime">{error}</p>
      ) : hint ? (
        <p id={`${fid}-hint`} className="mt-1.5 text-[12px] text-white/40">{hint}</p>
      ) : null}
    </div>
  );
});

export function SelectField({ label, error, className, id, children, ...rest }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const fid = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={fid} className="label mb-2 block text-white/60">
        {label}
        {rest.required && <span className="text-lime"> *</span>}
      </label>
      <select id={fid} aria-invalid={!!error} className={clsx(base, "h-12 appearance-none")} {...rest}>
        {children}
      </select>
      {error && <p className="mt-1.5 text-[12px] text-lime">{error}</p>}
    </div>
  );
}

export function TextArea({ label, error, className, id, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const fid = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={fid} className="label mb-2 block text-white/60">
        {label}
        {rest.required && <span className="text-lime"> *</span>}
      </label>
      <textarea id={fid} aria-invalid={!!error} className={clsx(base, "min-h-32 py-3")} {...rest} />
      {error && <p className="mt-1.5 text-[12px] text-lime">{error}</p>}
    </div>
  );
}

export const validators = {
  required: (v: string) => (v.trim() ? "" : "Required"),
  email: (v: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Enter a valid email"),
  phoneIN: (v: string) => (/^(\+91[\s-]?)?[6-9]\d{9}$/.test(v.replace(/\s/g, "")) ? "" : "Enter a 10-digit Indian mobile number"),
  pin: (v: string) => (/^[1-9]\d{5}$/.test(v.trim()) ? "" : "Enter a 6-digit PIN code"),
};

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

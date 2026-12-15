import clsx from "clsx";

/** Small section label with a thin lime vertical rule (brand PDF style). */
export function SectionLabel({ children, sub, className }: { children: React.ReactNode; sub?: string; className?: string }) {
  return (
    <div className={clsx("flex items-stretch gap-3", className)}>
      <span aria-hidden className="w-[3px] shrink-0 bg-lime" />
      <div className="py-0.5">
        <p className="label text-white">{children}</p>
        {sub && <p className="mt-1 text-[13px] leading-snug text-mute">{sub}</p>}
      </div>
    </div>
  );
}

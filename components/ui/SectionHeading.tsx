import clsx from "clsx";
import type { ReactNode } from "react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { RevealText } from "@/components/ui/Reveal";

export function SectionHeading({
  label,
  sub,
  title,
  highlight,
  aside,
  className,
  id,
}: {
  id?: string;
  label: string;
  sub?: string;
  title: string;
  highlight?: string[];
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("mb-10 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between", className)}>
      <div className="max-w-3xl">
        <SectionLabel sub={sub}>{label}</SectionLabel>
        <RevealText id={id} text={title} highlight={highlight} className="h2 mt-6" />
      </div>
      {aside && <div className="shrink-0">{aside}</div>}
    </div>
  );
}

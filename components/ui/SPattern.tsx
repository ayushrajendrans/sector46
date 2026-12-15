import clsx from "clsx";
import { useId } from "react";

/** The angular brand "S" — polygon traced from the Branding PDF (viewBox 930×630). */
export const S_POINTS = "930,0 465,0 0,417 480,417 271,630 480,630 797,311 352,311 535,127 803,127";

/** Repeating chevron "S" texture. Use at 5–8% opacity. */
export function SPattern({
  className,
  opacity = 0.06,
  scale = 0.06,
  color = "#ffffff",
}: {
  className?: string;
  opacity?: number;
  scale?: number;
  color?: string;
}) {
  const id = useId().replace(/:/g, "");
  const tw = 640 * scale;
  const th = 720 * scale;
  return (
    <svg aria-hidden className={clsx("pointer-events-none absolute inset-0 h-full w-full", className)} style={{ opacity }}>
      <defs>
        <pattern id={`sp-${id}`} width={tw} height={th} patternUnits="userSpaceOnUse">
          <polygon points={S_POINTS} fill={color} transform={`scale(${scale})`} />
          <polygon points={S_POINTS} fill={color} transform={`translate(${-tw} 0) scale(${scale})`} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#sp-${id})`} />
    </svg>
  );
}

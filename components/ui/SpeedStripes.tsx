import clsx from "clsx";

/**
 * Brand speed stripes: lime + blue parallelograms, side by side, ~62° slant
 * (matches the stripes in the logo / brand pages).
 */
export function SpeedStripes({
  className,
  thickness = 10,
  gap = 6,
  ratio = 0.45,
  vertical = false,
}: {
  className?: string;
  thickness?: number; // lime stripe thickness in px
  gap?: number;
  ratio?: number; // blue stripe thickness relative to lime
  vertical?: boolean;
}) {
  const blue = Math.max(2, Math.round(thickness * ratio));
  return (
    <div
      aria-hidden
      className={clsx("pointer-events-none flex", vertical ? "flex-row" : "flex-col", className)}
      style={{ gap }}
    >
      <span className="block bg-lime" style={vertical ? { width: thickness } : { height: thickness }} />
      <span className="block bg-blue" style={vertical ? { width: blue } : { height: blue }} />
    </div>
  );
}

/** Diagonal stripe pair used as a decorative slash (rotated block). */
export function StripeSlash({ className, width = 22 }: { className?: string; width?: number }) {
  return (
    <span aria-hidden className={clsx("pointer-events-none inline-flex h-full", className)} style={{ transform: "skewX(-28deg)", gap: width * 0.3 }}>
      <span className="block h-full bg-lime" style={{ width }} />
      <span className="block h-full bg-blue" style={{ width: width * 0.45 }} />
    </span>
  );
}

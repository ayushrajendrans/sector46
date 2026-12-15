import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";

/**
 * Brand logo — raster extracted 1:1 from the Branding PDF (no recolour, no effects).
 * Clear space (1× S height) is handled by the parent layout (see Header).
 * Phase 2 / final: swap PNGs for the master SVGs from the designer.
 */
const SRC = {
  mark: { src: "/brand/logo-mark.png", w: 600, h: 309 },
  full: { src: "/brand/logo-full.png", w: 900, h: 656 },
  wordmark: { src: "/brand/logo-wordmark.png", w: 900, h: 170 },
  s: { src: "/brand/logo-s.png", w: 400, h: 271 },
} as const;

export function Logo({
  variant = "mark",
  height,
  className,
  priority,
}: {
  variant?: keyof typeof SRC;
  height: number;
  className?: string;
  priority?: boolean;
}) {
  const a = SRC[variant];
  const width = Math.round((a.w / a.h) * height);
  return (
    <Image
      src={a.src}
      alt="SECTOR 46"
      width={width}
      height={height}
      priority={priority}
      sizes={`${width * 2}px`}
      className={clsx("block select-none", className)}
      style={{ height, width: "auto" }}
      draggable={false}
    />
  );
}

export function LogoLink({ height, className }: { height: number; className?: string }) {
  return (
    <Link href="/" aria-label="SECTOR 46 — home" className={clsx("inline-block", className)} data-cursor="link">
      <Logo variant="mark" height={height} priority />
    </Link>
  );
}

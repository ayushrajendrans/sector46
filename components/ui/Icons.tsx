import type { SVGProps } from "react";

const base = (p: SVGProps<SVGSVGElement>) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "square" as const,
  strokeLinejoin: "miter" as const,
  "aria-hidden": true,
  width: 22,
  height: 22,
  ...p,
});

export const SearchIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
);
export const BagIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M4 8h16l-1.5 13h-13z" /><path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8" /></svg>
);
export const HeartIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M12 20 4.2 12.3a4.6 4.6 0 0 1 6.5-6.5L12 7.1l1.3-1.3a4.6 4.6 0 0 1 6.5 6.5z" /></svg>
);
export const UserIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4.5 4.2-6.5 8-6.5s7 2 8 6.5" /></svg>
);
export const ChainLinkIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)} viewBox="0 0 16 28"><rect x="2" y="1.5" width="12" height="14" rx="6" /><rect x="2" y="12.5" width="12" height="14" rx="6" /><circle cx="8" cy="8.5" r="1.6" /><circle cx="8" cy="19.5" r="1.6" /></svg>
);

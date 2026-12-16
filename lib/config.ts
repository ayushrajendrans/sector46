/**
 * HERO MODE — switch to compare during design approval.
 *  'realtime' → procedural Three.js chain (R3F)
 *  'sequence' → scroll-scrubbed image sequence (Higgsfield export)
 */
export const HERO_MODE: "sequence" | "realtime" = "realtime";

/**
 * Frame sequence locations. Files are named frame_0001.webp … (ffmpeg `frame_%04d.webp`).
 * Currently pointing at generated PLACEHOLDER frames. When the Higgsfield export lands:
 *   desktop → /public/media/chain/        (1920×1080)
 *   mobile  → /public/media/chain/mobile/ (1080×1350)
 * then update `count` below.
 */
export const HERO_SEQUENCE = {
  desktop: { dir: "/media/chain-placeholder", count: 120, width: 1280, height: 720 },
  mobile: { dir: "/media/chain-placeholder/mobile", count: 120, width: 720, height: 900 },
  preload: 20,
} as const;

export const frameUrl = (dir: string, i: number) => `${dir}/frame_${String(i + 1).padStart(4, "0")}.webp`;

/** How long the hero stays pinned, as a multiple of viewport height. */
export const HERO_SCROLL_LENGTH = 2.6;

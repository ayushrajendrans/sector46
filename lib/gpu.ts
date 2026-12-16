/**
 * Detects software WebGL (SwiftShader / llvmpipe — no GPU acceleration, e.g. some VMs,
 * locked-down PCs and Lighthouse/PageSpeed headless runs). There we render a single
 * static frame instead of a continuous loop so the page stays responsive.
 */
let cached: boolean | null = null;

/**
 * Phones / tablets / low-end machines: touch-first or few cores or little RAM.
 * These get a lighter 3D path (no post-processing, simpler materials, capped pixel ratio).
 */
let lite: boolean | null = null;
export function isLowPower(): boolean {
  if (lite !== null) return lite;
  if (typeof window === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  lite =
    window.matchMedia("(pointer: coarse)").matches ||
    window.innerWidth < 768 ||
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 4;
  return lite;
}
export function isSoftwareGL(): boolean {
  if (cached !== null) return cached;
  if (typeof document === "undefined") return false;
  if ((window as Window & { __forceGPU?: number }).__forceGPU) return (cached = false); // used when capturing poster frames
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return (cached = true);
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const r = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).toLowerCase();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    cached = /swiftshader|llvmpipe|software|microsoft basic render/.test(r);
  } catch {
    cached = false;
  }
  return cached;
}

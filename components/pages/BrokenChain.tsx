"use client";
import { motion } from "framer-motion";

/** 404 illustration: a chain that snaps — the middle link drops, sparks fly. */
export function BrokenChain() {
  const link = (x: number, key: string, color = "#8a8f99") => (
    <g key={key} transform={`translate(${x} 0)`}>
      <rect x="0" y="-26" width="96" height="52" rx="26" fill="none" stroke={color} strokeWidth="10" />
      <circle cx="26" cy="0" r="9" fill={color} />
      <circle cx="70" cy="0" r="9" fill={color} />
    </g>
  );
  const sparks = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 1.2 - Math.PI * 0.85;
    return { x: Math.cos(a) * (70 + (i % 3) * 30), y: Math.sin(a) * (60 + (i % 4) * 22), d: 0.9 + (i % 5) * 0.06 };
  });

  return (
    <svg viewBox="-360 -160 720 360" className="w-full max-w-3xl" aria-hidden>
      <motion.g initial={{ x: 0, rotate: 0 }} animate={{ x: -28, rotate: -6 }} transition={{ delay: 0.9, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
        {link(-340, "l1")}
        {link(-260, "l2")}
        {link(-180, "l3")}
        {link(-100, "l4", "#a3a8b2")}
      </motion.g>
      <motion.g initial={{ x: 0, rotate: 0 }} animate={{ x: 28, rotate: 6 }} transition={{ delay: 0.9, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}>
        {link(84, "r1", "#a3a8b2")}
        {link(164, "r2")}
        {link(244, "r3")}
      </motion.g>
      {/* the snapped link */}
      <motion.g
        initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
        animate={{ x: 30, y: 150, rotate: 68, opacity: [1, 1, 0.9] }}
        transition={{ delay: 0.85, duration: 1.1, ease: [0.55, 0, 0.9, 0.4] }}
        style={{ transformOrigin: "0px 0px" }}
      >
        <g transform="translate(-48 0)">
          <rect x="0" y="-26" width="96" height="52" rx="26" fill="none" stroke="#EFF952" strokeWidth="10" strokeDasharray="200 40" />
          <circle cx="26" cy="0" r="9" fill="#EFF952" />
        </g>
      </motion.g>
      {sparks.map((s, i) => (
        <motion.circle
          key={i}
          r={i % 3 ? 2.5 : 4}
          fill={i % 4 ? "#EFF952" : "#1B56E2"}
          initial={{ cx: 0, cy: 0, opacity: 0 }}
          animate={{ cx: s.x, cy: s.y + 60, opacity: [0, 1, 0] }}
          transition={{ delay: 0.85, duration: s.d, ease: "easeOut" }}
        />
      ))}
      <motion.circle r="26" fill="#EFF952" initial={{ opacity: 0, scale: 0.2 }} animate={{ opacity: [0, 0.9, 0], scale: [0.2, 1.4, 2] }} transition={{ delay: 0.8, duration: 0.5 }} style={{ filter: "blur(10px)" }} />
    </svg>
  );
}

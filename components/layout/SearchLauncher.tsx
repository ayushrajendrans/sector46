"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useUI } from "@/store/ui";
import type { Category } from "@/lib/types";

// The overlay's code loads on first open only.
const SearchOverlay = dynamic(() => import("@/components/layout/SearchOverlay"), { ssr: false });

export function SearchLauncher({ categories }: { categories: Category[] }) {
  const open = useUI((s) => s.panel === "search");
  const toggle = useUI((s) => s.toggle);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (open) setLoaded(true);
  }, [open]);

  // ⌘K / Ctrl+K / "/" opens search anywhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input, textarea, select, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        toggle("search");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  return loaded ? <SearchOverlay categories={categories} /> : null;
}

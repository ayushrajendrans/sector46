"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useUI } from "@/store/ui";
import type { Category } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { SPattern } from "@/components/ui/SPattern";

const POPULAR = ["AGV", "Helmet", "Rynox jacket", "Chain kit", "KTM 390", "Gloves", "Brake pads"];

type Hit = { id: string; slug: string; name: string; brand: string; price: number; image: string };

export default function SearchOverlay({ categories }: { categories: Category[] }) {
  const open = useUI((s) => s.panel === "search");
  const close = useUI((s) => s.close);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<Hit[]>([]);

  // debounced fetch from /api/search (Phase 2: same contract, real backend)
  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: { results: Hit[] }) => setResults(d.results))
        .catch(() => {});
    }, 120);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  useEffect(() => {
    if (open) {
      setQ("");
      setActive(0);
      setTimeout(() => input.current?.focus(), 80);
    }
  }, [open]);

  const go = (href: string) => {
    close();
    router.push(href);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) go(`/product/${results[active].slug}`);
      else if (q.trim()) go(`/shop?q=${encodeURIComponent(q.trim())}`);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Search"
          className="fixed inset-0 z-[66] overflow-y-auto bg-black/95 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          data-lenis-prevent
        >
          <SPattern opacity={0.04} scale={0.07} />
          <motion.div aria-hidden className="pointer-events-none absolute left-0 top-0 h-[3px] w-full origin-left bg-lime" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} />
          <div className="container-x relative pb-16" style={{ paddingTop: "calc(var(--header-h) + 1rem)" }}>
            <div className="flex items-center justify-between">
              <p className="label text-white/50">Search the Sector</p>
              <button type="button" onClick={close} className="label flex h-11 items-center gap-2 text-white/60 hover:text-lime">
                Close <span aria-hidden>✕</span>
              </button>
            </div>
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}>
              <label htmlFor="site-search" className="sr-only">Search products</label>
              <input
                ref={input}
                id="site-search"
                type="search"
                role="combobox"
                aria-expanded={results.length > 0}
                aria-controls="search-results"
                aria-activedescendant={results[active] ? `sr-${results[active].id}` : undefined}
                autoComplete="off"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Helmets, KTM 390, Rynox…"
                className="mt-6 w-full border-b-2 border-white/15 bg-transparent pb-4 font-display text-[clamp(1.8rem,5vw,4.5rem)] font-bold uppercase tracking-tight text-white placeholder:text-white/15 focus:border-lime focus:outline-none"
              />
            </motion.div>

            {!q.trim() ? (
              <div className="mt-12 grid gap-12 md:grid-cols-2">
                <div>
                  <p className="label mb-4 text-white/50">Popular</p>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR.map((p) => (
                      <button key={p} type="button" onClick={() => setQ(p)} className="cut-br bg-ink-700 px-4 py-2.5 text-[14px] text-white/80 hover:bg-lime hover:text-black [--cut:8px]">
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="label mb-4 text-white/50">Categories</p>
                  <ul className="space-y-1">
                    {categories.map((c) => (
                      <li key={c.slug}>
                        <Link href={`/shop/${c.slug}`} onClick={close} className="group flex items-baseline gap-4 py-1.5 font-display text-2xl font-bold uppercase text-white/80 hover:text-lime">
                          {c.name}
                          <span className="text-[12px] font-normal normal-case tracking-normal text-white/55 group-hover:text-white/60">{c.tagline}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="mt-10">
                <p className="label mb-4 text-white/50" aria-live="polite">
                  {results.length ? `${results.length} result${results.length > 1 ? "s" : ""}` : "No matches"}
                </p>
                <ul id="search-results" role="listbox" className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {results.map((p, i) => (
                    <li key={p.id} id={`sr-${p.id}`} role="option" aria-selected={i === active}>
                      <Link
                        href={`/product/${p.slug}`}
                        onClick={close}
                        onMouseEnter={() => setActive(i)}
                        className={`cut-br flex items-center gap-4 p-3 transition-colors [--cut:12px] ${i === active ? "bg-ink-700" : "bg-ink-900 hover:bg-ink-800"}`}
                      >
                        <span className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden bg-black">
                          <Image src={p.image} alt="" fill sizes="56px" className="object-cover" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="label block text-white/55">{p.brand}</span>
                          <span className="mt-1 block truncate text-[15px]">{p.name}</span>
                        </span>
                        <span className="font-display text-[14px] font-bold text-lime">{formatINR(p.price)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {q.trim() && (
                  <button type="button" onClick={() => go(`/shop?q=${encodeURIComponent(q.trim())}`)} className="label mt-8 text-lime underline underline-offset-4">
                    See all results for “{q.trim()}” →
                  </button>
                )}
              </div>
            )}
            <p className="mt-16 hidden text-[12px] text-white/55 md:block">↑ ↓ to navigate · Enter to open · Esc to close · ⌘K anywhere</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

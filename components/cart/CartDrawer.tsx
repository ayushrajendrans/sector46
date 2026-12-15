"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { useUI } from "@/store/ui";
import { useCart, selectCount, selectSubtotal } from "@/store/cart";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { CartLineItem, FreeShippingBar } from "@/components/cart/CartParts";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { SPattern } from "@/components/ui/SPattern";

export function CartDrawer() {
  const open = useUI((s) => s.panel === "cart");
  const close = useUI((s) => s.close);
  const lines = useCart((s) => s.lines);
  const count = useCart(selectCount);
  const subtotal = useCart(selectSubtotal);
  const hydrated = useHydrated();
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (open) {
      opener.current = document.activeElement;
      setTimeout(() => panel.current?.focus(), 50);
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    } else if (opener.current instanceof HTMLElement) {
      opener.current.focus();
    }
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[65]">
          <motion.button
            type="button"
            aria-label="Close cart"
            className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Shopping cart"
            className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col bg-ink-900 outline-none"
            style={{ clipPath: "polygon(28px 0, 100% 0, 100% 100%, 0 100%, 0 28px)" }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            data-lenis-prevent
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <p className="h3 !text-lg">
                Cart <span className="text-lime">{hydrated ? count : 0}</span>
              </p>
              <button type="button" onClick={close} aria-label="Close cart" className="flex h-10 w-10 items-center justify-center text-white/60 hover:text-lime">
                ✕
              </button>
            </div>

            {hydrated && lines.length ? (
              <>
                <div className="border-b border-line px-6 py-4">
                  <FreeShippingBar subtotal={subtotal} />
                </div>
                <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
                  {lines.map((l) => (
                    <CartLineItem key={l.key} line={l} compact />
                  ))}
                </ul>
                <div className="border-t border-line bg-ink-800 px-6 py-5">
                  <div className="flex items-baseline justify-between">
                    <span className="label text-white/60">Subtotal</span>
                    <span className="font-display text-2xl font-bold text-lime">{formatINR(subtotal)}</span>
                  </div>
                  <p className="mt-1 text-[12px] text-white/45">Inclusive of GST. Shipping calculated at checkout.</p>
                  <ButtonLink href="/checkout" size="lg" className="mt-5 w-full" icon={<ArrowIcon />} magnetic={false}>
                    Checkout
                  </ButtonLink>
                  <Link href="/cart" className="label mt-4 block text-center text-white/70 underline underline-offset-4 hover:text-lime">
                    View full cart
                  </Link>
                </div>
              </>
            ) : (
              <div className="relative flex flex-1 flex-col items-center justify-center gap-5 overflow-hidden px-6 text-center">
                <SPattern opacity={0.05} scale={0.06} />
                <p className="relative font-display text-6xl font-black text-white/10">0</p>
                <p className="h3 relative">Your cart is empty</p>
                <p className="relative max-w-xs text-white/60">The machine is waiting. Start with helmets, gear or a performance upgrade.</p>
                <ButtonLink href="/shop" className="relative" icon={<ArrowIcon />}>Shop now</ButtonLink>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

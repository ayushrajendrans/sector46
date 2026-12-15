"use client";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { useOrders } from "@/store/orders";
import { useHydrated } from "@/lib/hooks";
import { formatINR } from "@/lib/format";
import { ButtonLink, ArrowIcon } from "@/components/ui/Button";
import { SPattern } from "@/components/ui/SPattern";

export function OrderSuccess() {
  const sp = useSearchParams();
  const id = sp.get("id");
  const hydrated = useHydrated();
  const order = useOrders((s) => s.orders.find((o) => o.id === id) ?? s.orders[0]);
  const ease = [0.16, 1, 0.3, 1] as const;

  return (
    <div className="relative overflow-hidden" style={{ paddingTop: "var(--header-h)" }}>
      <SPattern opacity={0.05} scale={0.08} />
      {/* stripe sweep */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 z-20 flex gap-4 skew-x-[-28deg]" initial={{ x: "-60vw" }} animate={{ x: "160vw" }} transition={{ duration: 1.2, ease: [0.76, 0, 0.24, 1] }}>
        <span className="w-[40vw] bg-lime" />
        <span className="w-[12vw] bg-blue" />
      </motion.div>

      <div className="container-x relative flex min-h-[80svh] flex-col items-center justify-center py-20 text-center">
        <motion.svg viewBox="0 0 120 120" className="h-28 w-28 md:h-36 md:w-36" aria-hidden initial="h" animate="v">
          <motion.polygon
            points="60,4 116,60 60,116 4,60"
            fill="none"
            stroke="#EFF952"
            strokeWidth="3"
            variants={{ h: { pathLength: 0, opacity: 0 }, v: { pathLength: 1, opacity: 1 } }}
            transition={{ duration: 0.9, delay: 0.9, ease }}
          />
          <motion.path
            d="M38 61 L54 77 L84 45"
            fill="none"
            stroke="#EFF952"
            strokeWidth="7"
            strokeLinecap="square"
            variants={{ h: { pathLength: 0 }, v: { pathLength: 1 } }}
            transition={{ duration: 0.6, delay: 1.6, ease }}
          />
        </motion.svg>

        <motion.p className="label mt-10 text-lime" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.8, duration: 0.6 }}>
          Order confirmed
        </motion.p>
        <motion.h1 className="h1 mt-4 !text-[clamp(2.4rem,6.5vw,6rem)]" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.9, duration: 0.9, ease }}>
          You&apos;re geared up
        </motion.h1>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2, duration: 0.6 }} className="mt-6 max-w-lg text-white/70">
          {hydrated && order ? (
            <p>
              Order <span className="font-display font-bold text-white">{order.id}</span> is in. A confirmation and GST invoice are on their way to{" "}
              <span className="text-white">{order.email}</span>. We&apos;ll WhatsApp you when it ships.
            </p>
          ) : (
            <p>Thanks for riding with SECTOR 46. A confirmation is on its way to your inbox.</p>
          )}
        </motion.div>

        {hydrated && order && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 2.4, duration: 0.7, ease }} className="cut-tl-br mt-10 w-full max-w-xl bg-ink-800 p-6 text-left [--cut:22px]">
            <ul className="space-y-3">
              {order.lines.map((l) => (
                <li key={l.key} className="flex items-center gap-3">
                  <div className="relative aspect-[4/5] w-12 shrink-0 overflow-hidden bg-black">
                    <Image src={l.image} alt="" fill sizes="48px" className="object-cover" />
                  </div>
                  <p className="flex-1 text-[13px]">
                    {l.name} <span className="text-white/45">× {l.qty}</span>
                  </p>
                  <p className="font-display text-[13px] font-bold">{formatINR(l.price * l.qty)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4">
              <span className="label">Total paid</span>
              <span className="font-display text-2xl font-bold text-lime">{formatINR(order.total)}</span>
            </div>
            <p className="mt-2 text-[12px] text-white/45">
              {order.payment} · {order.delivery}
            </p>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.6 }} className="mt-10 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/account" size="lg" variant="outline">Track order</ButtonLink>
          <ButtonLink href="/shop" size="lg" icon={<ArrowIcon />}>Keep shopping</ButtonLink>
        </motion.div>
      </div>
    </div>
  );
}

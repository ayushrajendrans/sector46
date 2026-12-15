"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useToast } from "@/store/toast";

export function Toaster() {
  const toasts = useToast((s) => s.toasts);
  const dismiss = useToast((s) => s.dismiss);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="cut-br pointer-events-auto flex items-center gap-3 border-l-[3px] border-lime bg-ink-700/95 p-3 pr-4 shadow-2xl backdrop-blur [--cut:12px]"
          >
            {t.image && (
              <div className="relative h-14 w-11 shrink-0 overflow-hidden bg-black">
                <Image src={t.image} alt="" fill sizes="44px" className="object-cover" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="label text-lime">{t.title}</p>
              {t.body && <p className="mt-1 truncate text-[13px] text-white/80">{t.body}</p>}
            </div>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-white/50 hover:text-white">
              ✕
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

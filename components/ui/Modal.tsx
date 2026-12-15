"use client";
import { useEffect, useRef, type ReactNode } from "react";
import clsx from "clsx";

/** Accessible modal on native <dialog> (focus trap, Esc, inert background for free). */
export function Modal({
  open,
  onClose,
  title,
  children,
  className,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      data-lenis-prevent
      className={clsx(
        "m-auto max-h-[88svh] w-[calc(100vw-2rem)] overflow-y-auto bg-ink-800 p-0 text-white backdrop:bg-black/80 backdrop:backdrop-blur-sm",
        "cut-tl-br [--cut:24px] open:animate-[dialogIn_.35s_cubic-bezier(.16,1,.3,1)]",
        wide ? "max-w-5xl" : "max-w-xl",
        className
      )}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-ink-800 px-6 py-4">
        <h2 className="label text-white">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center text-white/60 hover:text-lime">
          ✕
        </button>
      </div>
      <div className="p-6">{children}</div>
    </dialog>
  );
}

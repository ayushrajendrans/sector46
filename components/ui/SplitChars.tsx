import clsx from "clsx";

/**
 * Splits text into masked words → chars for GSAP reveals (target `.char`).
 * Screen readers get the plain string via aria-label on the parent; spans are aria-hidden.
 */
export function SplitChars({ text, className, charClassName }: { text: string; className?: string; charClassName?: string }) {
  const words = text.split(" ");
  return (
    <span aria-hidden className={clsx("block", className)}>
      {words.map((w, wi) => (
        <span key={wi} className="inline-block overflow-hidden pb-[0.08em] pt-[0.04em] align-bottom">
          {[...w].map((c, ci) => (
            <span key={ci} className={clsx("char inline-block will-change-transform", charClassName)}>
              {c}
            </span>
          ))}
          {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </span>
  );
}

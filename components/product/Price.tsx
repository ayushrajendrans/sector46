import clsx from "clsx";
import { formatINR } from "@/lib/format";

export function Price({ price, compareAt, className, size = "md" }: { price: number; compareAt?: number | null; className?: string; size?: "sm" | "md" | "lg" }) {
  const sale = compareAt && compareAt > price;
  return (
    <p className={clsx("flex items-baseline gap-2 font-display font-bold", className)}>
      <span className={clsx("text-lime", size === "lg" ? "text-3xl md:text-4xl" : size === "sm" ? "text-sm" : "text-base")}>{formatINR(price)}</span>
      {sale && (
        <>
          <span className={clsx("text-white/55 line-through", size === "lg" ? "text-lg" : "text-xs")}>
            <span className="sr-only">was </span>
            {formatINR(compareAt!)}
          </span>
          <span className="sr-only">, now on sale</span>
        </>
      )}
    </p>
  );
}

export function Badge({ children, tone = "lime", className }: { children: React.ReactNode; tone?: "lime" | "blue" | "white"; className?: string }) {
  return (
    <span
      className={clsx(
        "cut-br inline-block px-2.5 py-1 font-display text-[10px] font-bold uppercase leading-none tracking-[0.14em] [--cut:6px]",
        tone === "lime" && "bg-lime text-black",
        tone === "blue" && "bg-blue text-white",
        tone === "white" && "bg-white text-black",
        className
      )}
    >
      {children}
    </span>
  );
}

"use client";
import { useState } from "react";
import { Button, ArrowIcon } from "@/components/ui/Button";
import { SPattern } from "@/components/ui/SPattern";
import { RevealText } from "@/components/ui/Reveal";

// TODO: Phase 2 – connect to API (email provider / CRM)
async function subscribe(email: string) {
  console.log("[newsletter] subscribe", { email });
  await new Promise((r) => setTimeout(r, 600));
  return { ok: true };
}

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setState("error");
    setState("loading");
    const r = await subscribe(email);
    setState(r.ok ? "done" : "error");
  };

  return (
    <section className="container-x pb-24 md:pb-32" aria-labelledby="newsletter-title">
      <div className="cut-tl-br relative overflow-hidden bg-ink-800 px-6 py-14 [--cut:36px] md:px-16 md:py-20">
        <SPattern opacity={0.06} scale={0.07} />
        <div aria-hidden className="absolute -right-10 top-0 flex h-full gap-3 skew-x-[-28deg]">
          <span className="w-16 bg-lime md:w-28" />
          <span className="w-6 bg-blue md:w-10" />
        </div>
        <div className="relative max-w-2xl">
          <RevealText id="newsletter-title" text="Join the Sector" highlight={["sector"]} className="h1 !text-[clamp(2.4rem,6vw,5.5rem)]" />
          <p className="mt-5 max-w-lg text-white/70">
            New drops, garage slots, track-day invites and members-only pricing. One email a fortnight, no spam.
          </p>
          {state === "done" ? (
            <p role="status" className="label mt-10 flex items-center gap-3 text-lime">
              <span className="inline-block h-2 w-2 bg-lime" /> You&apos;re in. Welcome to the Sector.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="mt-10 flex flex-col gap-3 sm:flex-row" noValidate>
              <label htmlFor="nl-email" className="sr-only">Email address</label>
              <input
                id="nl-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (state === "error") setState("idle");
                }}
                placeholder="you@email.com"
                aria-invalid={state === "error"}
                aria-describedby={state === "error" ? "nl-err" : undefined}
                className="cut-br h-14 flex-1 border border-line bg-black px-5 text-white placeholder:text-white/35 focus:border-lime focus:outline-none [--cut:12px]"
              />
              <Button type="submit" size="lg" disabled={state === "loading"} icon={<ArrowIcon />}>
                {state === "loading" ? "Joining…" : "Subscribe"}
              </Button>
            </form>
          )}
          {state === "error" && (
            <p id="nl-err" className="mt-3 text-[13px] text-lime">Enter a valid email address.</p>
          )}
        </div>
      </div>
    </section>
  );
}

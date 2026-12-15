import { SectionLabel } from "@/components/ui/SectionLabel";
import { SPattern } from "@/components/ui/SPattern";
import { ButtonLink } from "@/components/ui/Button";

/** Temporary page body for routes scheduled in a later build stage. Delete as each page lands. */
export function StagePlaceholder({ title, stage }: { title: string; stage: number }) {
  return (
    <section className="relative flex min-h-[80svh] items-center overflow-hidden" style={{ paddingTop: "var(--header-h)" }}>
      <SPattern opacity={0.05} scale={0.08} />
      <div className="container-x relative py-24">
        <SectionLabel sub={`Arrives in build stage ${stage}`}>Under construction</SectionLabel>
        <h1 className="h1 mt-8">{title}</h1>
        <ButtonLink href="/" variant="outline" className="mt-10">Back home</ButtonLink>
      </div>
    </section>
  );
}

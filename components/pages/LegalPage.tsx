import { SectionLabel } from "@/components/ui/SectionLabel";

export function LegalPage({ label, title, updated, sections }: { label: string; title: string; updated: string; sections: { h: string; p: string }[] }) {
  return (
    <div className="container-x pb-24" style={{ paddingTop: "calc(var(--header-h) + 3rem)" }}>
      <SectionLabel sub={`Last updated ${updated} · placeholder copy, to be reviewed by the client's legal advisor`}>{label}</SectionLabel>
      <h1 className="h1 mt-6 !text-[clamp(2.2rem,5vw,4.5rem)]">{title}</h1>
      <div className="mt-12 max-w-3xl space-y-10">
        {sections.map((s) => (
          <section key={s.h}>
            <h2 className="h3 !text-lg">{s.h}</h2>
            <p className="mt-3 leading-relaxed text-white/70">{s.p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

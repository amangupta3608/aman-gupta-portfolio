import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { StackGraph } from "@/components/stack/StackGraph";

export function Stack() {
  return (
    <section id="stack" className="scroll-mt-24 border-t border-line py-16 sm:py-20">
      <div className="shell">
        <SectionHeader
          index="04"
          label="STACK"
          title={
            <>
              <span className="font-mono text-[0.62em] tracking-[-0.03em]">kubectl get tools</span>{" "}
              <span className="serif text-accent">-o wide</span>
            </>
          }
          aside="How my tools connect, with each dot showing where I've actually used them. Click a tool for details, or drag it around."
        />

        <Reveal>
          <StackGraph />
        </Reveal>
      </div>
    </section>
  );
}

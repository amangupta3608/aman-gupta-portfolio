import { ClusterPlayground } from "@/components/playground/ClusterPlayground";
import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";

export function Playground() {
  return (
    <section id="playground" className="scroll-mt-24 border-b border-line py-16 sm:py-20">
      <div className="shell">
        <SectionHeader
          index="00"
          label="PLAYGROUND"
          title={
            <>
              Break my <span className="serif text-accent">cluster</span>.
            </>
          }
          aside="A small Kubernetes cluster, simulated in your browser. Kill nodes, flood it with traffic, ship a commit, and watch it heal itself. The terminal above drives it too."
        />
        <Reveal>
          <ClusterPlayground />
        </Reveal>
      </div>
    </section>
  );
}

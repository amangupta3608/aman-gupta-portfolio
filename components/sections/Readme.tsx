import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Uptime } from "@/components/shared/Uptime";
import { education, principles, profile, summary } from "@/data/portfolio";

export function Readme() {
  return (
    <section id="readme" className="shell scroll-mt-24 py-24 sm:py-32">
      <SectionHeader
        index="01"
        label="README.md"
        title={
          <>
            Infrastructure people <span className="serif text-accent">don&apos;t</span> have to think about.
          </>
        }
      />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
        <Reveal className="lg:col-span-5">
          <p className="text-xl leading-[1.6] text-fg sm:text-[22px]">{summary}</p>

          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
            <div data-spotlight className="bg-bg p-5">
              <dt className="eyebrow">Uptime in DevOps</dt>
              <dd className="mt-2 font-mono text-2xl tabular-nums text-fg">
                <Uptime since={profile.careerStart} />
              </dd>
            </div>
            <div data-spotlight className="bg-bg p-5">
              <dt className="eyebrow">B.Tech CGPA</dt>
              <dd className="mt-2 font-mono text-2xl tabular-nums text-fg">{education.cgpa}</dd>
            </div>
          </dl>
        </Reveal>

        <div className="lg:col-span-6 lg:col-start-7">
          <p className="eyebrow mb-5">How I work</p>
          <ol className="divide-y divide-line border-y border-line">
            {principles.map((principle, index) => (
              <Reveal as="li" key={principle.title} delay={index * 0.06} className="grid grid-cols-[2.5rem_1fr] gap-4 py-6">
                <span className="font-mono text-xs text-accent">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="text-lg font-medium tracking-tight text-fg">{principle.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{principle.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

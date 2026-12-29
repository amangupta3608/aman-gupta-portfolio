import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Uptime } from "@/components/shared/Uptime";
import { education, impact, intro, principles, profile } from "@/data/portfolio";

export function Readme() {
  return (
    <section id="about" className="shell scroll-mt-24 py-16 sm:py-20">
      <SectionHeader
        index="01"
        label="ABOUT ME"
        title={
          <>
            Infrastructure people <span className="serif text-accent">don&apos;t</span> have to think about.
          </>
        }
      />

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
        <Reveal className="lg:col-span-5">
          <p className="text-xl leading-[1.6] text-fg sm:text-[1.375rem]">{intro}</p>

          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
            <div data-spotlight className="col-span-2 bg-bg p-5">
              <dt className="eyebrow">{impact.deploy.label}</dt>
              <dd className="mt-2">
                <span className="flex flex-wrap items-baseline gap-x-3 font-mono text-2xl tabular-nums">
                  <span className="text-muted">{impact.deploy.before}</span>
                  <span aria-hidden className="text-muted">→</span>
                  <span className="sr-only">cut to</span>
                  <span className="text-accent">{impact.deploy.after}</span>
                </span>
                <span className="mt-2 block text-[0.875rem] leading-relaxed text-muted">{impact.deploy.note}</span>
              </dd>
            </div>
            {impact.stats.map((stat) => (
              <div key={stat.label} data-spotlight className="bg-bg p-5">
                <dt className="eyebrow">{stat.label}</dt>
                <dd className="mt-2 font-mono text-2xl tabular-nums text-fg">{stat.value}</dd>
              </div>
            ))}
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
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{principle.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

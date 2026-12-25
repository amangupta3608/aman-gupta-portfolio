import { ArrowUpRight } from "lucide-react";
import { FaGithub } from "react-icons/fa";

import { ArchitectureDiagram } from "@/components/shared/ArchitectureDiagram";
import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { caseStudies, type CaseStudy } from "@/data/portfolio";

export function CaseStudies() {
  return (
    <section id="work" className="shell scroll-mt-24 py-24 sm:py-32">
      <SectionHeader
        index="03"
        label="CASE STUDIES"
        title={
          <>
            Systems, drawn <span className="serif text-accent">the way they run.</span>
          </>
        }
        aside="Each project gets an architecture diagram and decision records: what I chose, why, and what it cost. That's the part a README usually skips."
      />

      <div className="space-y-24 sm:space-y-32">
        {caseStudies.map((study) => (
          <CaseStudyBlock key={study.slug} study={study} />
        ))}
      </div>
    </section>
  );
}

function CaseStudyBlock({ study }: { study: CaseStudy }) {
  return (
    <article id={study.slug} aria-labelledby={`${study.slug}-title`} className="scroll-mt-28">
      <Reveal className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-4">
          <p className="eyebrow">
            <span className="text-accent">{study.index}</span> · {study.kicker}
          </p>
          <h3 id={`${study.slug}-title`} className="mt-4 text-4xl font-medium tracking-[-0.04em] text-fg sm:text-5xl">
            {study.title}
          </h3>
          <p className="mt-5 text-[16px] leading-relaxed text-muted">{study.summary}</p>

          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Stack">
            {study.stack.map((item) => (
              <li key={item} className="chip">
                <ToolIcon name={item} className="h-3 w-3 text-fg/70" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-3">
            {study.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-sm text-fg transition-colors hover:border-fg"
              >
                <FaGithub className="h-4 w-4" aria-hidden />
                {link.label}
                <ArrowUpRight className="h-3.5 w-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
              </a>
            ))}
          </div>
        </div>

        <figure data-spotlight className="min-w-0 overflow-clip rounded-xl bg-console ring-1 ring-console-line lg:col-span-8">
          <figcaption className="flex items-center justify-between border-b border-console-line bg-console-raised px-4 py-2.5 font-mono text-[11px] text-console-muted">
            <span>{study.slug}/architecture.svg</span>
            <span className="flex items-center gap-3" aria-hidden>
              <Legend color="var(--console-info)" label="edge" />
              <Legend color="var(--console-accent)" label="service" />
              <Legend color="var(--console-ok)" label="data" />
            </span>
          </figcaption>
          <div className="console-dots overflow-x-auto p-4 sm:p-6">
            <ArchitectureDiagram
              id={study.slug}
              title={`${study.title} architecture`}
              nodes={study.architecture.nodes}
              edges={study.architecture.edges}
              groups={study.architecture.groups}
            />
          </div>
        </figure>
      </Reveal>

      <Reveal className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
        {study.decisions.map((decision, index) => (
          <div key={decision.title} data-spotlight className="flex flex-col bg-bg p-6">
            <p className="font-mono text-[11px] text-accent">ADR-{String(index + 1).padStart(3, "0")}</p>
            <h4 className="mt-3 text-lg font-medium leading-snug tracking-tight text-fg">{decision.title}</h4>
            <dl className="mt-4 space-y-3 text-[14px] leading-relaxed">
              <div>
                <dt className="eyebrow mb-1">Why</dt>
                <dd className="text-fg/85">{decision.why}</dd>
              </div>
              <div>
                <dt className="eyebrow mb-1">Trade-off</dt>
                <dd className="text-muted">{decision.tradeoff}</dd>
              </div>
            </dl>
          </div>
        ))}
      </Reveal>
    </article>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="hidden items-center gap-1.5 sm:inline-flex">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

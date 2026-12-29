import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { ArchitectureDiagram } from "@/components/shared/ArchitectureDiagram";
import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { caseStudies, projectPath, type CaseStudy } from "@/data/portfolio";

/** Home page section: one card per project, each opening its case study page. */
export function Projects() {
  return (
    <section id="work" className="shell scroll-mt-24 py-16 sm:py-20">
      <SectionHeader
        index="03"
        label="PROJECTS"
        title={
          <>
            Systems, drawn <span className="serif text-accent">the way they run.</span>
          </>
        }
        aside="Each one opens into a case study: an architecture diagram, plus decision records on what I chose, why, and what it cost."
      />

      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {caseStudies.map((study, index) => (
          <Reveal as="li" key={study.slug} delay={index * 0.08} className="flex md:max-lg:last:odd:col-span-2">
            <ProjectCard study={study} />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

function ProjectCard({ study }: { study: CaseStudy }) {
  return (
    <article
      data-spotlight
      className="group relative flex w-full flex-col overflow-hidden rounded-xl border border-line bg-bg transition-colors hover:border-line-strong"
    >
      {/* A live preview of the diagram on the project page. Decorative: the page itself describes it. */}
      <div aria-hidden className="console-dots border-b border-console-line bg-console px-4 py-5 sm:px-6">
        <ArchitectureDiagram
          id={`card-${study.slug}`}
          title={`${study.title} architecture preview`}
          nodes={study.architecture.nodes}
          edges={study.architecture.edges}
          groups={study.architecture.groups}
          className="h-auto w-full opacity-90 transition duration-500 group-hover:scale-[1.02] group-hover:opacity-100"
        />
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <p className="eyebrow">
          <span className="text-accent">{study.index}</span> · {study.kicker}
        </p>
        <h3 className="mt-3 text-3xl font-medium tracking-[-0.03em] text-fg">
          {/* The link's ::after covers the whole card, so the card is one big, single link. */}
          <Link
            href={projectPath(study.slug)}
            data-cursor-label="read"
            className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-accent"
          >
            {study.title}
          </Link>
        </h3>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">{study.summary}</p>

        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Stack">
          {study.stack.map((item) => (
            <li key={item} className="chip">
              <ToolIcon name={item} className="h-3 w-3 text-fg/70" />
              {item}
            </li>
          ))}
        </ul>

        <p className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-7 font-mono text-xs text-muted">
          <span className="whitespace-nowrap">{study.decisions.length} decision records</span>
          <span aria-hidden className="inline-flex items-center gap-1.5 whitespace-nowrap text-fg">
            Read the case study
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 group-hover:text-accent" />
          </span>
        </p>
      </div>
    </article>
  );
}

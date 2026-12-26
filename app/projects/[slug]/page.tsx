import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaGithub } from "react-icons/fa";

import { ShipPipeline } from "@/components/sections/ShipPipeline";
import { ArchitectureDiagram } from "@/components/shared/ArchitectureDiagram";
import { ArchitectureView } from "@/components/shared/ArchitectureView";
import { CommandPalette } from "@/components/shared/CommandPalette";
import { Footer } from "@/components/shared/Footer";
import { Navbar } from "@/components/shared/Navbar";
import { Reveal } from "@/components/shared/Reveal";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { caseStudies, profile, projectPath } from "@/data/portfolio";

type Props = { params: Promise<{ slug: string }> };

// Every project page is prerendered; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const study = caseStudies.find((item) => item.slug === slug);
  if (!study) return {};
  return {
    title: study.title,
    description: study.summary,
    alternates: { canonical: projectPath(study.slug) },
    openGraph: {
      title: `${study.title} — ${profile.name}`,
      description: study.summary,
      url: projectPath(study.slug),
      siteName: profile.name,
      type: "article",
    },
    twitter: { card: "summary_large_image", title: `${study.title} — ${profile.name}`, description: study.summary },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const index = caseStudies.findIndex((item) => item.slug === slug);
  if (index === -1) notFound();
  const study = caseStudies[index];
  const next = caseStudies[(index + 1) % caseStudies.length];

  return (
    <>
      <Navbar />
      <main id="main" className="shell pb-24 pt-10 sm:pb-32 sm:pt-14">
        <Link
          href="/#work"
          className="group inline-flex items-center gap-2 font-mono text-[13px] text-muted transition-colors hover:text-fg"
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden />
          All projects
        </Link>

        <Reveal className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div className="lg:col-span-8">
            <p className="eyebrow">
              <span className="text-accent">{study.index}</span> · {study.kicker}
            </p>
            <h1 className="mt-4 text-5xl font-medium tracking-[-0.04em] text-fg sm:text-6xl">{study.title}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{study.summary}</p>
          </div>

          <div className="lg:col-span-4 lg:justify-self-end">
            <ul className="flex flex-wrap gap-2 lg:justify-end" aria-label="Stack">
              {study.stack.map((item) => (
                <li key={item} className="chip">
                  <ToolIcon name={item} className="h-3 w-3 text-fg/70" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3 lg:justify-end">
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
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </a>
              ))}
            </div>
          </div>
        </Reveal>

        {study.pipeline ? (
          <section aria-labelledby="pipeline" className="mt-14">
            <h2 id="pipeline" className="eyebrow mb-4">
              Pipeline
            </h2>
            <ShipPipeline />
          </section>
        ) : null}

        <section aria-labelledby="architecture" className={study.pipeline ? "mt-16" : "mt-14"}>
          <h2 id="architecture" className="eyebrow mb-4">
            Architecture
          </h2>
          <Reveal>
            <figure data-spotlight className="min-w-0 overflow-clip rounded-xl bg-console ring-1 ring-console-line">
              <figcaption className="flex items-center justify-between border-b border-console-line bg-console-raised px-4 py-2.5 font-mono text-[11px] text-console-muted">
                <span>{study.slug}/architecture.svg</span>
                <span className="flex items-center gap-3" aria-hidden>
                  <Legend color="var(--console-info)" label="edge" />
                  <Legend color="var(--console-accent)" label="service" />
                  <Legend color="var(--console-ok)" label="data" />
                </span>
              </figcaption>
              <div className="console-dots overflow-x-auto p-4 sm:p-8">
                <ArchitectureView
                  nodes={study.architecture.nodes}
                  edges={study.architecture.edges}
                  groups={study.architecture.groups}
                >
                  <ArchitectureDiagram
                    id={study.slug}
                    title={`${study.title} architecture`}
                    nodes={study.architecture.nodes}
                    edges={study.architecture.edges}
                    groups={study.architecture.groups}
                    className="mx-auto h-auto w-full min-w-[560px] max-w-5xl"
                  />
                </ArchitectureView>
              </div>
            </figure>
          </Reveal>
        </section>

        <section aria-labelledby="decisions" className="mt-16">
          <h2 id="decisions" className="eyebrow mb-4">
            Decision records
          </h2>
          <Reveal className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
            {study.decisions.map((decision, position) => (
              <div key={decision.title} data-spotlight className="flex flex-col bg-bg p-6">
                <p className="font-mono text-[11px] text-accent">ADR-{String(position + 1).padStart(3, "0")}</p>
                <h3 className="mt-3 text-lg font-medium leading-snug tracking-tight text-fg">{decision.title}</h3>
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
        </section>

        {next.slug !== study.slug ? (
          <nav aria-label="More projects" className="mt-16">
            <Link
              href={projectPath(next.slug)}
              data-spotlight
              className="group flex items-center justify-between gap-6 rounded-xl border border-line p-6 transition-colors hover:border-line-strong sm:p-8"
            >
              <span>
                <span className="eyebrow block">Next project</span>
                <span className="mt-2 block text-2xl font-medium tracking-tight text-fg sm:text-3xl">{next.title}</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent" aria-hidden />
            </Link>
          </nav>
        ) : null}
      </main>
      <Footer />
      <CommandPalette />
    </>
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

"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowRight, ExternalLink } from "lucide-react";
import * as React from "react";
import { FaGithub } from "react-icons/fa";

import { Button } from "@/components/ui/button";
import { projects } from "@/data/portfolio";

export function Projects() {
  const prefersReducedMotion = useReducedMotion() ?? false;

  return (
    <section id="projects" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <div className="mb-10 flex flex-col gap-5 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-accent">Selected work / build logs</p>
          <h2 className="section-heading max-w-2xl">The interesting part is how it was built.</h2>
        </div>
        <p className="max-w-sm text-sm leading-6 text-muted">
          Open a decision to follow each system from its shape to its delivery.
        </p>
      </div>

      <div className="space-y-5">
        {projects.map((project, index) => (
          <ProjectLog
            key={project.title}
            project={project}
            index={index}
            prefersReducedMotion={prefersReducedMotion}
          />
        ))}
      </div>
    </section>
  );
}

function ProjectLog({
  project,
  index,
  prefersReducedMotion,
}: {
  project: (typeof projects)[number];
  index: number;
  prefersReducedMotion: boolean;
}) {
  const [activeStep, setActiveStep] = React.useState(0);
  const activeStory = project.story[activeStep];
  const progress = ((activeStep + 1) / project.story.length) * 100;

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
      className="glass-card group relative overflow-hidden rounded-lg p-5 transition-colors hover:border-accent/45 sm:p-8 lg:p-9"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-accent/[0.06] blur-3xl transition-colors group-hover:bg-accent/[0.1]" />

      <div className="relative grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
        <div className="flex min-w-0 flex-col">
          <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.17em] text-muted sm:text-xs">
            <span>Build log / {String(index + 1).padStart(2, "0")}</span>
            <span>{project.subtitle}</span>
          </div>

          <h3 className="mt-5 font-[family-name:var(--font-display)] text-3xl font-medium tracking-[-0.045em] text-ink sm:text-4xl">
            {project.title}
          </h3>

          <div className="mt-4 flex flex-wrap gap-2">
            {project.stack.map((tag) => (
              <span key={tag} className="rounded-full border border-line bg-paper-alt px-3 py-1.5 font-mono text-[10px] text-muted sm:text-xs">
                {tag}
              </span>
            ))}
          </div>

          <div className="mt-8">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">System shape</p>
            <ol aria-label={`${project.title} system flow`} className="flex flex-wrap items-center gap-x-2 gap-y-2">
              {project.flow.map((node, nodeIndex) => (
                <React.Fragment key={node}>
                  <li className="rounded-md border border-accent/25 bg-paper-alt px-2.5 py-2 text-xs text-ink">
                    {node}
                  </li>
                  {nodeIndex < project.flow.length - 1 ? (
                    <li aria-hidden="true" className="text-accent/70">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </li>
                  ) : null}
                </React.Fragment>
              ))}
            </ol>
          </div>

          <div className="mt-auto flex flex-wrap gap-3 pt-8">
            <Button asChild variant="secondary" size="sm">
              <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                <FaGithub className="h-4 w-4" /> View on GitHub
              </a>
            </Button>
            {project.demoUrl ? (
              <Button asChild size="sm">
                <a href={project.demoUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" /> Live demo
                </a>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="min-w-0 rounded-md border border-white/[0.1] bg-pine-950 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-brass-200 sm:text-xs">Decision replay</p>
            <span className="font-mono text-[10px] tabular-nums text-slate-500 sm:text-xs">
              {String(activeStep + 1).padStart(2, "0")} / {String(project.story.length).padStart(2, "0")}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={`${project.title} story progress`}
            aria-valuemin={1}
            aria-valuemax={project.story.length}
            aria-valuenow={activeStep + 1}
            className="mt-4 h-px overflow-hidden bg-white/10"
          >
            <div className="h-full bg-brass-300 transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>

          <div role="group" aria-label={`${project.title} decisions`} className="mt-5 flex flex-wrap gap-2">
            {project.story.map((step, stepIndex) => (
              <button
                key={step.label}
                type="button"
                aria-pressed={activeStep === stepIndex}
                onClick={() => setActiveStep(stepIndex)}
                className={`rounded-full border px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-200 ${
                  activeStep === stepIndex
                    ? "border-brass-200/30 bg-brass-200/10 text-brass-100"
                    : "border-white/[0.08] text-slate-400 hover:border-white/20 hover:text-slate-200"
                }`}
              >
                <span className="mr-1.5 font-mono text-[10px] opacity-60">{String(stepIndex + 1).padStart(2, "0")}</span>
                {step.label}
              </button>
            ))}
          </div>

          <div aria-live="polite" aria-atomic="true" className="mt-7 min-h-36 border-l border-brass-200/30 pl-4 sm:pl-5">
            <motion.div
              key={activeStory.label}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.22 }}
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">Decision {String(activeStep + 1).padStart(2, "0")}</p>
              <h4 className="mt-2 text-xl font-medium tracking-tight text-white sm:text-2xl">{activeStory.label}</h4>
              <p className="mt-3 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">{activeStory.detail}</p>
            </motion.div>
          </div>

          <p className="mt-5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-slate-500">
            <ArrowDownRight className="h-3.5 w-3.5 text-brass-200/70" />
            Select a decision to explore the build
          </p>
        </div>
      </div>
    </motion.article>
  );
}

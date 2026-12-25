"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowRight } from "lucide-react";
import * as React from "react";

import { pipelineStages } from "@/data/portfolio";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export function Pipeline() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [activeStage, setActiveStage] = React.useState(0);
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const storyRef = React.useRef<HTMLDivElement | null>(null);
  const visualRef = React.useRef<HTMLElement | null>(null);
  const progressRef = React.useRef<HTMLDivElement | null>(null);
  const stepRefs = React.useRef<Array<HTMLElement | null>>([]);
  const activeStageData = pipelineStages[activeStage];

  useGSAP(
    () => {
      if (!storyRef.current || !visualRef.current || !progressRef.current) return;

      const media = gsap.matchMedia();
      media.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        let lastActiveStage = -1;
        const updateActiveStage = (progress: number) => {
          const nextStage = Math.min(
            Math.floor(progress * pipelineStages.length),
            pipelineStages.length - 1,
          );
          if (nextStage === lastActiveStage) return;
          lastActiveStage = nextStage;
          setActiveStage(nextStage);
        };

        gsap.set(progressRef.current, { scaleY: 0, transformOrigin: "top center" });
        gsap.to(progressRef.current, {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: storyRef.current,
            start: "top top+=112",
            end: () => `+=${window.innerHeight * pipelineStages.length * 0.56}`,
            pin: visualRef.current,
            pinSpacing: false,
            scrub: 0.65,
            invalidateOnRefresh: true,
            onUpdate: (self) => updateActiveStage(self.progress),
            onRefresh: (self) => updateActiveStage(self.progress),
          },
        });
      });

      return () => media.revert();
    },
    { scope: sectionRef },
  );

  const selectStage = (index: number) => {
    setActiveStage(index);
    if (window.matchMedia("(min-width: 1024px)").matches) {
      stepRefs.current[index]?.scrollIntoView({
        behavior: prefersReducedMotion ? "instant" : "smooth",
        block: "center",
      });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="pipeline"
      className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="mb-9 max-w-3xl sm:mb-14">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-accent">
          Scroll experiment / 001
        </p>
        <h2 className="section-heading">Follow a release from commit to production.</h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted sm:text-base">
          The pipeline unfolds as you scroll. Each stop shows one part of a delivery workflow—this is a
          visual example, not a live deployment.
        </p>
      </div>

      <div ref={storyRef} className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div className="hidden lg:block">
          {pipelineStages.map((stage, index) => (
            <article
              key={stage.name}
              ref={(element) => {
                stepRefs.current[index] = element;
              }}
              data-pipeline-step={index}
              aria-current={activeStage === index ? "step" : undefined}
              className={`flex min-h-[62svh] flex-col justify-center border-b border-line py-10 transition-opacity duration-300 ${
                activeStage === index ? "opacity-100" : "opacity-50"
              }`}
            >
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
                Delivery step / {String(index + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-5 font-[family-name:var(--font-display)] text-4xl font-medium tracking-[-0.05em] text-ink sm:text-5xl">
                {stage.name}
              </h3>
              <p className="mt-5 max-w-md text-base leading-8 text-muted">{stage.description}</p>
              <span className="mt-8 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                Keep scrolling <ArrowDown className="h-3.5 w-3.5 text-accent" />
              </span>
            </article>
          ))}
        </div>

        <aside
          ref={visualRef}
          aria-label="Interactive delivery pipeline"
          className="pipeline-grid hidden h-[min(74svh,48rem)] min-h-[34rem] flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-pine-950 p-5 sm:p-7 lg:flex"
        >
          <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
                Aman Gupta <span className="px-1 text-slate-700">/</span> release map
              </p>
              <p className="mt-1 text-sm font-medium text-white">Delivery workflow</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brass-200/15 bg-brass-200/[0.05] px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-brass-100">
              <span className="h-1.5 w-1.5 rounded-full bg-brass-200" />
              Simulated
            </span>
          </div>

          <div className="relative my-5 min-h-0 flex-1">
            <div className="absolute bottom-7 left-[1.05rem] top-7 w-px bg-white/[0.09]" />
            <div
              ref={progressRef}
              className="absolute bottom-7 left-[1.05rem] top-7 w-px origin-top bg-gradient-to-b from-brass-300 via-sage-300 to-brass-100 shadow-[0_0_12px_rgba(197,170,120,0.25)]"
            />

            <ol aria-label="Select a delivery stage" className="relative flex h-full flex-col justify-between">
              {pipelineStages.map((stage, index) => {
                const isActive = index === activeStage;

                return (
                  <li key={stage.name} className="min-h-0 flex-1">
                    <button
                      type="button"
                      aria-current={isActive ? "step" : undefined}
                      aria-label={`Go to ${stage.name} stage`}
                      onClick={() => selectStage(index)}
                      className="group flex h-full w-full items-center gap-4 rounded-lg px-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-200"
                    >
                      <span
                        className={`z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] transition-all duration-300 ${
                          isActive
                            ? "scale-110 border-brass-300 bg-brass-300 text-pine-950 shadow-[0_0_20px_rgba(197,170,120,0.25)]"
                            : "border-white/15 bg-pine-950 text-slate-500 group-hover:border-brass-200/50 group-hover:text-brass-100"
                        }`}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`text-sm transition-colors duration-300 ${
                          isActive ? "font-semibold text-white" : "text-slate-400 group-hover:text-slate-200"
                        }`}
                      >
                        {stage.name}
                      </span>
                      {isActive ? <ArrowRight className="ml-auto h-4 w-4 text-brass-200" /> : null}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <motion.div
            key={activeStageData.name}
            aria-live="polite"
            aria-atomic="true"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="rounded-2xl border border-white/[0.08] bg-black/25 p-4 sm:p-5"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-brass-200">
              Stage {String(activeStage + 1).padStart(2, "0")} / {pipelineStages.length}
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-300">{activeStageData.description}</p>
          </motion.div>
        </aside>

        <div className="lg:hidden">
          <ol aria-label="Select a delivery stage" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {pipelineStages.map((stage, index) => {
              const isActive = index === activeStage;

              return (
                <li key={stage.name}>
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => selectStage(index)}
                    className={`flex min-h-20 w-full flex-col items-start justify-between rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-200 ${
                      isActive
                        ? "border-accent/40 bg-paper-alt text-ink"
                        : "border-line bg-paper text-muted"
                    }`}
                  >
                    <span className="font-mono text-[10px] text-accent">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm font-medium">{stage.name}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <motion.div
            key={`mobile-${activeStageData.name}`}
            aria-live="polite"
            aria-atomic="true"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="mt-4 rounded-lg border border-accent/25 bg-paper p-5"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-accent">
              Stage {String(activeStage + 1).padStart(2, "0")} / {pipelineStages.length}
            </p>
            <h3 className="mt-2 text-xl font-medium text-ink">{activeStageData.name}</h3>
            <p className="mt-3 text-sm leading-7 text-muted">{activeStageData.description}</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

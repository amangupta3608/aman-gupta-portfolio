"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDownRight, ArrowRight, Download, Mail, MapPin } from "lucide-react";
import { FaGithub, FaLinkedinIn } from "react-icons/fa";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { TerminalCard } from "@/components/shared/TerminalCard";
import { profile, socialLinks } from "@/data/portfolio";

export function Hero() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const heroRef = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, -42]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.25]);
  const terminalY = useTransform(scrollYProgress, [0, 1], [0, 28]);

  return (
    <section
      ref={heroRef}
      id="top"
      className="relative flex min-h-[calc(100svh-72px)] items-center overflow-hidden px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      <div aria-hidden="true" className="pointer-events-none absolute right-[8%] top-[3%] hidden select-none font-serif text-[24rem] leading-none text-accent/[0.055] lg:block">
        01
      </div>

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="relative z-10 max-w-4xl"
        >
          <motion.div style={prefersReducedMotion ? undefined : { y: contentY, opacity: contentOpacity }}>
            <div className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted sm:text-xs">
              <span className="inline-flex items-center gap-2 text-accent">
                <span className="h-2 w-2 rounded-full bg-accent" />
                Field journal / 2026
              </span>
              <span aria-hidden="true" className="text-muted/60">/</span>
              <span>DevOps &amp; cloud engineering</span>
              <span aria-hidden="true" className="text-muted/60">/</span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {profile.location}
              </span>
            </div>

            <h1 className="hero-title max-w-5xl">
              I make
              <br />
              shipping feel
              <br />
              <span className="text-accent italic">boring.</span>
            </h1>

            <p className="mt-8 max-w-xl border-l border-accent/50 pl-5 text-base leading-7 text-muted sm:mt-9 sm:text-lg sm:leading-8">
              I build the automation and cloud foundations that help software teams release with confidence.
              Reliable infrastructure should feel less like a fire drill and more like a habit.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href="#projects"
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-base font-semibold text-accent-foreground shadow-md shadow-ink/10 transition-all hover:-translate-y-0.5 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
              >
                Explore selected work
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
              <Button variant="secondary" asChild size="lg" className="w-full sm:w-auto">
                <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" download>
                  <Download className="h-4 w-4" /> Resume
                </a>
              </Button>
              <a
                href="#pipeline"
                className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium text-muted transition-colors hover:text-accent"
              >
                Try the pipeline
                <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <a href={socialLinks.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub" className="rounded-full border border-line bg-paper p-2.5 text-muted transition-colors hover:border-accent/50 hover:text-accent">
                <FaGithub className="h-4 w-4" />
              </a>
              <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="rounded-full border border-line bg-paper p-2.5 text-muted transition-colors hover:border-accent/50 hover:text-accent">
                <FaLinkedinIn className="h-4 w-4" />
              </a>
              <a href={socialLinks.email} aria-label="Email" className="rounded-full border border-line bg-paper p-2.5 text-muted transition-colors hover:border-accent/50 hover:text-accent">
                <Mail className="h-4 w-4" />
              </a>
              <span className="ml-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:text-xs">
                Terraform <span className="text-accent/60">/</span> Ansible <span className="text-accent/60">/</span> AWS
              </span>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: 18 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
          transition={{ duration: 0.55, delay: 0.12 }}
          className="relative z-10 w-full min-w-0 lg:pt-14"
          style={prefersReducedMotion ? undefined : { y: terminalY }}
        >
          <div aria-hidden="true" className="absolute -inset-4 border border-accent/20" />
          <div className="relative mb-3 flex items-center justify-between border-b border-line pb-3 font-mono text-[10px] uppercase tracking-[0.17em] text-muted sm:text-xs">
            <span>Notebook / 001</span>
            <span>Automation in practice</span>
          </div>
          <TerminalCard />
          <p className="mt-3 text-right font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            Example output · not connected to a live system
          </p>
        </motion.div>
      </div>
    </section>
  );
}

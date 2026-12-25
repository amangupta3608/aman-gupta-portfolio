"use client";

import { CloudCog, Rocket, ShieldCheck, Wrench } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

import { Card } from "@/components/ui/card";
import { highlightCards, summary } from "@/data/portfolio";

const icons = [CloudCog, Rocket, ShieldCheck, Wrench];

export function About() {
  const prefersReducedMotion = useReducedMotion() ?? false;

  return (
    <section id="about" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="mb-8 max-w-3xl sm:mb-10">
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.24em] text-accent">About / approach</p>
        <h2 className="section-heading">Building reliable systems for modern delivery</h2>
      </div>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
        whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.45 }}
        className="glass-card rounded-3xl p-5 sm:p-8"
      >
        <p className="text-lg leading-8 text-muted">{summary}</p>
      </motion.div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {highlightCards.map((card, index) => {
          const Icon = icons[index % icons.length];
          return (
            <motion.div
              key={card.title}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: index * 0.08 }}
            >
              <Card className="h-full rounded-lg p-5 transition-transform duration-200 hover:-translate-y-1 hover:border-accent/40">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-accent/20 bg-paper-alt text-accent">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-ink">{card.title}</h3>
                <p className="text-sm leading-6 text-muted">{card.description}</p>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

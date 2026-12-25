"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const easedProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const prefersReducedMotion = useReducedMotion() ?? false;
  const progress = prefersReducedMotion ? scrollYProgress : easedProgress;

  return (
    <motion.div
      className="fixed inset-x-0 top-0 z-50 h-1 origin-left bg-accent"
      style={{ scaleX: progress }}
      aria-hidden="true"
    />
  );
}

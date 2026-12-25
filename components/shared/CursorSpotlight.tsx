"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import * as React from "react";

export function CursorSpotlight() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [isVisible, setIsVisible] = React.useState(false);
  const x = useMotionValue(-500);
  const y = useMotionValue(-500);
  const springX = useSpring(x, { stiffness: 150, damping: 28, mass: 0.45 });
  const springY = useSpring(y, { stiffness: 150, damping: 28, mass: 0.45 });

  React.useEffect(() => {
    if (prefersReducedMotion) return;

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      x.set(event.clientX - 144);
      y.set(event.clientY - 144);
      setIsVisible(true);
    };

    const handlePointerLeave = () => setIsVisible(false);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [prefersReducedMotion, x, y]);

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="cursor-spotlight pointer-events-none fixed left-0 top-0 z-30 h-72 w-72 rounded-full"
      style={{ x: springX, y: springY }}
      initial={{ opacity: 0 }}
      animate={{ opacity: isVisible ? 0.72 : 0 }}
      transition={{ opacity: { duration: 0.18 } }}
    >
      <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-brass-100/60 bg-brass-200/[0.08] shadow-[0_0_24px_rgba(197,170,120,0.2)]">
        <span className="h-1.5 w-1.5 rounded-full bg-brass-100 shadow-[0_0_10px_rgba(197,170,120,0.55)]" />
      </span>
    </motion.div>
  );
}

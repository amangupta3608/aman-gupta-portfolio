"use client";

import * as React from "react";

import { canRunLive, whenActive, whenBooted, whenIdle } from "@/lib/scene/gate";
import { cn } from "@/lib/utils";

/**
 * The hero's 3D scene. `children` is the still (server-rendered SVG), shown at once and kept for
 * phones, reduced motion and no JavaScript. On a desktop with a mouse, three.js loads after the
 * boot screen and an idle moment, then the live scene fades in over the still from the same angle.
 */
export function HeroScene({ className, children }: { className?: string; children: React.ReactNode }) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const [live, setLive] = React.useState(false);

  React.useEffect(() => {
    if (!canRunLive(1024)) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    Promise.all([whenBooted(), whenActive()])
      .then(whenIdle)
      .then(() => import("@/lib/scene/hero-live"))
      .then(({ mountHeroScene }) => {
        if (cancelled || !hostRef.current) return;
        dispose = mountHeroScene(hostRef.current, { onFirstFrame: () => setLive(true) });
      })
      .catch(() => undefined); // No WebGL, or the chunk failed: the still stays.
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div aria-hidden className={cn("pointer-events-none absolute select-none", className)}>
      <div className={cn("absolute inset-0 transition-opacity duration-700", live && "opacity-0")}>{children}</div>
      <div ref={hostRef} className={cn("absolute inset-0 opacity-0 transition-opacity duration-700", live && "opacity-100")} />
    </div>
  );
}

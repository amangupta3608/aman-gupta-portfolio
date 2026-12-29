"use client";

import { RotateCcw, RotateCw, Undo2 } from "lucide-react";
import * as React from "react";

import type { ArchEdge, ArchGroup, ArchNode } from "@/data/portfolio";
import { canRunLive, whenActive, whenBooted, whenIdle } from "@/lib/scene/gate";
import { cn } from "@/lib/utils";

type Api = { setActive(active: boolean): void; reset(): void; rotate(delta: number): void; dispose(): void };

const button =
  "inline-flex h-7 items-center gap-1.5 rounded-md border border-console-line bg-console-raised/90 px-2 font-mono text-[0.6875rem] text-console-muted transition-colors hover:border-white/20 hover:text-console-fg";

/**
 * A project's architecture: `children` is the flat SVG diagram, rendered on the server. On a desktop
 * with a mouse, a 3D model of the same diagram loads once the page has settled and replaces it on
 * screen. The SVG stays underneath, invisible, so it still sizes the figure and screen readers read it.
 */
export function ArchitectureView({
  nodes,
  edges,
  groups,
  children,
}: {
  nodes: ArchNode[];
  edges: ArchEdge[];
  groups?: ArchGroup[];
  children: React.ReactNode;
}) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const api = React.useRef<Api | null>(null);
  const [ready, setReady] = React.useState(false);
  const [mode, setMode] = React.useState<"3d" | "2d">("3d");

  React.useEffect(() => {
    if (!canRunLive(768)) return;
    let cancelled = false;
    Promise.all([whenBooted(), whenActive()])
      .then(whenIdle)
      .then(() => import("@/lib/scene/diagram-live"))
      .then(({ mountDiagram }) => {
        if (cancelled || !hostRef.current) return;
        api.current = mountDiagram(hostRef.current, { nodes, edges, groups }, { onFirstFrame: () => setReady(true) });
      })
      .catch(() => undefined); // No WebGL, or the chunk failed: the flat diagram stays.
    return () => {
      cancelled = true;
      api.current?.dispose();
      api.current = null;
    };
  }, [nodes, edges, groups]);

  const show3d = ready && mode === "3d";
  React.useEffect(() => {
    api.current?.setActive(show3d);
  }, [show3d]);

  return (
    <div className="relative">
      <div className={cn("transition-opacity duration-700", show3d && "opacity-0")}>{children}</div>
      <div
        ref={hostRef}
        aria-hidden
        data-cursor-label="drag"
        className={cn(
          "absolute inset-0 touch-pan-y select-none transition-opacity duration-700",
          show3d ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      {ready ? (
        <div className="absolute -right-1 -top-1 flex items-center gap-1.5 sm:-right-3 sm:-top-3">
          {show3d ? (
            <>
              <span className="mr-1 hidden font-mono text-[0.6875rem] text-console-muted md:inline">drag to rotate</span>
              <button type="button" className={button} onClick={() => api.current?.rotate(Math.PI / 4)} aria-label="Rotate the model left">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button type="button" className={button} onClick={() => api.current?.rotate(-Math.PI / 4)} aria-label="Rotate the model right">
                <RotateCw className="h-3.5 w-3.5" aria-hidden />
              </button>
              <button type="button" className={button} onClick={() => api.current?.reset()} aria-label="Reset the view">
                <Undo2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            </>
          ) : null}
          <button type="button" className={button} onClick={() => setMode(mode === "3d" ? "2d" : "3d")}>
            {mode === "3d" ? "2D view" : "3D view"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

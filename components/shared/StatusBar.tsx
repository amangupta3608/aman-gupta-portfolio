"use client";

import * as React from "react";

import { useMounted } from "@/components/shared/ThemeToggle";
import { buildInfo, relativeTime } from "@/lib/build-info";
import { cn } from "@/lib/utils";

type Health = { state: "checking" | "ok" | "degraded"; rtt: number | null };

const INTERVAL_MS = 30_000;
const initialHealth: Health = { state: "checking", rtt: null };

/**
 * One shared poller for every component that shows health: pings the static
 * /api/health endpoint and records the real round-trip time to the edge.
 */
const healthStore = (() => {
  let health = initialHealth;
  let timer: number | undefined;
  const listeners = new Set<() => void>();

  const set = (next: Health) => {
    health = next;
    listeners.forEach((listener) => listener());
  };

  const ping = async () => {
    if (document.hidden) return;
    const started = performance.now();
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      await response.json();
      set({ state: "ok", rtt: Math.round(performance.now() - started) });
    } catch {
      set({ state: "degraded", rtt: null });
    }
  };

  return {
    get: () => health,
    getServer: () => initialHealth,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) {
        void ping();
        timer = window.setInterval(ping, INTERVAL_MS);
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.clearInterval(timer);
      };
    },
  };
})();

export function useEdgeHealth() {
  return React.useSyncExternalStore(healthStore.subscribe, healthStore.get, healthStore.getServer);
}

export function StatusBar({ className }: { className?: string }) {
  const health = useEdgeHealth();
  const mounted = useMounted();

  const label =
    health.state === "ok" ? "All systems operational" : health.state === "degraded" ? "Health check failed" : "Checking health";

  return (
    <div className={cn("border-b border-line bg-raised/70", className)}>
      <div className="shell flex h-8 items-center justify-between gap-6 font-mono text-[11px] text-muted">
        <div className="flex shrink-0 items-center gap-4 whitespace-nowrap">
          <span className="inline-flex items-center gap-2" role="status" aria-live="polite">
            <span
              aria-hidden
              className={cn(
                "live-dot",
                health.state === "ok" ? "text-ok" : health.state === "degraded" ? "text-warn" : "text-subtle",
              )}
            />
            <span className="text-fg/90">{label}</span>
          </span>
          <span className="hidden sm:inline" title="Measured round trip from your browser to this site's /api/health">
            edge <span className="tabular-nums text-fg/90">{health.rtt === null ? "—" : `${health.rtt}ms`}</span>
          </span>
        </div>

        <div className="hidden items-center gap-4 whitespace-nowrap md:flex">
          <span>
            build{" "}
            {buildInfo.commitUrl ? (
              <a href={buildInfo.commitUrl} target="_blank" rel="noopener noreferrer" className="text-fg/90 underline-offset-4 hover:text-accent hover:underline">
                {buildInfo.shortSha}
              </a>
            ) : (
              <span className="text-fg/90">{buildInfo.shortSha}</span>
            )}
          </span>
          <span className="hidden lg:inline">
            on <span className="text-fg/90">{buildInfo.branch}</span>
          </span>
          <span suppressHydrationWarning>deployed {mounted ? relativeTime(buildInfo.builtAt) : "—"}</span>
        </div>
      </div>
    </div>
  );
}

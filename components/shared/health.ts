"use client";

import * as React from "react";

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

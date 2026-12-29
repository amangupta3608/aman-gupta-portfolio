"use client";

import * as React from "react";

import { ClusterSvg } from "@/components/playground/ClusterSvg";
import { anchorPoint, toPercent } from "@/lib/cluster/layout";
import * as sim from "@/lib/cluster/sim";
import { whenActive, whenBooted, whenIdle } from "@/lib/scene/gate";
import { cn } from "@/lib/utils";

const TONE_TEXT: Record<sim.Tone, string> = {
  ok: "text-console-ok",
  warn: "text-console-warn",
  err: "text-console-err",
  info: "text-console-info",
  muted: "text-console-muted",
};
const TONE_DOT: Record<sim.Tone, string> = {
  ok: "bg-console-ok",
  warn: "bg-console-warn",
  err: "bg-console-err",
  info: "bg-console-info",
  muted: "bg-console-muted",
};
const NODE_TONE: Record<sim.NodeState, sim.Tone> = { ready: "ok", provisioning: "warn", down: "err" };
const STAGE_TONE: Record<sim.StageStatus, sim.Tone> = { idle: "muted", running: "warn", passed: "ok", failed: "err" };
const STAGE_MARK: Record<sim.StageStatus, string> = { idle: "·", running: "◌", passed: "✓", failed: "✗" };

/** Re-renders on every change to the cluster. */
function useCluster() {
  React.useSyncExternalStore(sim.subscribe, sim.getRev, () => 0);
  return sim.getState();
}

/** Re-renders once a second while `ref` is on screen, for the counters that move on their own. */
function useTicking(ref: React.RefObject<HTMLElement | null>) {
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !timer) {
        timer = setInterval(() => {
          sim.advance();
          setTick((tick) => tick + 1);
        }, 1000);
      } else if (!entry.isIntersecting && timer) {
        clearInterval(timer);
        timer = null;
      }
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (timer) clearInterval(timer);
    };
  }, [ref]);
}

const at = (id: string) => {
  const point = anchorPoint(id);
  const { left, top } = point ? toPercent(point) : { left: 0, top: 0 };
  return { left: `${left.toFixed(2)}%`, top: `${top.toFixed(2)}%` };
};

export function ClusterPlayground() {
  return (
    <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr] xl:gap-5">
      <ClusterScene />
      <ControlPanel />
    </div>
  );
}

/* ── The 3D view ── */

function ClusterScene() {
  const state = useCluster();
  const hostRef = React.useRef<HTMLDivElement>(null);
  const labelsRef = React.useRef<HTMLDivElement>(null);
  const [live, setLive] = React.useState(false);
  const [stillGone, setStillGone] = React.useState(false);

  React.useEffect(() => {
    const host = hostRef.current;
    const labels = labelsRef.current;
    if (!host || !labels || !("WebGL2RenderingContext" in window)) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;
    const cleanups: (() => void)[] = [];
    // Load when the section comes near, or as soon as someone pokes the cluster from the terminal.
    const wanted = new Promise<void>((resolve) => {
      const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && resolve(), { rootMargin: "300px 0px" });
      observer.observe(host);
      const off = sim.subscribe(resolve);
      cleanups.push(() => observer.disconnect(), off);
    });
    Promise.all([whenBooted(), whenActive(), wanted])
      .then(() => cleanups.forEach((fn) => fn()))
      .then(whenIdle)
      .then(() => import("@/lib/cluster/scene-live"))
      .then(({ mountCluster }) => {
        if (cancelled) return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        dispose = mountCluster(host, { labels, reduced, onFirstFrame: () => setLive(true) });
      })
      .catch(() => undefined); // No WebGL, or the chunk failed: the SVG stays.
    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      dispose?.();
    };
  }, []);

  React.useEffect(() => {
    if (!live) return;
    const timer = window.setTimeout(() => setStillGone(true), 800);
    return () => window.clearTimeout(timer);
  }, [live]);

  const stages = state.pipeline?.stages ?? ["idle", "idle", "idle", "idle"];
  const traffic = sim.compact(state.traffic);

  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-px rounded-[0.875rem] bg-gradient-to-b from-white/15 via-white/5 to-transparent" />
      <div className="console-dots relative aspect-[3/2] overflow-hidden rounded-xl bg-console shadow-[0_40px_120px_-40px_rgba(0,0,0,0.65)] ring-1 ring-console-line">
        {!stillGone ? (
          <div aria-hidden className={cn("absolute inset-0 transition-opacity duration-700", live && "opacity-0")}>
            <ClusterSvg nodes={state.nodes} pods={state.pods} stages={stages} webVersion={state.version.web} />
          </div>
        ) : null}
        <div
          ref={hostRef}
          aria-hidden
          className={cn("absolute inset-0 opacity-0 transition-opacity duration-700", live && "opacity-100")}
        />

        {/* Labels: HTML over the scene, placed by the 3D view as it moves. */}
        <div ref={labelsRef} className="pointer-events-none absolute inset-0 font-mono">
          {state.nodes.map((node) => {
            const pods = sim.podsOn(node.id).length;
            const tone = NODE_TONE[node.state];
            return (
              <button
                key={node.id}
                type="button"
                data-anchor={`node:${node.slot}`}
                data-cursor-label="kill"
                style={at(`node:${node.slot}`)}
                disabled={node.state !== "ready"}
                onClick={() => sim.killNode(node.id)}
                aria-label={
                  node.state === "ready"
                    ? `Kill ${node.name}, running ${pods} pod${pods === 1 ? "" : "s"}`
                    : `${node.name} is ${sim.nodeStatus[node.state]}`
                }
                className={cn(
                  "pointer-events-auto absolute flex -translate-x-1/2 -translate-y-full items-center gap-1.5 whitespace-nowrap rounded-md border border-console-line bg-console/85 px-1.5 py-1 text-[0.625rem] leading-none text-console-fg shadow-[0_6px_20px_-8px_rgba(0,0,0,0.8)] transition-colors",
                  "enabled:hover:border-console-err/70 enabled:hover:text-console-err disabled:text-console-muted",
                  "sm:px-2",
                )}
              >
                <span aria-hidden className={cn("h-1.5 w-1.5 shrink-0 rounded-full", TONE_DOT[tone], node.state !== "ready" && "animate-pulse")} />
                <span className="hidden sm:inline">{node.name}</span>
              </button>
            );
          })}
          <div aria-hidden>
            {stages.map((status, i) => (
              <span
                key={i}
                data-anchor={`stage:${i}`}
                style={at(`stage:${i}`)}
                className={cn(
                  "absolute hidden -translate-x-1/2 -translate-y-[calc(100%+0.375rem)] whitespace-nowrap text-[0.625rem] leading-none sm:block",
                  TONE_TEXT[STAGE_TONE[status]],
                )}
              >
                {STAGE_MARK[status]} {sim.STAGES[i]}
              </span>
            ))}
            <span
              data-anchor="ingress"
              style={at("ingress")}
              className="absolute hidden -translate-x-1/2 translate-y-2 whitespace-nowrap text-[0.625rem] leading-none text-console-info sm:block"
            >
              ingress · {traffic} req/s
            </span>
            <span
              data-anchor="cluster"
              style={at("cluster")}
              className="absolute hidden -translate-x-[15%] translate-y-1.5 whitespace-nowrap text-[0.625rem] leading-none text-console-muted sm:block"
            >
              cluster · prod
            </span>
          </div>
        </div>

        <p aria-hidden className="pointer-events-none absolute bottom-2.5 right-3 font-mono text-[0.625rem] text-console-muted sm:bottom-4 sm:right-4">
          <span className="[@media(hover:none)]:hidden">Click a node to kill it</span>
          <span className="hidden [@media(hover:none)]:inline">Tap a node to kill it</span>
        </p>
      </div>
    </div>
  );
}

/* ── The control panel ── */

function ControlPanel() {
  const state = useCluster();
  const panelRef = React.useRef<HTMLDivElement>(null);
  useTicking(panelRef);
  const stats = sim.stats();
  const health = sim.health();
  const pipeline = state.pipeline;
  const busy = sim.pipelineBusy();
  const failed = sim.pipelineFailed();
  const events = state.events.slice(-5).reverse();
  const budget = stats.budgetLeft;

  return (
    <div
      ref={panelRef}
      // Beside the scene, the scene sets the height and the panel fills it (h-0 + min-h-full); the event list takes the slack.
      className="flex min-w-0 flex-col overflow-hidden rounded-xl xl:h-0 xl:min-h-full bg-console font-mono text-console-fg shadow-[0_40px_120px_-40px_rgba(0,0,0,0.65)] ring-1 ring-console-line"
    >
      <div className="flex items-center justify-between gap-3 border-b border-console-line bg-console-raised/85 px-4 py-2.5">
        <p className="text-[0.6875rem] text-console-muted">kubectl · context prod</p>
        <p className={cn("flex items-center gap-2 text-[0.6875rem]", TONE_TEXT[health.tone])} role="status">
          <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", TONE_DOT[health.tone], health.tone !== "ok" && "animate-pulse")} />
          {health.label}
        </p>
      </div>

      <dl className="grid grid-cols-4 divide-x divide-console-line border-b border-console-line">
        <Stat label="Pods" value={`${stats.running}/${stats.wanted}`} tone={stats.running < stats.wanted ? "warn" : "fg"} />
        <Stat label="Nodes" value={`${stats.ready}/${stats.nodes}`} tone={stats.ready < stats.nodes ? "warn" : "fg"} />
        <Stat label="Served" value={sim.compact(stats.served)} />
        <Stat label="Uptime" value={`${(Math.floor(stats.availability * 10000) / 100).toFixed(2)}%`} tone={stats.availability < 0.999 ? "warn" : "fg"} />
      </dl>

      <div className="border-b border-console-line px-4 py-3">
        {budget > 0 ? (
          <>
            <div className="flex items-baseline justify-between gap-3 text-[0.6875rem]">
              <span className="text-console-muted">Error budget</span>
              <span className="text-right">
                <span className="text-console-muted">
                  {sim.compact(stats.dropped)} of {sim.compact(sim.ERROR_BUDGET)} failed ·{" "}
                </span>
                <span className={budget < 0.25 ? "text-console-err" : budget < 0.6 ? "text-console-warn" : "text-console-fg"}>
                  {Math.ceil(budget * 100)}% left
                </span>
              </span>
            </div>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"
              role="meter"
              aria-label="Error budget left"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.ceil(budget * 100)}
            >
              <div
                className={cn("h-full rounded-full transition-[width] duration-300", budget < 0.25 ? "bg-console-err" : budget < 0.6 ? "bg-console-warn" : "bg-console-ok")}
                style={{ width: `${budget * 100}%` }}
              />
            </div>
          </>
        ) : (
          <div className="text-[0.6875rem] leading-relaxed">
            <p className="text-console-err">SLO breached. You broke production.</p>
            <p className="mt-1 text-console-muted">
              Somebody just got paged at 3 a.m. On my team, that&apos;s me.{" "}
              <a href="#contact" className="text-console-accent underline decoration-console-accent/40 underline-offset-4 hover:decoration-current">
                Hire the on-call
              </a>
            </p>
          </div>
        )}
      </div>

      <div className="border-b border-console-line px-4 py-3">
        <div className="flex items-baseline justify-between text-[0.6875rem]">
          <label htmlFor="cluster-traffic" className="text-console-muted">
            Traffic
          </label>
          <span className={stats.errorRate > 0.001 ? "text-console-err" : "text-console-fg"}>
            {sim.compact(stats.traffic)}
            {stats.traffic !== stats.target ? ` → ${sim.compact(stats.target)}` : ""} req/s
          </span>
        </div>
        <input
          id="cluster-traffic"
          type="range"
          min={sim.TRAFFIC.min}
          max={sim.TRAFFIC.max}
          step={sim.TRAFFIC.step}
          value={stats.target}
          onChange={(event) => sim.setTraffic(Number(event.target.value))}
          aria-valuetext={`${stats.target} requests per second`}
          data-cursor-label="drag"
          className="mt-2 w-full accent-[var(--console-accent)]"
        />
      </div>

      <div className="grid grid-cols-2 gap-2 border-b border-console-line px-4 py-3">
        <button
          type="button"
          onClick={() => sim.chaos()}
          disabled={stats.ready === 0}
          data-cursor-label="chaos"
          className="rounded-md border border-console-line px-3 py-2 text-left text-[0.71875rem] transition-colors hover:border-console-err/60 hover:text-console-err disabled:opacity-40"
        >
          <span aria-hidden className="mr-1.5 text-console-err">✗</span>
          Kill a <span className="hidden sm:inline">random </span>node
        </button>
        <button
          type="button"
          onClick={() => sim.push()}
          disabled={busy}
          data-cursor-label="ship"
          className="rounded-md border border-console-line px-3 py-2 text-left text-[0.71875rem] transition-colors hover:border-console-accent/60 hover:text-console-accent disabled:opacity-40"
        >
          <span aria-hidden className="mr-1.5 text-console-accent">↑</span>
          git push
        </button>
      </div>

      <div className="min-h-[6.5rem] border-b border-console-line px-4 py-3 text-[0.6875rem] xl:min-h-0">
        {pipeline ? (
          <>
            <p className="flex min-w-0 gap-2">
              <span className="shrink-0 text-console-warn">{pipeline.commit.sha}</span>
              <span className="truncate text-console-muted">{pipeline.commit.message}</span>
            </p>
            <ol className="mt-2 flex flex-wrap gap-x-3 gap-y-1" aria-label="Pipeline stages">
              {pipeline.stages.map((status, i) => (
                <li key={i} className={cn(TONE_TEXT[STAGE_TONE[status]], status === "running" && "animate-pulse")}>
                  {STAGE_MARK[status]} {sim.STAGES[i]}
                </li>
              ))}
            </ol>
            {failed ? (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="mr-auto text-console-err">{pipeline.reason}</span>
                <button
                  type="button"
                  onClick={() => sim.retry()}
                  className="rounded border border-console-line px-2 py-1 hover:border-console-accent/60 hover:text-console-accent"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => sim.rollback()}
                  className="rounded border border-console-line px-2 py-1 hover:border-console-warn/60 hover:text-console-warn"
                >
                  {pipeline.stage === 3 ? "Roll back" : "Cancel"}
                </button>
              </div>
            ) : pipeline.outcome ? (
              <p className={cn("mt-2", pipeline.outcome === "shipped" ? "text-console-ok" : "text-console-warn")}>
                {pipeline.outcome === "shipped" ? `Shipped. web v${state.version.web} is live, zero downtime.` : `Rolled back. web v${state.version.web} is serving.`}
              </p>
            ) : null}
          </>
        ) : (
          <p className="text-console-muted">No runs yet. Push a commit and watch it roll out one pod at a time.</p>
        )}
      </div>

      <ol className="h-[7.5rem] space-y-1 overflow-hidden px-4 py-3 text-[0.6875rem] leading-snug [mask-image:linear-gradient(to_bottom,black_65%,transparent)] xl:h-auto xl:min-h-0 xl:flex-1" aria-label="Recent cluster events">
        {events.length ? (
          events.map((event) => (
            <li key={event.id} className="flex gap-2.5">
              <span className="shrink-0 text-console-muted">{sim.clockLabel(event.at)}</span>
              <span className={cn("min-w-0 break-words", TONE_TEXT[event.tone])}>{event.text}</span>
            </li>
          ))
        ) : (
          <li className="text-console-muted">No events yet. Break something, and see if you can burn the error budget.</li>
        )}
      </ol>

      <div className="flex items-center justify-between gap-3 border-t border-console-line bg-console-raised/85 px-4 py-2.5 text-[0.625rem] text-console-muted">
        <p className="min-w-0">
          Or from the terminal: <span className="text-console-fg">kubectl get pods</span> · <span className="text-console-fg">chaos</span>
        </p>
        <button type="button" onClick={() => sim.reset()} className="shrink-0 rounded border border-console-line px-2 py-1 hover:text-console-fg">
          Reset
        </button>
      </div>
    </div>
  );
}

function Stat({ label, value, tone = "fg" }: { label: string; value: string; tone?: "fg" | "warn" }) {
  return (
    <div className="px-3 py-2.5 sm:px-4">
      <dt className="text-[0.5625rem] uppercase tracking-[0.14em] text-console-muted">{label}</dt>
      <dd className={cn("mt-1 text-[0.875rem] tabular-nums", tone === "warn" ? "text-console-warn" : "text-console-fg")}>{value}</dd>
    </div>
  );
}

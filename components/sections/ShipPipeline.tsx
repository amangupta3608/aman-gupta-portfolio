"use client";

import { useInView, useReducedMotion } from "motion/react";
import { Check, Circle, LoaderCircle, RotateCcw, ShieldCheck } from "lucide-react";
import { SiDocker, SiGithubactions } from "react-icons/si";
import * as React from "react";

import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { useEdgeHealth } from "@/components/shared/StatusBar";
import { useMounted } from "@/components/shared/ThemeToggle";
import { lighthouseBudgets, profile, securityHeaders, shipStages } from "@/data/portfolio";
import { buildInfo, relativeTime } from "@/lib/build-info";
import { cn } from "@/lib/utils";

type Status = "queued" | "running" | "success";

const STEP_MS = 520;

function usePipelineReplay(start: boolean) {
  const reduced = useReducedMotion() ?? false;
  const [tick, setTick] = React.useState(-1);
  const [run, setRun] = React.useState(0);

  React.useEffect(() => {
    if (!start) return;
    if (reduced) {
      const frame = window.requestAnimationFrame(() => setTick(shipStages.length));
      return () => window.cancelAnimationFrame(frame);
    }
    let current = -1;
    const timer = window.setInterval(() => {
      current += 1;
      setTick(current);
      if (current >= shipStages.length) window.clearInterval(timer);
    }, STEP_MS);
    return () => window.clearInterval(timer);
  }, [start, reduced, run]);

  const status = (index: number): Status => (index < tick ? "success" : index === tick ? "running" : "queued");
  const done = tick >= shipStages.length;
  const replay = () => {
    setTick(-1);
    setRun((value) => value + 1);
  };

  return { status, done, replay, completed: Math.max(0, Math.min(tick, shipStages.length)) };
}

function StatusIcon({ status }: { status: Status }) {
  if (status === "success") {
    return (
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-console-ok/15 text-console-ok">
        <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
      </span>
    );
  }
  if (status === "running") return <LoaderCircle className="spin h-5 w-5 text-console-warn" aria-hidden />;
  return <Circle className="h-5 w-5 text-console-muted/50" aria-hidden />;
}

export function ShipPipeline() {
  const panelRef = React.useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { once: true, margin: "0px 0px -25% 0px" });
  const { status, done, replay, completed } = usePipelineReplay(inView);

  return (
    <section id="ships" className="scroll-mt-24 border-y border-line bg-raised/50 py-24 sm:py-32">
      <div className="shell">
        <SectionHeader
          index="04"
          label="HOW THIS SITE SHIPS"
          title={
            <>
              This page is its own <span className="serif text-accent">case study.</span>
            </>
          }
          aside={
            <>
              Every push runs the same gates a production service should. The steps below are the real jobs in{" "}
              <a href={`${profile.repoUrl}/blob/main/.github/workflows/ci.yml`} target="_blank" rel="noopener noreferrer" className="font-mono text-[13px] text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent">
                ci.yml
              </a>
              , and the build details come from the exact commit you&apos;re looking at.
            </>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Reveal className="min-w-0 lg:col-span-7">
            <div ref={panelRef} data-spotlight className="overflow-clip rounded-xl bg-console ring-1 ring-console-line">
              <div className="flex items-center justify-between gap-4 border-b border-console-line bg-console-raised px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5 font-mono text-[12px] text-console-fg">
                  <SiGithubactions className="h-4 w-4 shrink-0 text-console-info" aria-hidden />
                  <span className="truncate">ci.yml · on: push, pull_request</span>
                </div>
                <button
                  type="button"
                  onClick={replay}
                  data-cursor-label="replay"
                  disabled={!done}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-console-line px-2 py-1 font-mono text-[11px] text-console-muted transition-colors hover:text-console-fg disabled:opacity-40"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden /> Replay
                </button>
              </div>

              <ol className="divide-y divide-console-line" aria-label="Pipeline steps">
                {shipStages.map((stage, index) => {
                  const state = status(index);
                  return (
                    <li key={stage.id} className={cn("grid grid-cols-[1.25rem_1fr] gap-x-4 px-4 py-3.5 transition-colors sm:grid-cols-[1.25rem_9rem_1fr]", state === "running" && "bg-white/[0.025]")}>
                      <StatusIcon status={state} />
                      <div className="min-w-0">
                        <p className={cn("text-[14px] font-medium", state === "queued" ? "text-console-muted" : "text-console-fg")}>{stage.name}</p>
                        <p className="truncate font-mono text-[11px] text-console-muted">{stage.cmd}</p>
                      </div>
                      <p className="col-start-2 mt-1 text-[13px] leading-relaxed text-console-muted sm:col-start-3 sm:mt-0">{stage.detail}</p>
                    </li>
                  );
                })}
              </ol>

              <div className="flex items-center justify-between gap-4 border-t border-console-line bg-console-raised px-4 py-3 font-mono text-[12px]" aria-live="polite">
                <span className={done ? "text-console-ok" : "text-console-muted"}>
                  {done ? "✓ All checks passed" : `Running… ${completed}/${shipStages.length}`}
                </span>
                <span className="text-console-muted">replay of the real job list</span>
              </div>
            </div>
          </Reveal>

          <div className="grid min-w-0 grid-cols-1 gap-6 lg:col-span-5">
            <Reveal delay={0.05}>
              <BuildCard />
            </Reveal>
            <Reveal delay={0.1} className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div data-spotlight className="rounded-xl border border-line bg-bg p-5">
                <p className="eyebrow">Lighthouse budgets</p>
                <ul className="mt-4 space-y-3">
                  {lighthouseBudgets.map((budget) => (
                    <li key={budget.label}>
                      <div className="flex items-baseline justify-between text-[13px]">
                        <span className="text-fg">{budget.label}</span>
                        <span className="font-mono text-muted">≥ {budget.min}</span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-2">
                        <div className="h-full rounded-full bg-accent" style={{ width: `${budget.min}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[12px] leading-relaxed text-muted">The build fails if a score drops below its budget.</p>
              </div>
              <div data-spotlight className="rounded-xl border border-line bg-bg p-5">
                <p className="eyebrow flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-ok" aria-hidden /> Response headers
                </p>
                <ul className="mt-4 space-y-2">
                  {securityHeaders.map((header) => (
                    <li key={header} className="flex items-center gap-2 font-mono text-[11.5px] text-fg/85">
                      <Check className="h-3 w-3 shrink-0 text-ok" strokeWidth={3} aria-hidden />
                      <span className="truncate">{header}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex items-center gap-2 text-[12px] text-muted">
                  <SiDocker className="h-3.5 w-3.5" aria-hidden /> Also ships as a non-root container.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

function BuildCard() {
  const mounted = useMounted();
  const health = useEdgeHealth();
  const builtAt = new Date(buildInfo.builtAt);

  const rows: { key: string; value: React.ReactNode }[] = [
    {
      key: "commit",
      value: buildInfo.commitUrl ? (
        <a href={buildInfo.commitUrl} target="_blank" rel="noopener noreferrer" className="text-console-accent underline-offset-4 hover:underline">
          {buildInfo.shortSha} ↗
        </a>
      ) : (
        buildInfo.shortSha
      ),
    },
    { key: "branch", value: buildInfo.branch },
    {
      key: "built",
      value: (
        <span suppressHydrationWarning>
          {mounted ? relativeTime(buildInfo.builtAt) : "—"}
          <span className="text-console-muted"> · {builtAt.toISOString().slice(0, 16).replace("T", " ")} UTC</span>
        </span>
      ),
    },
    { key: "runner", value: buildInfo.env },
    { key: "framework", value: `next ${buildInfo.nextVersion}` },
    {
      key: "health",
      value: (
        <span>
          GET /api/health →{" "}
          <span className={health.state === "ok" ? "text-console-ok" : health.state === "degraded" ? "text-console-warn" : "text-console-muted"}>
            {health.state === "ok" ? `200 · ${health.rtt}ms` : health.state === "degraded" ? "failed" : "…"}
          </span>
        </span>
      ),
    },
  ];

  return (
    <div data-spotlight className="overflow-hidden rounded-xl bg-console ring-1 ring-console-line">
      <div className="border-b border-console-line bg-console-raised px-4 py-3 font-mono text-[12px] text-console-fg">$ cat /api/health</div>
      <dl className="space-y-2.5 p-4 font-mono text-[12.5px]">
        {rows.map((row) => (
          <div key={row.key} className="grid grid-cols-[6rem_1fr] gap-3">
            <dt className="text-console-muted">{row.key}</dt>
            <dd className="min-w-0 truncate text-console-fg">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

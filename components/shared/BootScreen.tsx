"use client";

import { usePathname } from "next/navigation";
import * as React from "react";

import { useEdgeHealth } from "@/components/shared/health";
import { markBooted } from "@/lib/scene/gate";
import { site } from "@/data/portfolio";
import { buildInfo } from "@/lib/build-info";
import { cn } from "@/lib/utils";

/**
 * The opening animation: on every full page load a terminal "deploys" the site using its real
 * build info and a live health check, then lifts away like a curtain and the page rises in.
 *
 * The sequence is plain CSS (.boot-* in globals.css) that starts at first paint, so it runs on
 * time even before JavaScript loads, and the page underneath renders normally (it isn't held
 * back, so loading metrics aren't delayed). JavaScript only adds the page's entrance once the
 * curtain lifts, and removes the overlay when it's done. Client-side navigation doesn't replay it.
 */

// Keep in step with .boot / .boot-* timings in globals.css.
const LIFT_AT = 1650;
const COMMAND = "deploy aman.gupta --env=production";
const LINE_DELAYS = [620, 860, 1100, 1340];
const EASE = "cubic-bezier(0.2, 0.7, 0.2, 1)";

export function BootScreen() {
  const pathname = usePathname();
  const health = useEdgeHealth();
  const ref = React.useRef<HTMLDivElement>(null);
  const [gone, setGone] = React.useState(false);

  // Lets the 3D scenes know they can load (they wait so they never compete with the boot).
  React.useEffect(() => {
    if (gone || pathname === "/resume") markBooted();
  }, [gone, pathname]);

  React.useEffect(() => {
    const boot = ref.current;
    if (!boot || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Time the entrance from when the curtain's own CSS animation started, so it lines up with it.
    // If this runs too late to line up (a slow device), skip the entrance instead of jumping.
    const lift = boot.getAnimations().find((animation) => (animation as CSSAnimation).animationName === "boot-lift");
    const start = typeof lift?.startTime === "number" ? lift.startTime : null;
    const now = document.timeline.currentTime;
    if (start === null || typeof now !== "number" || now > start + LIFT_AT - 50) return;

    // Every entrance starts exactly as the curtain starts to lift, while the page is still covered,
    // and does nothing before that (no fill), so the page's text counts as painted at first paint.
    // The stagger comes from keyframe offsets rather than delays. Movement only, never opacity:
    // text is always at full contrast, including whenever an audit happens to check it mid-entrance.
    const entrance: Animation[] = [];
    const play = (el: Element, from: string, hold: number, duration: number) => {
      // Linear overall, so the hold is real time; only the movement after it is eased.
      const animation = el.animate(
        [
          { transform: from, offset: 0 },
          { transform: from, offset: hold, easing: EASE },
          { transform: "none", offset: 1 },
        ],
        { duration, delay: LIFT_AT, easing: "linear" },
      );
      animation.startTime = start;
      entrance.push(animation);
    };

    const header = document.querySelector("body header");
    if (header) play(header, "translateY(-100%)", 0.5, 1150);
    document.querySelectorAll("#top .rise").forEach((el, index) => {
      play(el, "translateY(56px)", 0.12 + index * 0.06, 1200);
    });

    return () => entrance.forEach((animation) => animation.cancel());
  }, []);

  if (gone || pathname === "/resume") return null;

  const host = new URL(site.url).host;
  const healthLine =
    health.state === "ok"
      ? { mark: "✓", tone: "text-console-ok", value: `/api/health → 200 · ${health.rtt}ms` }
      : health.state === "degraded"
        ? { mark: "✗", tone: "text-console-warn", value: "/api/health → failed" }
        : { mark: "…", tone: "text-console-muted", value: "/api/health → …" };

  const lines = [
    { mark: "✓", tone: "text-console-ok", label: "build", value: `${buildInfo.shortSha} · ${buildInfo.branch}` },
    { mark: "✓", tone: "text-console-ok", label: "runtime", value: `next ${buildInfo.nextVersion} · ${buildInfo.env}` },
    { ...healthLine, label: "health" },
    { mark: "→", tone: "text-console-accent", label: "live", value: host },
  ];

  return (
    <div
      ref={ref}
      aria-hidden
      className="boot"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === "boot-lift") setGone(true);
      }}
    >
      <div className="boot-window">
        <div className="flex items-center gap-2 border-b border-console-line bg-console-raised px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-console-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-console-line" />
          <span className="h-2.5 w-2.5 rounded-full bg-console-line" />
          <span className="ml-2 truncate font-mono text-[11px] text-console-muted">aman@portfolio:~ — deploy</span>
        </div>

        <div className="space-y-2 px-4 py-5 font-mono text-[12px] leading-relaxed sm:px-6 sm:text-sm">
          <p className="flex min-w-0 items-baseline whitespace-nowrap text-console-fg">
            <span className="hidden text-console-ok sm:inline">aman@portfolio</span>
            <span className="text-console-muted">
              <span className="hidden sm:inline">:</span>~$&nbsp;
            </span>
            <span className="boot-cmd" style={{ "--chars": COMMAND.length } as React.CSSProperties}>
              {COMMAND}
            </span>
            <span className="caret boot-caret ml-0.5" />
          </p>

          <ul className="space-y-1.5 pt-2">
            {lines.map((line, index) => (
              <li
                key={line.label}
                className="boot-line grid min-w-0 grid-cols-[1.5rem_4.75rem_1fr] items-baseline sm:grid-cols-[1.75rem_5.5rem_1fr]"
                style={{ "--d": `${LINE_DELAYS[index]}ms` } as React.CSSProperties}
              >
                <span className={line.tone}>{line.mark}</span>
                <span className="text-console-muted">{line.label}</span>
                <span className={cn("truncate", line.label === "live" ? "text-console-accent" : "text-console-fg")}>{line.value}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3 pt-4">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-console-line">
              <div className="boot-progress h-full rounded-full bg-console-accent" />
            </div>
            <span className="boot-pct w-10 text-right text-[12px] tabular-nums text-console-muted" />
          </div>
        </div>
      </div>
    </div>
  );
}

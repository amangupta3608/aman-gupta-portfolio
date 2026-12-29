"use client";

import { usePathname } from "next/navigation";
import * as React from "react";

import { useEdgeHealth } from "@/components/shared/health";
import { markBooted } from "@/lib/scene/gate";
import { profile, site } from "@/data/portfolio";
import { buildInfo } from "@/lib/build-info";
import { cn } from "@/lib/utils";

/**
 * The opening animation. On every full page load the site "deploys" itself: the name settles in, the
 * real CI stages light up one by one, and a log window streams the real build info and a live health
 * check. Then the log window flies into the hero terminal and the page appears around it.
 *
 * The sequence is plain CSS (.boot-* in globals.css) that starts at first paint, so it runs on time
 * even before JavaScript loads, and the page underneath renders normally (it isn't held back, so
 * loading metrics aren't delayed). The CSS ends by lifting the whole screen like a curtain. When
 * JavaScript is ready in time and the hero terminal is on screen, it swaps that exit for the flight;
 * otherwise (another page, a phone, a reload halfway down) the curtain lifts as before.
 * Client-side navigation doesn't replay it.
 */

// Keep in step with the timeline in globals.css (.boot-*).
const LIFT_AT = 3350;
const LIFT_MS = 700;
const FLY_MS = 800;
const COMMAND = "deploy aman.gupta --env=production";
const EASE = "cubic-bezier(0.2, 0.7, 0.2, 1)";
const FLY_EASE = "cubic-bezier(0.6, 0, 0.2, 1)";
const LIFT_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";

/** The jobs in .github/workflows/ci.yml, in order, then the deploy. Times in ms from first paint. */
const STAGES = [
  { label: "lint", start: 1000, end: 1450 },
  { label: "build", start: 1600, end: 2100 },
  { label: "lighthouse", start: 2250, end: 2700 },
  { label: "deploy", start: 2850, end: 3050 },
];
const LIVE_AT = 3050;

type Line = { at: number; mark: string; tone: string; label: string; value: string };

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

    // Time everything from when the curtain's own CSS animation started, so it lines up with it.
    // If this runs too late to line up (a slow device), leave the CSS to finish on its own.
    const lift = boot.getAnimations().find((animation) => (animation as CSSAnimation).animationName === "boot-lift");
    const start = typeof lift?.startTime === "number" ? lift.startTime : null;
    const now = document.timeline.currentTime;
    if (!lift || start === null || typeof now !== "number" || now > start + LIFT_AT - 80) return;

    const target = document.querySelector<HTMLElement>("[data-boot-target]");
    const flying = target !== null && onScreen(target.getBoundingClientRect());

    // The page's entrance starts exactly as the exit starts, while the page is still covered, and does
    // nothing before that (no fill), so the page's text counts as painted at first paint. The stagger
    // comes from keyframe offsets rather than delays. Movement only, never opacity: text is always at
    // full contrast, including whenever an audit happens to check it mid-entrance.
    const running: Animation[] = [];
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
      running.push(animation);
    };

    const header = document.querySelector("body header");
    if (header) play(header, "translateY(-100%)", 0.5, 1150);
    document.querySelectorAll("#top .rise").forEach((el, index) => {
      // The log window lands on the terminal, so the terminal stays put for it.
      if (flying && el.contains(target)) return;
      play(el, "translateY(56px)", 0.12 + index * 0.06, 1200);
    });

    let timer = 0;
    if (flying) {
      lift.cancel();
      timer = window.setTimeout(() => {
        // Measure at take-off: fonts and layout have settled by now.
        const win = boot.querySelector<HTMLElement>(".boot-window");
        const to = target.getBoundingClientRect();
        const done = () => setGone(true);
        if (!win || !onScreen(to)) {
          // Scrolled away meanwhile: lift the curtain after all.
          const curtain = boot.animate([{ transform: "none" }, { transform: "translateY(-100%)" }], {
            duration: LIFT_MS,
            easing: LIFT_EASE,
            fill: "forwards",
          });
          running.push(curtain);
          curtain.finished.then(done, () => undefined);
          return;
        }

        const from = win.getBoundingClientRect();
        const landing = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
        const fade = (el: Element | null, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
          if (el) running.push(el.animate(keyframes, { fill: "forwards", ...options }));
        };

        boot.style.pointerEvents = "none";
        win.style.transformOrigin = "0 0";
        const flight = win.animate([{ transform: "none" }, { transform: landing }], { duration: FLY_MS, easing: FLY_EASE, fill: "forwards" });
        running.push(flight);
        // The window's contents fade on take-off, so only the frame flies (its shape changes on the way);
        // the frame fades as it lands, uncovering the real terminal in the same spot.
        fade(win.querySelector(".boot-window-body"), [{ opacity: 1 }, { opacity: 0, offset: 0.19 }, { opacity: 0 }], { duration: FLY_MS });
        fade(win, [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: FLY_MS });
        // The name goes first, then the backdrop, so the name never ghosts over the page's headline.
        fade(boot.querySelector(".boot-head"), [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-1rem)" }], {
          duration: FLY_MS * 0.25,
          easing: "ease-out",
        });
        fade(boot.querySelector(".boot-bg"), [{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: FLY_MS * 0.65, easing: "ease-in-out" });
        // An orange edge while it flies, so the frame reads as the window on its way, not a blank box.
        fade(
          win,
          [
            { boxShadow: "0 0 0 1px var(--console-line), 0 30px 80px -20px rgb(0 0 0 / 0.6)" },
            { boxShadow: "0 0 0 1px var(--console-accent), 0 30px 80px -20px rgb(0 0 0 / 0.6)", offset: 0.25 },
            { boxShadow: "0 0 0 1px var(--console-accent), 0 30px 80px -20px rgb(0 0 0 / 0.6)", offset: 0.7 },
            { boxShadow: "0 0 0 1px var(--console-line), 0 30px 80px -20px rgb(0 0 0 / 0.6)" },
          ],
          { duration: FLY_MS },
        );
        flight.finished.then(done, () => undefined);
      }, Math.max(0, start + LIFT_AT - now));
    }

    return () => {
      window.clearTimeout(timer);
      running.forEach((animation) => animation.cancel());
    };
  }, []);

  if (gone || pathname === "/resume") return null;

  const host = new URL(site.url).host;
  const [first, ...rest] = profile.name.split(" ");
  const last = rest.join(" ");
  const ok = "text-console-ok";
  const healthLine =
    health.state === "ok"
      ? { mark: "✓", tone: ok, value: `/api/health → 200 · ${health.rtt}ms` }
      : health.state === "degraded"
        ? { mark: "✗", tone: "text-console-warn", value: "/api/health → failed" }
        : { mark: "…", tone: "text-console-muted", value: "/api/health → …" };

  const lines: Line[] = [
    { at: 980, mark: "✓", tone: ok, label: "install", value: "npm ci" },
    { at: STAGES[0].end, mark: "✓", tone: ok, label: "lint", value: "eslint · tsc --noEmit" },
    { at: STAGES[1].end, mark: "✓", tone: ok, label: "build", value: `${buildInfo.shortSha} · ${buildInfo.branch} · next ${buildInfo.nextVersion}` },
    // The container job runs beside Lighthouse in CI.
    { at: 2550, mark: "✓", tone: ok, label: "container", value: "docker build · smoke test /api/health" },
    { at: STAGES[2].end, mark: "✓", tone: ok, label: "lighthouse", value: "perf ≥ 95 · a11y 100 · seo 100" },
    { at: STAGES[3].start + 70, ...healthLine, label: "health" },
    { at: LIVE_AT, mark: "→", tone: "text-console-accent", label: "live", value: host },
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
      <div className="boot-bg" />

      <div className="boot-main">
        <div className="boot-head">
          <div className="flex items-center justify-between gap-4 font-mono text-[0.625rem] uppercase tracking-[0.16em] text-console-muted sm:text-[0.6875rem]">
            <span className="truncate">
              {profile.role}
              <span className="hidden sm:inline"> · {profile.location}</span>
            </span>
            <span className="boot-swap shrink-0 normal-case tracking-normal" style={{ "--at": `${LIVE_AT}ms` } as React.CSSProperties}>
              <span className="boot-before flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-console-accent" />
                deploying…
              </span>
              <span className="boot-after flex items-center gap-1.5 text-console-ok">
                <span className="h-1.5 w-1.5 rounded-full bg-console-ok" />
                live
              </span>
            </span>
          </div>

          <p className="display mt-5 text-[clamp(3rem,14vw,5.75rem)] text-console-fg">
            <Letters text={first} from={0} />{" "}
            <span className="serif text-[1.08em] text-console-accent">
              <Letters text={last} from={first.length} />
            </span>
          </p>

          <ol className="boot-pipeline mt-9 font-mono text-[0.6875rem] sm:text-[0.8125rem]">
            {STAGES.map((stage, index) => (
              <li key={stage.label} style={{ "--s": `${stage.start}ms`, "--e": `${stage.end}ms` } as React.CSSProperties}>
                <span className="flex items-center gap-1.5 sm:gap-2">
                  <span className="boot-mark">
                    <span className="boot-wait">○</span>
                    <span className="boot-run" />
                    <span className="boot-ok">✓</span>
                  </span>
                  <span className="boot-label">{stage.label}</span>
                </span>
                {index < STAGES.length - 1 && (
                  <span className="boot-link">
                    <span />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>

        <div className="boot-window mt-6">
          <div className="boot-window-body">
            <div className="flex items-center gap-2 border-b border-console-line bg-console-raised px-4 py-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-console-line" />
              <span className="h-2.5 w-2.5 rounded-full bg-console-line" />
              <span className="h-2.5 w-2.5 rounded-full bg-console-line" />
              <span className="ml-2 truncate font-mono text-[0.6875rem] text-console-muted">aman@portfolio:~ — deploy</span>
            </div>

            <div className="px-4 py-4 font-mono text-[0.6875rem] leading-relaxed sm:px-5 sm:text-[0.8125rem]">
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

              <ul className="mt-2.5 space-y-1">
                {lines.map((line) => (
                  <li
                    key={line.label}
                    className="boot-line grid min-w-0 grid-cols-[1.25rem_5.25rem_1fr] items-baseline sm:grid-cols-[1.5rem_6.75rem_1fr]"
                    style={{ "--d": `${line.at}ms` } as React.CSSProperties}
                  >
                    <span className={line.tone}>{line.mark}</span>
                    <span className="text-console-muted">{line.label}</span>
                    <span className={cn("truncate", line.label === "live" ? "text-console-accent" : "text-console-fg")}>{line.value}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center gap-3">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-console-line">
                  <div className="boot-progress h-full rounded-full bg-console-accent" />
                </div>
                <span className="boot-pct w-10 text-right tabular-nums text-console-muted" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** One span per letter, so each can settle into place on its own beat. */
function Letters({ text, from }: { text: string; from: number }) {
  return [...text].map((char, index) => (
    <span key={index} className="boot-letter" style={{ "--i": from + index } as React.CSSProperties}>
      {char}
    </span>
  ));
}

/** Whether most of the hero terminal is on screen, so the flight has somewhere visible to land. */
function onScreen(rect: DOMRect) {
  const visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
  return rect.width > 0 && rect.right <= window.innerWidth + 1 && visible >= rect.height * 0.75;
}

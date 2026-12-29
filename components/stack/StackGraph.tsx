"use client";

import { Hand } from "lucide-react";
import * as React from "react";

import { brandStyle, ToolIcon } from "@/components/shared/ToolIcon";
import { BRAND_TEXT, byName, iconName, StackDetail, StatusLegend, TONES } from "@/components/stack/shared";
import { stack } from "@/data/portfolio";
import { cn } from "@/lib/utils";

/** How the tools connect in general (what runs on, builds, or ships what). */
const EDGES: [string, string][] = [
  ["Terraform", "AWS"],
  ["Terraform", "Ansible"],
  ["Ansible", "Linux"],
  ["HashiCorp Vault", "Terraform"],
  ["HashiCorp Vault", "GitLab CI"],
  ["GitLab CI", "Git"],
  ["GitLab CI", "Docker"],
  ["GitLab CI", "Terraform"],
  ["Shell", "GitLab CI"],
  ["Maven", "GitLab CI"],
  ["Maven", "Java"],
  ["Docker", "Kubernetes"],
  ["Kubernetes", "AWS"],
  ["Kubernetes", "Linux"],
  ["Linux", "Shell"],
  ["Datadog", "AWS"],
  ["Datadog", "Kubernetes"],
  ["Python", "FastAPI"],
  ["Java", "Spring Boot"],
  ["FastAPI", "Docker"],
  ["FastAPI", "PostgreSQL"],
  ["Spring Boot", "PostgreSQL"],
  ["PostgreSQL", "AWS"],
  ["MySQL", "AWS"],
  ["MongoDB", "Docker"],
];

const NAMES = stack.map((tool) => tool.name);
const INDEX = new Map(NAMES.map((name, i) => [name, i]));
const LINKS = EDGES.map(([a, b]) => [INDEX.get(a)!, INDEX.get(b)!] as const);
const NEIGHBOURS = NAMES.map((_, i) => new Set(LINKS.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []))));

/** `gx` / `gy`: the pull back to the centre on each axis; weaker across a wide box so the graph spreads out. */
type Box = { w: number; h: number; rest: number; repel: number; gx: number; gy: number };
const WIDE: Box = { w: 1000, h: 460, rest: 140, repel: 16000, gx: 0.001, gy: 0.009 };
const TALL: Box = { w: 600, h: 960, rest: 170, repel: 34000, gx: 0.003, gy: 0.0008 };
type Point = { x: number; y: number };

/**
 * One step of a small force simulation: nodes push apart, links pull to their rest length, and a weak
 * pull keeps the graph centred. Only + − × ÷ and sqrt, so every engine computes the same layout and the
 * server-rendered positions match the browser's.
 */
function tick(p: Point[], v: Point[], box: Box, pinned: number | null) {
  const n = p.length;
  const f = p.map(() => ({ x: 0, y: 0 }));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = p[j].x - p[i].x;
      const dy = p[j].y - p[i].y;
      const d2 = dx * dx + dy * dy + 0.01;
      const d = Math.sqrt(d2);
      const push = box.repel / d2;
      f[i].x -= (dx / d) * push;
      f[i].y -= (dy / d) * push;
      f[j].x += (dx / d) * push;
      f[j].y += (dy / d) * push;
    }
  }
  for (const [a, b] of LINKS) {
    const dx = p[b].x - p[a].x;
    const dy = p[b].y - p[a].y;
    const d = Math.sqrt(dx * dx + dy * dy) + 0.01;
    const pull = 0.03 * (d - box.rest);
    f[a].x += (dx / d) * pull;
    f[a].y += (dy / d) * pull;
    f[b].x -= (dx / d) * pull;
    f[b].y -= (dy / d) * pull;
  }
  let fastest = 0;
  for (let i = 0; i < n; i++) {
    if (i === pinned) continue;
    f[i].x += (box.w / 2 - p[i].x) * box.gx;
    f[i].y += (box.h / 2 - p[i].y) * box.gy;
    v[i].x = Math.max(-24, Math.min(24, (v[i].x + f[i].x) * 0.82));
    v[i].y = Math.max(-24, Math.min(24, (v[i].y + f[i].y) * 0.82));
    p[i].x = Math.max(48, Math.min(box.w - 48, p[i].x + v[i].x));
    p[i].y = Math.max(32, Math.min(box.h - 52, p[i].y + v[i].y));
    fastest = Math.max(fastest, Math.abs(v[i].x) + Math.abs(v[i].y));
  }
  return fastest;
}

/** The resting layout for a box, from a fixed starting spread. */
function settle(box: Box): Point[] {
  const n = NAMES.length;
  const p = NAMES.map((_, i) => ({ x: box.w * 0.2 + (((i * 7) % n) / n) * box.w * 0.6, y: box.h * 0.2 + (((i * 11) % n) / n) * box.h * 0.6 }));
  const v = p.map(() => ({ x: 0, y: 0 }));
  for (let t = 0; t < 600; t++) tick(p, v, box, null);
  return p.map((point) => ({ x: Math.round(point.x * 10) / 10, y: Math.round(point.y * 10) / 10 }));
}

const RESTING = { wide: settle(WIDE), tall: settle(TALL) };

/** The stack as a graph of how the tools connect. Drag nodes and they spring back; hover lights up neighbours. */
export function StackGraph() {
  const [selected, setSelected] = React.useState("GitLab CI");
  const [hovered, setHovered] = React.useState<number | null>(null);
  const [shape, setShape] = React.useState<"wide" | "tall">("wide");
  const [points, setPoints] = React.useState<Point[]>(RESTING.wide);
  const item = byName(selected);
  const box = shape === "wide" ? WIDE : TALL;

  const area = React.useRef<HTMLDivElement>(null);
  const sim = React.useRef({ p: RESTING.wide.map((point) => ({ ...point })), v: RESTING.wide.map(() => ({ x: 0, y: 0 })), pinned: null as number | null, frame: 0, box: WIDE });
  const drag = React.useRef<{ index: number; startX: number; startY: number; moved: boolean } | null>(null);
  const suppressClick = React.useRef(false);
  const shapeNow = React.useRef<"wide" | "tall">("wide");

  // Phones get a tall layout so labels have room.
  React.useEffect(() => {
    const el = area.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.width < 640 ? "tall" : "wide";
      if (next === shapeNow.current) return;
      shapeNow.current = next;
      cancelAnimationFrame(sim.current.frame);
      sim.current.p = RESTING[next].map((point) => ({ ...point }));
      sim.current.v = RESTING[next].map(() => ({ x: 0, y: 0 }));
      sim.current.box = next === "wide" ? WIDE : TALL;
      setShape(next);
      setPoints(RESTING[next]);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => () => cancelAnimationFrame(sim.current.frame), []);

  const run = React.useCallback(() => {
    cancelAnimationFrame(sim.current.frame);
    let frames = 0;
    const step = () => {
      const s = sim.current;
      const fastest = tick(s.p, s.v, s.box, s.pinned);
      setPoints(s.p.map((point) => ({ ...point })));
      frames += 1;
      if (s.pinned !== null || (fastest > 0.08 && frames < 900)) s.frame = requestAnimationFrame(step);
    };
    sim.current.frame = requestAnimationFrame(step);
  }, []);

  const toBox = (event: React.PointerEvent) => {
    const rect = area.current!.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * box.w, y: ((event.clientY - rect.top) / rect.height) * box.h };
  };

  const onPointerDown = (index: number) => (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { index, startX: event.clientX, startY: event.clientY, moved: false };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.abs(event.clientX - d.startX) + Math.abs(event.clientY - d.startY) < 5) return;
    if (!d.moved) {
      d.moved = true;
      sim.current.pinned = d.index;
      run();
    }
    const at = toBox(event);
    sim.current.p[d.index] = { x: Math.max(24, Math.min(box.w - 24, at.x)), y: Math.max(24, Math.min(box.h - 40, at.y)) };
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    suppressClick.current = true;
    sim.current.pinned = null;
    run();
  };

  const lit = hovered ?? INDEX.get(selected)!;

  return (
    <div>
      {/* The padding leaves room for labels of nodes that sit on the edge of the layout box. */}
      <div className="rounded-xl border border-line bg-surface/40 px-3 pb-5 pt-3">
        <div ref={area} className={cn("relative w-full select-none", shape === "wide" ? "aspect-[1000/460]" : "aspect-[600/960]")}>
          <svg aria-hidden viewBox={`0 0 ${box.w} ${box.h}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            {LINKS.map(([a, b]) => {
              const on = a === lit || b === lit;
              return (
                <line
                  key={`${a}-${b}`}
                  x1={points[a].x}
                  y1={points[a].y}
                  x2={points[b].x}
                  y2={points[b].y}
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={on ? 2 : 1.25}
                  className={cn("transition-[stroke,opacity] duration-200", on ? "stroke-accent" : "stroke-line-strong opacity-70")}
                />
              );
            })}
          </svg>

          {NAMES.map((name, index) => {
            const tool = byName(name);
            const active = name === selected;
            const near = NEIGHBOURS[lit].has(index);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={active}
                aria-label={`${name}, connects to ${[...NEIGHBOURS[index]].map((i) => NAMES[i]).join(", ")}`}
                onPointerDown={onPointerDown(index)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onPointerEnter={() => setHovered(index)}
                onPointerLeave={() => setHovered(null)}
                onClick={() => {
                  if (suppressClick.current) {
                    suppressClick.current = false;
                    return;
                  }
                  setSelected(name);
                }}
                data-cursor-label="drag"
                style={{ ...brandStyle(iconName(name)), left: `${(points[index].x / box.w) * 100}%`, top: `${(points[index].y / box.h) * 100}%` }}
                className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab active:cursor-grabbing"
              >
                <span
                  className={cn(
                    "relative flex h-9 w-9 items-center justify-center rounded-full border bg-surface transition-[border-color,box-shadow] sm:h-11 sm:w-11",
                    active ? "border-accent shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_18%,transparent)]" : near ? "border-accent/60" : "border-line group-hover:border-line-strong",
                  )}
                >
                  <ToolIcon
                    name={iconName(name)}
                    className={cn("h-4 w-4 transition-colors sm:h-5 sm:w-5", active ? BRAND_TEXT : "text-fg/70 group-hover:text-(--brand-light) dark:group-hover:text-(--brand-dark)")}
                  />
                  <span aria-hidden className={cn("absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-bg", TONES[tool.used].dot)} />
                </span>
                <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap text-[0.6875rem] text-fg sm:text-[0.75rem]">
                  {name === "HashiCorp Vault" ? "Vault" : name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-2.5 flex items-center gap-1.5 font-mono text-[0.6875rem] text-muted">
        <Hand aria-hidden className="h-3.5 w-3.5" />
        drag the nodes · click one for details
      </p>

      <div className="mt-4 grid gap-6 rounded-xl border border-line bg-raised/60 p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-end">
        <StackDetail item={item} />
        <StatusLegend className="lg:flex-col lg:items-start" />
      </div>
    </div>
  );
}

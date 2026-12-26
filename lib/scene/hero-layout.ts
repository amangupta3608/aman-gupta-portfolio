import { type Arc, type Box, boxEdges, boxTop, type Palette, project, basis, type View, arcPoint } from "@/lib/scene/core";

/**
 * The hero scene: a board carrying a small production setup. Back row: repo → three CI stages →
 * registry. Middle: a three-node cluster running pods, and a database. Front left: edge towers.
 * Packets travel the arcs between them.
 */

export const HERO_VIEW: View = { yaw: Math.PI / 4, pitch: 0.56 };
/** Reference pixels per scene unit; the still's viewBox is in these. */
export const HERO_SCALE = 60;

export const heroPalette: Palette = {
  top: "--iso-top",
  sideA: "--iso-side-a",
  sideB: "--iso-side-b",
  edge: "--iso-edge",
  plate: "--iso-plate",
  grid: "--iso-grid",
  arc: "--accent",
  tones: { accent: "--accent", ok: "--ok", info: "--iso-info", muted: "--subtle" },
};

const board: Box = { x: 0, z: 0, w: 9.6, d: 9.6, h: 0.22, y: -0.22, plate: true };
const pool: Box = { x: 1.6, z: 0.6, w: 4.5, d: 3.1, h: 0.08, plate: true };

const repo: Box = { x: -3.4, z: -3.3, w: 1, d: 1, h: 0.42, tone: "info", slits: 1 };
const stages: Box[] = [-1.7, 0, 1.7].map((x) => ({ x, z: -3.3, w: 1, d: 1, h: 0.7, tone: "accent", slits: 2 }));
const registry: Box = { x: 3.4, z: -3.3, w: 1.05, d: 1.05, h: 1.2, tone: "ok", slits: 3 };
const nodes: Box[] = [
  [0.15, -0.15],
  [1.6, -0.15],
  [3.05, -0.15],
  [0.15, 1.35],
  [1.6, 1.35],
  [3.05, 1.35],
].map(([x, z]) => ({ x, z, w: 1.1, d: 1.1, h: 0.5, y: 0.08, tone: "accent", slits: 1 }));
const database: Box = { x: -2.7, z: -0.4, w: 1.25, d: 1.25, h: 0.85, tone: "ok", slits: 3 };
const towers: Box[] = [
  { x: -3.2, z: 2.2, w: 0.75, d: 0.75, h: 1.7, tone: "info", slits: 4 },
  { x: -1.6, z: 3.4, w: 0.75, d: 0.75, h: 1.25, tone: "info", slits: 3 },
  { x: -3.4, z: 3.75, w: 0.6, d: 0.6, h: 0.9, tone: "info", slits: 2 },
];

// Pods on the cluster nodes: small tinted cubes, two or three per node.
const pods: Box[] = nodes.flatMap((node, i) => {
  const top = (node.y ?? 0) + node.h;
  const count = i % 3 === 1 ? 3 : 2;
  return Array.from({ length: count }, (_, k): Box => ({
    x: node.x - 0.22 + (count === 3 ? k * 0.22 : k * 0.44),
    z: node.z + (k % 2 === 0 ? -0.2 : 0.2),
    w: 0.26,
    d: 0.26,
    h: 0.26,
    y: top,
    tint: (i + k) % 3 === 0 ? "ok" : "accent",
  }));
});

const link = (a: Box, b: Box, lift: number, packets = 1): Arc => ({ from: boxTop(a), to: boxTop(b), lift, packets });

export const heroScene = {
  plates: [board, pool],
  /** The grid drawn on the board's top face. */
  grid: { min: -4.8, max: 4.8, step: 0.8 },
  boxes: [repo, ...stages, registry, ...nodes, database, ...towers],
  pods,
  arcs: [
    link(repo, stages[0], 0.45),
    link(stages[0], stages[1], 0.45),
    link(stages[1], stages[2], 0.45),
    link(stages[2], registry, 0.5),
    link(registry, nodes[2], 0.9, 2),
    link(nodes[0], database, 0.75),
    link(nodes[3], towers[1], 0.9, 2),
    link(towers[1], towers[0], 0.45),
    link(towers[1], towers[2], 0.4),
  ],
};

/** The still's viewBox: the scene's bounds at the base view, in reference pixels. */
export function heroViewBox() {
  const b = basis(HERO_VIEW);
  const points = [
    ...[...heroScene.plates, ...heroScene.boxes, ...heroScene.pods].flatMap((box) => boxEdges(box).flat()),
    ...heroScene.arcs.map((arc) => arcPoint(arc, 0.5)),
  ];
  const xs = points.map((p) => project(p, b).x * HERO_SCALE);
  const ys = points.map((p) => project(p, b).y * HERO_SCALE);
  const pad = 24;
  const minX = Math.floor(Math.min(...xs) - pad);
  const minY = Math.floor(Math.min(...ys) - pad);
  return { minX, minY, width: Math.ceil(Math.max(...xs) + pad) - minX, height: Math.ceil(Math.max(...ys) + pad) - minY };
}

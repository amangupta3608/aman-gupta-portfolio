import { basis, type Box, boxEdges, mix, type Paint, type Palette, project, type Tone, type Vec3, type View } from "@/lib/scene/core";
import type { NodeState, Pod, StageStatus } from "@/lib/cluster/sim";

/**
 * Where everything sits in the Playground's 3D scene. Dependency-free, so the SVG fallback (drawn on
 * the server and kept in sync without WebGL) and the three.js scene place things identically.
 *
 * Seen from the front-right: the CI pipeline runs along the back edge, the cluster's 3 × 3 node
 * slots fill the middle, and the ingress that traffic arrives through sits at the front.
 */

export const VIEW: View = { yaw: 0.62, pitch: 0.6 };
/** Reference pixels per scene unit; the SVG's viewBox is in these. */
export const SCALE = 60;
/** The scene box is always this shape, so the SVG, the canvas and the HTML labels line up. */
export const ASPECT = 3 / 2;

export const palette: Palette = {
  top: "--console-iso-top",
  sideA: "--console-iso-side-a",
  sideB: "--console-iso-side-b",
  edge: "--console-iso-edge",
  plate: "--console-iso-plate",
  grid: "--console-iso-grid",
  arc: "--console-accent",
  tones: {
    accent: "--console-accent",
    ok: "--console-ok",
    info: "--console-info",
    muted: "--console-muted",
    warn: "--console-warn",
    err: "--console-err",
  },
};

const CELL = 1.9;
/** Slot → [column, row]. The first six fill the middle and front rows; the back row is room to grow. */
const GRID: [number, number][] = [
  [0, 1],
  [1, 1],
  [2, 1],
  [0, 2],
  [1, 2],
  [2, 2],
  [0, 0],
  [1, 0],
  [2, 0],
];

export const PLATE_TOP = 0.05;
export const NODE = { size: 1.3, h: 0.42 };
export const POD = { size: 0.36, h: 0.3, offset: 0.3 };
/** Where unscheduled pods hover, above their slot. */
export const HOVER = 1.05;

export const board: Box = { x: 0, z: 0, w: 7.0, d: 9.3, h: 0.18, y: -0.18, plate: true };
export const plate: Box = { x: 0, z: 0, w: 3 * CELL + 0.4, d: 3 * CELL + 0.4, h: PLATE_TOP, plate: true };
export const STAGE = { z: -3.75, xs: [-2.4, -0.8, 0.8, 2.4], w: 1.0, d: 0.66, h: 0.34 };
export const ingress: Box = { x: 0, z: 3.75, w: 3.0, d: 0.66, h: 0.3, tone: "info", slits: 1 };

export function slotXZ(slot: number) {
  const [col, row] = GRID[slot];
  return { x: (col - 1) * CELL, z: (row - 1) * CELL };
}

const NODE_TONE: Record<NodeState, Tone> = { ready: "ok", provisioning: "warn", down: "err" };

/** A node's block standing on the cluster plate (or at `y`). */
export function nodeBox(slot: number, nodeState: NodeState, y = PLATE_TOP): Box {
  const { x, z } = slotXZ(slot);
  return { x, z, y, w: NODE.size, d: NODE.size, h: NODE.h, tone: NODE_TONE[nodeState], slits: 1, tint: nodeState === "down" ? "err" : undefined };
}

/** A pod's place on its node: four spots, two by two. */
export function podOffset(spot: number) {
  const o = POD.offset;
  return { dx: spot % 2 ? o : -o, dz: spot >= 2 ? o : -o };
}

export function podSpot(slot: number, spot: number): Vec3 {
  const { x, z } = slotXZ(slot);
  const { dx, dz } = podOffset(spot);
  return [x + dx, PLATE_TOP + NODE.h, z + dz];
}

/** Where a pod waits while no node will take it: over the node it was evicted from, or over the middle. */
export function hoverSpot(slot: number | null, index: number): Vec3 {
  if (slot !== null) {
    const { dx, dz } = podOffset(index % 4);
    const { x, z } = slotXZ(slot);
    return [x + dx * 1.3, HOVER + Math.floor(index / 4) * 0.4, z + dz * 1.3];
  }
  const ring = index % 6;
  const angle = (ring / 6) * Math.PI * 2;
  return [Math.cos(angle) * 0.75, HOVER + 0.35 + Math.floor(index / 6) * 0.4, Math.sin(angle) * 0.75];
}

export type PodLook = "web" | "old" | "api" | "worker" | "pending" | "failing";

/** How a pod looks: by app, dimmed while an older web version is being replaced, amber while unscheduled, red while crashing. */
export function podLook(pod: Pick<Pod, "app" | "phase" | "version">, webVersion: number): PodLook {
  if (pod.phase === "failing") return "failing";
  if (pod.phase === "pending") return "pending";
  if (pod.app === "web") return pod.version === webVersion ? "web" : "old";
  return pod.app;
}

export const LOOKS: PodLook[] = ["web", "old", "api", "worker", "pending", "failing"];

const LOOK_PAINT: Record<PodLook, Paint> = {
  web: "--console-accent",
  old: mix("--console-accent", "--console-iso-side-a", 0.45),
  api: "--console-info",
  worker: "--console-ok",
  pending: "--console-warn",
  failing: "--console-err",
};

/** Solid colour for a pod, shaded per face like the blocks. */
export function podPalette(look: PodLook): Palette {
  const tone = LOOK_PAINT[look];
  return {
    ...palette,
    top: mix(tone, palette.top, 0.88),
    sideA: mix(tone, palette.sideA, 0.66),
    sideB: mix(tone, palette.sideB, 0.5),
    edge: mix(tone, palette.sideB, 0.45),
  };
}

export const lookPaint = (look: PodLook) => LOOK_PAINT[look];

const STAGE_TONE: Record<StageStatus, Tone> = { idle: "muted", running: "warn", passed: "ok", failed: "err" };

export function stageBox(index: number, status: StageStatus): Box {
  return {
    x: STAGE.xs[index],
    z: STAGE.z,
    w: STAGE.w,
    d: STAGE.d,
    h: STAGE.h,
    tone: STAGE_TONE[status],
    slits: 1,
    tint: status === "failed" ? "err" : status === "passed" ? "ok" : undefined,
  };
}

export type Line = { a: Vec3; b: Vec3; paint: Paint; alpha?: number };

function dashed(a: Vec3, b: Vec3, paint: Paint, alpha: number, dash = 0.14, gap = 0.1): Line[] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const lines: Line[] = [];
  for (let s = 0; s < length; s += dash + gap) {
    const e = Math.min(length, s + dash);
    const at = (t: number): Vec3 => [a[0] + ((b[0] - a[0]) * t) / length, a[1] + ((b[1] - a[1]) * t) / length, a[2] + ((b[2] - a[2]) * t) / length];
    lines.push({ a: at(s), b: at(e), paint, alpha });
  }
  return lines;
}

/** Floor markings: the board's grid, an outline per node slot, and the paths into the cluster. */
export function floorLines(): Line[] {
  const lines: Line[] = [];
  const gx = board.w / 2;
  const gz = board.d / 2;
  for (let v = -gx + 0.3; v <= gx - 0.3 + 1e-6; v += 0.5) lines.push({ a: [v, 0.002, -gz], b: [v, 0.002, gz], paint: palette.grid });
  for (let v = -gz + 0.5; v <= gz - 0.5 + 1e-6; v += 0.5) lines.push({ a: [-gx, 0.002, v], b: [gx, 0.002, v], paint: palette.grid });

  const y = PLATE_TOP + 0.003;
  const half = NODE.size / 2 + 0.1;
  for (let slot = 0; slot < GRID.length; slot++) {
    const { x, z } = slotXZ(slot);
    const corners: Vec3[] = [
      [x - half, y, z - half],
      [x + half, y, z - half],
      [x + half, y, z + half],
      [x - half, y, z + half],
    ];
    corners.forEach((corner, i) => lines.push(...dashed(corner, corners[(i + 1) % 4], "--console-muted", 0.35)));
  }

  // The pipeline's rail, and the two ways into the cluster.
  lines.push({ a: [STAGE.xs[0], 0.004, STAGE.z], b: [STAGE.xs[3], 0.004, STAGE.z], paint: "--console-muted", alpha: 0.5 });
  lines.push(...dashed([STAGE.xs[3], 0.004, STAGE.z + STAGE.d / 2], [STAGE.xs[3] - 0.9, 0.004, -plate.d / 2], "--console-accent", 0.55));
  lines.push(...dashed([0, 0.004, ingress.z - ingress.d / 2], [0, 0.004, plate.d / 2], "--console-info", 0.55));
  return lines;
}

/* ── Framing ── */

const b = basis(VIEW);

/** The scene's bounds at the base view, in reference pixels, widened to ASPECT. */
export const viewBox = (() => {
  const tallest: Box = { ...nodeBox(0, "ready"), h: NODE.h + POD.h };
  const points: Vec3[] = [
    ...boxEdges(board).flat(),
    ...STAGE.xs.flatMap((_, i) => boxEdges(stageBox(i, "idle")).flat()),
    ...boxEdges(ingress).flat(),
    ...GRID.flatMap((_, slot) => boxEdges({ ...tallest, ...slotXZ(slot) }).flat()),
  ];
  const xs = points.map((p) => project(p, b).x * SCALE);
  const ys = points.map((p) => project(p, b).y * SCALE);
  // Room above for the pipeline's labels, a little elsewhere for the sway.
  const pad = { x: 10, top: 26, bottom: 10 };
  let minX = Math.min(...xs) - pad.x;
  let maxX = Math.max(...xs) + pad.x;
  let minY = Math.min(...ys) - pad.top;
  let maxY = Math.max(...ys) + pad.bottom;
  const width = maxX - minX;
  const height = maxY - minY;
  if (width / height > ASPECT) {
    const grow = (width / ASPECT - height) / 2;
    minY -= grow;
    maxY += grow;
  } else {
    const grow = (height * ASPECT - width) / 2;
    minX -= grow;
    maxX += grow;
  }
  return { minX, minY, width: maxX - minX, height: maxY - minY };
})();

/** A scene point's place in the scene box at the base view, in percent. */
export function toPercent(p: Vec3) {
  const { x, y } = project(p, b);
  return { left: ((x * SCALE - viewBox.minX) / viewBox.width) * 100, top: ((y * SCALE - viewBox.minY) / viewBox.height) * 100 };
}

/* ── Label anchors ── */

export const anchors = {
  /** Clear above a node's pods. `height` is how far the block has risen, 0–1. */
  node: (slot: number, height = 1): Vec3 => {
    const { x, z } = slotXZ(slot);
    return [x, PLATE_TOP + NODE.h * height + POD.h + 0.34, z];
  },
  stage: (index: number): Vec3 => [STAGE.xs[index], STAGE.h, STAGE.z - STAGE.d / 2],
  ingress: [0, 0, ingress.z + ingress.d / 2] as Vec3,
  cluster: [-plate.w / 2 + 0.15, PLATE_TOP, plate.d / 2 - 0.15] as Vec3,
};

export type AnchorId = `node:${number}` | `stage:${number}` | "ingress" | "cluster";

export function anchorPoint(id: string): Vec3 | null {
  const [kind, arg] = id.split(":");
  if (kind === "node") return anchors.node(Number(arg));
  if (kind === "stage") return anchors.stage(Number(arg));
  if (kind === "ingress") return anchors.ingress;
  if (kind === "cluster") return anchors.cluster;
  return null;
}

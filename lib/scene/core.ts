/**
 * Dependency-free scene math, shared by the server (which draws the still SVG) and the browser
 * (which feeds the same shapes to three.js), so the still and the live scene line up exactly.
 */

export type Vec3 = [number, number, number];
export type View = { yaw: number; pitch: number };
export type Basis = { x: Vec3; y: Vec3; z: Vec3 };

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The basis three.js builds for camera.lookAt(origin) with up = +y and the eye along z. */
export function basis({ yaw, pitch }: View): Basis {
  const cp = Math.cos(pitch);
  const z: Vec3 = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp];
  const len = Math.hypot(z[0], z[2]);
  const x: Vec3 = [z[2] / len, 0, -z[0] / len];
  const y: Vec3 = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return { x, y, z };
}

/** Orthographic projection into view units: x to the right, y down (as in SVG), depth toward the camera. */
export function project(p: Vec3, b: Basis) {
  return { x: dot(p, b.x), y: -dot(p, b.y), depth: dot(p, b.z) };
}

/* ── Colour ─────────────────────────────────────────────────────────────── */

/** A CSS custom property name ("--accent"), or a mix of two paints (weight of the first). */
export type Paint = string | { mix: [Paint, Paint, number] };
export type RGBA = [number, number, number, number];

export const mix = (a: Paint, b: Paint, weight: number): Paint => ({ mix: [a, b, Math.round(weight * 100) / 100] });

export function paintCss(paint: Paint): string {
  if (typeof paint === "string") return `var(${paint})`;
  const [a, b, weight] = paint.mix;
  return `color-mix(in srgb, ${paintCss(a)} ${Math.round(weight * 100)}%, ${paintCss(b)})`;
}

/** Resolves a paint the way CSS color-mix(in srgb) does for opaque colours. */
export function paintRgba(paint: Paint, lookup: (name: string) => RGBA): RGBA {
  if (typeof paint === "string") return lookup(paint);
  const [a, b, weight] = paint.mix;
  const ca = paintRgba(a, lookup);
  const cb = paintRgba(b, lookup);
  return [0, 1, 2, 3].map((i) => cb[i] + (ca[i] - cb[i]) * weight) as RGBA;
}

/** Parses the #hex and rgb()/rgba() values the design tokens use, into 0–1 channels. */
export function parseColor(value: string): RGBA {
  const v = value.trim();
  if (v.startsWith("#")) {
    const hex = v.length <= 5 ? [...v.slice(1)].map((c) => c + c).join("") : v.slice(1);
    const n = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
    return [n(0), n(2), n(4), hex.length >= 8 ? n(6) : 1];
  }
  const parts = v.replace(/rgba?\(|\)/g, "").split(/[\s,/]+/).filter(Boolean).map(Number);
  if (parts.length >= 3 && parts.every((part) => !Number.isNaN(part))) {
    return [parts[0] / 255, parts[1] / 255, parts[2] / 255, parts[3] ?? 1];
  }
  return [0.5, 0.5, 0.5, 1];
}

/* ── Shapes ─────────────────────────────────────────────────────────────── */

export type Tone = "accent" | "ok" | "info" | "muted" | "warn" | "err";

export type Palette = {
  top: Paint;
  sideA: Paint;
  sideB: Paint;
  edge: Paint;
  plate: Paint;
  grid: Paint;
  arc: Paint;
  tones: Record<Tone, Paint>;
};

/** An axis-aligned block: centred on (x, z), standing on y. */
export type Box = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  y?: number;
  /** LED strip colour on each side. */
  tone?: Tone;
  /** Tints the whole block (used for pods). */
  tint?: Tone;
  /** Horizontal rack slits per side. */
  slits?: number;
  plate?: boolean;
};

export type Face = { pts: Vec3[]; normal: Vec3; paint: Paint };
/** A line segment; `normal` is the face it is drawn on, so the still only draws it when that face shows. */
export type Seg = { a: Vec3; b: Vec3; paint: Paint; alpha?: number; normal?: Vec3 };

// A fixed light from the right and slightly behind, so faces keep their shade as the scene turns.
const LIGHT = (() => {
  const len = Math.hypot(1, 0.35);
  return [1 / len, -0.35 / len] as const;
})();

/** Weight of the light side colour for a vertical face with this horizontal normal. */
export function sideWeight(nx: number, nz: number) {
  return Math.round(((nx * LIGHT[0] + nz * LIGHT[1] + 1) / 2) * 100) / 100;
}

const SIDES: Vec3[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 0, 1],
  [0, 0, -1],
];

export function boxParts(box: Box, pal: Palette): { faces: Face[]; marks: Seg[] } {
  const y0 = box.y ?? 0;
  const y1 = y0 + box.h;
  const x0 = box.x - box.w / 2;
  const x1 = box.x + box.w / 2;
  const z0 = box.z - box.d / 2;
  const z1 = box.z + box.d / 2;
  const tint = (paint: Paint) => (box.tint ? mix(pal.tones[box.tint], paint, 0.42) : paint);

  const faces: Face[] = [
    {
      pts: [
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      normal: [0, 1, 0],
      paint: tint(box.plate ? pal.plate : pal.top),
    },
  ];
  const marks: Seg[] = [];
  const inset = 0.004;

  for (const n of SIDES) {
    // Corners of this side, left to right as seen from outside, bottom then top.
    const alongX = n[2] !== 0;
    const fixed = n[0] === 1 ? x1 : n[0] === -1 ? x0 : n[2] === 1 ? z1 : z0;
    const [s0, s1] = alongX ? (n[2] === 1 ? [x0, x1] : [x1, x0]) : n[0] === 1 ? [z1, z0] : [z0, z1];
    const at = (s: number, y: number, out = 0): Vec3 =>
      alongX ? [s, y, fixed + n[2] * out] : [fixed + n[0] * out, y, s];

    faces.push({
      pts: [at(s0, y0), at(s1, y0), at(s1, y1), at(s0, y1)],
      normal: n,
      paint: tint(mix(pal.sideA, pal.sideB, sideWeight(n[0], n[2]))),
    });

    const lerp = (t: number) => s0 + (s1 - s0) * t;
    for (let k = 1; k <= (box.slits ?? 0); k++) {
      const y = y0 + (box.h * k) / ((box.slits ?? 0) + 1) - box.h * 0.06;
      marks.push({ a: at(lerp(0.16), y, inset), b: at(lerp(0.84), y, inset), paint: pal.edge, normal: n });
    }
    if (box.tone) {
      const y = y1 - Math.min(0.11, box.h * 0.22);
      marks.push({ a: at(lerp(0.16), y, inset), b: at(lerp(0.4), y, inset), paint: pal.tones[box.tone], normal: n });
    }
  }
  return { faces, marks };
}

/** The 12 outline edges of a box. */
export function boxEdges(box: Box): [Vec3, Vec3][] {
  const y0 = box.y ?? 0;
  const y1 = y0 + box.h;
  const xs = [box.x - box.w / 2, box.x + box.w / 2];
  const zs = [box.z - box.d / 2, box.z + box.d / 2];
  const edges: [Vec3, Vec3][] = [];
  for (const y of [y0, y1]) {
    edges.push([[xs[0], y, zs[0]], [xs[1], y, zs[0]]], [[xs[1], y, zs[0]], [xs[1], y, zs[1]]]);
    edges.push([[xs[1], y, zs[1]], [xs[0], y, zs[1]]], [[xs[0], y, zs[1]], [xs[0], y, zs[0]]]);
  }
  for (const x of xs) for (const z of zs) edges.push([[x, y0, z], [x, y1, z]]);
  return edges;
}

export const boxTop = (box: Box): Vec3 => [box.x, (box.y ?? 0) + box.h, box.z];

/* ── Arcs: data flowing between blocks ─────────────────────────────────── */

export type Arc = { from: Vec3; to: Vec3; lift: number; packets: number; dashed?: boolean };

export function arcPoint(arc: Arc, t: number): Vec3 {
  const c: Vec3 = [(arc.from[0] + arc.to[0]) / 2, Math.max(arc.from[1], arc.to[1]) + arc.lift, (arc.from[2] + arc.to[2]) / 2];
  const u = 1 - t;
  return [0, 1, 2].map((i) => u * u * arc.from[i] + 2 * u * t * c[i] + t * t * arc.to[i]) as Vec3;
}

export function arcLength(arc: Arc) {
  let length = 0;
  let prev = arc.from;
  for (let i = 1; i <= 16; i++) {
    const p = arcPoint(arc, i / 16);
    length += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
    prev = p;
  }
  return length;
}

/** Where packet `i` of an arc sits at time 0: the still draws them here and the live scene starts here. */
export const packetStart = (i: number, count: number) => (i + 0.35) / count;

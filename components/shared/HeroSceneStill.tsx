import {
  arcPoint,
  basis,
  type Box,
  boxParts,
  dot,
  packetStart,
  paintCss,
  project,
  type Vec3,
} from "@/lib/scene/core";
import { HERO_SCALE, HERO_VIEW, heroPalette, heroScene, heroViewBox } from "@/lib/scene/hero-layout";

const b = basis(HERO_VIEW);
const fmt = (n: number) => String(Math.round(n * 10) / 10);
const pt = (p: Vec3) => {
  const { x, y } = project(p, b);
  return `${fmt(x * HERO_SCALE)} ${fmt(y * HERO_SCALE)}`;
};
const path = (pts: Vec3[], close = true) => `M${pts.map(pt).join("L")}${close ? "Z" : ""}`;
const depth = (box: Box) => dot([box.x, (box.y ?? 0) + box.h / 2, box.z], b.z);

function Block({ box, outline = true }: { box: Box; outline?: boolean }) {
  const { faces, marks } = boxParts(box, heroPalette);
  const visible = (n: Vec3) => dot(n, b.z) > 1e-6;
  return (
    <g stroke={outline ? "var(--iso-edge)" : "none"}>
      {faces
        .filter((face) => visible(face.normal))
        .map((face, i) => (
          <path key={i} d={path(face.pts)} style={{ fill: paintCss(face.paint) }} />
        ))}
      {marks
        .filter((mark) => !mark.normal || visible(mark.normal))
        .map((mark, i) => (
          <path key={`m${i}`} d={path([mark.a, mark.b], false)} style={{ stroke: paintCss(mark.paint) }} />
        ))}
    </g>
  );
}

/** The hero scene drawn once on the server: what phones, reduced motion and no-JS visitors see. */
export function HeroSceneStill() {
  const vb = heroViewBox();
  const [board, pool] = heroScene.plates;
  const { min, max, step } = heroScene.grid;
  const lines: [Vec3, Vec3][] = [];
  for (let v = min; v <= max + 1e-6; v += step) {
    lines.push([[v, 0.002, min], [v, 0.002, max]], [[min, 0.002, v], [max, 0.002, v]]);
  }
  const blocks = [...heroScene.boxes, ...heroScene.pods].sort((a, c) => depth(a) - depth(c));
  const packets = heroScene.arcs.flatMap((arc) =>
    Array.from({ length: arc.packets }, (_, i): Box => {
      const [x, y, z] = arcPoint(arc, packetStart(i, arc.packets));
      return { x, z, y: y - 0.05, w: 0.1, d: 0.1, h: 0.1 };
    }),
  );

  return (
    <svg
      viewBox={`${vb.minX} ${vb.minY} ${vb.width} ${vb.height}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
      fill="none"
      strokeWidth={1}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Block box={board} />
      <g stroke="var(--iso-grid)">
        {lines.map(([a, c], i) => (
          <path key={i} d={path([a, c], false)} />
        ))}
      </g>
      <Block box={pool} />
      {blocks.map((box, i) => (
        <Block key={i} box={box} />
      ))}
      <g style={{ stroke: "var(--accent)" }} strokeOpacity={0.4}>
        {heroScene.arcs.map((arc, i) => (
          <path key={i} d={path(Array.from({ length: 21 }, (_, k) => arcPoint(arc, k / 20)), false)} />
        ))}
      </g>
      {/* Packets: solid accent cubes, as in the live scene. */}
      <g style={{ fill: "var(--accent)", stroke: "var(--accent)" }} strokeWidth={0.5}>
        {packets.map((box, i) => (
          <path
            key={i}
            d={boxParts(box, heroPalette)
              .faces.filter((face) => dot(face.normal, b.z) > 1e-6)
              .map((face) => path(face.pts))
              .join("")}
          />
        ))}
      </g>
    </svg>
  );
}

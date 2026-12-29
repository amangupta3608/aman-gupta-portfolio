import type { ReactNode } from "react";

import { basis, type Box, boxParts, dot, type Palette, paintCss, project, type Vec3 } from "@/lib/scene/core";
import {
  board,
  floorLines,
  hoverSpot,
  ingress,
  nodeBox,
  palette,
  plate,
  POD,
  podLook,
  podPalette,
  podSpot,
  SCALE,
  STAGE,
  stageBox,
  VIEW,
  viewBox,
} from "@/lib/cluster/layout";
import type { ClusterNode, Pod, StageStatus } from "@/lib/cluster/sim";

const b = basis(VIEW);
const fmt = (n: number) => String(Math.round(n * 10) / 10);
const pt = (p: Vec3) => {
  const { x, y } = project(p, b);
  return `${fmt(x * SCALE)} ${fmt(y * SCALE)}`;
};
const path = (pts: Vec3[], close = true) => `M${pts.map(pt).join("L")}${close ? "Z" : ""}`;
const depth = (p: Vec3) => dot(p, b.z);
const visible = (n: Vec3) => dot(n, b.z) > 1e-6;
const topOf = (box: Box) => (box.y ?? 0) + box.h;

function Block({ box, pal = palette }: { box: Box; pal?: Palette }) {
  const { faces, marks } = boxParts(box, pal);
  return (
    <g style={{ stroke: paintCss(pal.edge) }}>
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

const lines = floorLines();
const drawLine = (line: (typeof lines)[number], i: number) => (
  <path key={i} d={path([line.a, line.b], false)} style={{ stroke: paintCss(line.paint) }} strokeOpacity={line.alpha ?? 1} />
);

export type ClusterSnapshot = { nodes: readonly ClusterNode[]; pods: readonly Pod[]; stages: readonly StageStatus[]; webVersion: number };

/**
 * The cluster drawn as SVG: what the server sends, and what visitors without WebGL keep. It redraws
 * from the simulation's state, so nodes still go down and come back, just without the motion.
 */
export function ClusterSvg({ nodes, pods, stages, webVersion }: ClusterSnapshot) {
  const slotOf = new Map(nodes.map((node) => [node.id, node.slot]));
  const waiting = new Map<string, number>();

  // Each node is drawn with its pods straight after it, so pods sit on top of their block.
  const groups: { depth: number; el: ReactNode }[] = nodes.map((node) => {
    const box = nodeBox(node.slot, node.state);
    const height = node.state === "down" ? 0.45 : node.state === "provisioning" ? 0.35 : 1;
    const shown = { ...box, h: box.h * height };
    const top = topOf(shown);
    const onNode = pods
      .filter((pod) => pod.node === node.id && pod.phase !== "terminating")
      .map((pod) => {
        const [x, , z] = podSpot(node.slot, pod.spot);
        return { pod, box: { x, z, y: top, w: POD.size, d: POD.size, h: POD.h } as Box };
      })
      .sort((p, q) => depth([p.box.x, 0, p.box.z]) - depth([q.box.x, 0, q.box.z]));
    return {
      depth: depth([box.x, 0, box.z]),
      el: (
        <g key={`n${node.id}`}>
          <Block box={shown} />
          {onNode.map(({ pod, box: podBox }) => (
            <Block key={pod.id} box={podBox} pal={podPalette(podLook(pod, webVersion))} />
          ))}
        </g>
      ),
    };
  });

  const stageBlocks = STAGE.xs.map((x, i) => ({ depth: depth([x, 0, STAGE.z]), el: <Block key={`s${i}`} box={stageBox(i, stages[i] ?? "idle")} /> }));
  const hovering = pods
    .filter((pod) => pod.phase === "pending")
    .map((pod) => {
      const slot = pod.from !== null ? (slotOf.get(pod.from) ?? null) : null;
      const key = String(slot);
      const index = waiting.get(key) ?? 0;
      waiting.set(key, index + 1);
      const [x, y, z] = hoverSpot(slot, index);
      return <Block key={`p${pod.id}`} box={{ x, z, y, w: POD.size, d: POD.size, h: POD.h }} pal={podPalette("pending")} />;
    });

  const layered = [...stageBlocks, { depth: depth([ingress.x, 0, ingress.z]), el: <Block key="ingress" box={ingress} /> }, ...groups].sort(
    (p, q) => p.depth - q.depth,
  );

  return (
    <svg
      viewBox={`${fmt(viewBox.minX)} ${fmt(viewBox.minY)} ${fmt(viewBox.width)} ${fmt(viewBox.height)}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
      fill="none"
      strokeWidth={1}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <Block box={board} />
      {/* Floor markings, then the plate, then the slot outlines drawn on it. */}
      {lines.filter((line) => line.a[1] < 0.01).map(drawLine)}
      <Block box={plate} />
      {lines.filter((line) => line.a[1] >= 0.01).map(drawLine)}
      {layered.map((item) => item.el)}
      {hovering}
    </svg>
  );
}

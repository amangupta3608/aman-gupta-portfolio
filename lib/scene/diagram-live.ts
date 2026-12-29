import { BoxGeometry, Color, ConeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from "three";

import type { ArchEdge, ArchGroup, ArchNode } from "@/data/portfolio";
import {
  type Arc,
  arcLength,
  arcPoint,
  basis,
  type Box,
  boxEdges,
  boxTop,
  packetStart,
  type Palette,
  project,
  type Tone,
  type Vec3,
  type View,
} from "@/lib/scene/core";
import { addBox, createStage, disposeTree, makeResolver, onThemeChange, runLoop, Solids, Strokes } from "@/lib/scene/kit";

export type DiagramData = { nodes: ArchNode[]; edges: ArchEdge[]; groups?: ArchGroup[] };

// Console panels stay dark in both themes, so the diagram uses the console tokens.
const palette: Palette = {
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
const TONE: Record<NonNullable<ArchNode["tone"]>, Tone> = { edge: "info", core: "accent", data: "ok", ext: "muted" };
const HEIGHT: Record<NonNullable<ArchNode["tone"]>, number> = { edge: 0.32, core: 0.44, data: 0.58, ext: 0.26 };
const CELL_X = 1.8;
const CELL_Z = 1.45;
const BASE: View = { yaw: 0.4, pitch: 0.58 };
const PITCH = [0.25, 1.2] as const;
const PACKET = 0.09;
const SPEED = 0.9;
// Room for the HTML labels around the projected scene, in rem (the labels are sized in rem).
const PAD_REM = { x: 1.25, top: 2.875, bottom: 0.875 };

const LABEL = "pointer-events-none absolute left-0 top-0 whitespace-nowrap will-change-transform";

export function mountDiagram(host: HTMLElement, data: DiagramData, { onFirstFrame }: { onFirstFrame: () => void }) {
  const cols = Math.max(...data.nodes.map((node) => node.col)) + 1;
  const rows = Math.max(...data.nodes.map((node) => node.row)) + 1;
  const cellX = (col: number) => (col - (cols - 1) / 2) * CELL_X;
  const cellZ = (row: number) => (row - (rows - 1) / 2) * CELL_Z;
  const inGroup = (node: ArchNode) =>
    (data.groups ?? []).some((g) => node.col >= g.cols[0] && node.col <= g.cols[1] && node.row >= g.rows[0] && node.row <= g.rows[1]);

  const base: Box = {
    x: 0,
    z: 0,
    w: cols * CELL_X + 0.5,
    d: rows * CELL_Z + 0.5,
    h: 0.16,
    y: -0.16,
    plate: true,
  };
  const groupPlates = (data.groups ?? []).map((g) => {
    const x0 = cellX(g.cols[0]) - CELL_X / 2 + 0.12;
    const x1 = cellX(g.cols[1]) + CELL_X / 2 - 0.12;
    const z0 = cellZ(g.rows[0]) - CELL_Z / 2 + 0.1;
    const z1 = cellZ(g.rows[1]) + CELL_Z / 2 - 0.1;
    return { group: g, box: { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h: 0.05, plate: true } as Box };
  });
  const blocks = new Map(
    data.nodes.map((node) => {
      const tone = node.tone ?? "core";
      const box: Box = { x: cellX(node.col), z: cellZ(node.row), w: 1.2, d: 0.8, h: HEIGHT[tone], y: inGroup(node) ? 0.05 : 0, tone: TONE[tone], slits: 1 };
      return [node.id, box];
    }),
  );
  const arcs = data.edges.flatMap((edge) => {
    const a = blocks.get(edge.from);
    const b = blocks.get(edge.to);
    if (!a || !b) return [];
    const from = boxTop(a);
    const to = boxTop(b);
    const span = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const arc: Arc = { from, to, lift: 0.35 + span * 0.12, packets: edge.dashed ? 0 : 1, dashed: edge.dashed };
    return [{ edge, arc, length: arcLength(arc) }];
  });

  // Points that bound the scene, for framing.
  const bounds: Vec3[] = [...boxEdges(base).flat(), ...[...blocks.values()].map(boxTop), ...arcs.map(({ arc }) => arcPoint(arc, 0.5))];
  let perUnit = 0;
  const frame = { cx: 0, cy: 0 };
  let view: View = { ...BASE };

  // Framed over a small range of angles around the current one, so the sway doesn't make it breathe.
  const fitTarget = (width: number, height: number) => {
    const ps = [-0.25, 0, 0.25].flatMap((d) => {
      const b = basis({ ...view, yaw: view.yaw + d });
      return bounds.map((p) => project(p, b));
    });
    const minX = Math.min(...ps.map((p) => p.x));
    const maxX = Math.max(...ps.map((p) => p.x));
    const minY = Math.min(...ps.map((p) => p.y));
    const maxY = Math.max(...ps.map((p) => p.y));
    const PAD = { x: PAD_REM.x * rem, top: PAD_REM.top * rem, bottom: PAD_REM.bottom * rem };
    const scale = Math.min((width - PAD.x * 2) / (maxX - minX), (height - PAD.top - PAD.bottom) / (maxY - minY));
    // Centre between the paddings: the label room sits above the scene.
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2 - (PAD.top - PAD.bottom) / 2 / scale;
    return { scale, cx, cy };
  };

  let rem = 16;
  const stage = createStage(host, () => {
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  });
  const applyFrame = () => {
    const { width, height } = stage.size;
    if (!width || !perUnit) return;
    const halfW = width / 2 / perUnit;
    const halfH = height / 2 / perUnit;
    stage.camera.left = frame.cx - halfW;
    stage.camera.right = frame.cx + halfW;
    // Projection y points down; the camera's points up.
    stage.camera.top = -frame.cy + halfH;
    stage.camera.bottom = -frame.cy - halfH;
    stage.camera.updateProjectionMatrix();
  };

  // ── Scene ──
  const packetCount = arcs.reduce((sum, { arc }) => sum + arc.packets, 0);
  const packetMaterial = new MeshBasicMaterial();
  const packets = new InstancedMesh(new BoxGeometry(PACKET, PACKET, PACKET), packetMaterial, Math.max(1, packetCount * 3));
  packets.frustumCulled = false;
  const headGeometry = new ConeGeometry(0.07, 0.18, 12);
  const headMaterial = new MeshBasicMaterial();
  const heads = arcs.map(({ arc }) => {
    const tip = arcPoint(arc, 0.97);
    const back = arcPoint(arc, 0.9);
    const dir = new Vector3(tip[0] - back[0], tip[1] - back[1], tip[2] - back[2]).normalize();
    const head = new Mesh(headGeometry, headMaterial);
    head.position.set(...tip);
    head.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir);
    return head;
  });
  let content = new Group();

  const build = () => {
    stage.scene.remove(content);
    disposeTree(content);
    content = new Group();
    const resolve = makeResolver(host);
    const solids = new Solids();
    const strokes = new Strokes();
    addBox(solids, strokes, base, palette, resolve);
    const grid = resolve(palette.grid);
    const gx = base.w / 2;
    const gz = base.d / 2;
    for (let v = -Math.floor(gx * 2) / 2; v <= gx; v += 0.5) strokes.seg([v, 0.002, -gz], [v, 0.002, gz], grid);
    for (let v = -Math.floor(gz * 2) / 2; v <= gz; v += 0.5) strokes.seg([-gx, 0.002, v], [gx, 0.002, v], grid);
    for (const { box } of groupPlates) addBox(solids, strokes, box, palette, resolve);
    for (const box of blocks.values()) addBox(solids, strokes, box, palette, resolve);

    const line = resolve("--console-muted", 0.55);
    for (const { arc } of arcs) {
      let prev = arc.from;
      for (let k = 1; k <= 24; k++) {
        const p = arcPoint(arc, (k / 24) * 0.93);
        if (!arc.dashed || k % 2 === 0) strokes.seg(prev, p, line);
        prev = p;
      }
    }
    const [r, g, b] = resolve(palette.arc);
    packetMaterial.color = new Color(r, g, b);
    const [mr, mg, mb] = resolve("--console-muted");
    headMaterial.color = new Color(mr, mg, mb);
    content.add(solids.build(), strokes.build());
    stage.scene.add(content);
  };
  build();
  stage.scene.add(packets, ...heads);
  const stopTheme = onThemeChange(build);

  // ── Labels: crisp HTML that follows the blocks ──
  const layer = document.createElement("div");
  // isolate: the labels' depth-sorted z-indexes stay inside the figure, under the sticky header.
  layer.className = "pointer-events-none absolute inset-0 isolate overflow-hidden";
  host.appendChild(layer);
  const makeLabel = (html: string, className: string) => {
    const el = document.createElement("div");
    el.className = `${LABEL} ${className}`;
    el.innerHTML = html;
    layer.appendChild(el);
    return el;
  };
  const esc = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const nodeLabels = data.nodes.map((node) => ({
    at: () => {
      const top = boxTop(blocks.get(node.id)!);
      return [top[0], top[1] + 0.04, top[2]] as Vec3;
    },
    el: makeLabel(
      `<div class="font-sans text-[0.78125rem] font-medium leading-tight text-console-fg">${esc(node.label)}</div>${
        node.sub ? `<div class="mt-0.5 font-mono text-[0.625rem] leading-tight text-console-muted">${esc(node.sub)}</div>` : ""
      }`,
      "rounded-md border border-console-line bg-console/85 px-2 py-1 text-center shadow-[0_6px_20px_-8px_rgba(0,0,0,0.8)]",
    ),
    anchor: "translate(-50%, calc(-100% - 8px))",
  }));
  const edgeLabels = arcs
    .filter(({ edge }) => edge.label)
    .map(({ edge, arc }) => ({
      // On the floor between the two services, clear of their labels above the blocks.
      at: () => [(arc.from[0] + arc.to[0]) / 2, 0.02, (arc.from[2] + arc.to[2]) / 2] as Vec3,
      el: makeLabel(esc(edge.label!), "rounded border border-console-line bg-console px-1.5 py-px font-mono text-[0.625rem] text-console-muted"),
      anchor: "translate(-50%, -50%)",
    }));
  const groupLabels = groupPlates.map(({ group, box }) => ({
    at: () => [box.x - box.w / 2 + 0.08, (box.y ?? 0) + box.h, box.z + box.d / 2 - 0.08] as Vec3,
    el: makeLabel(esc(group.label), "font-mono text-[0.625rem] tracking-wide text-console-muted"),
    anchor: "translate(4px, -120%)",
  }));
  const labels = [...groupLabels, ...edgeLabels, ...nodeLabels];
  const v = new Vector3();
  const placeLabels = () => {
    const { width, height } = stage.size;
    const b = basis(view);
    for (const label of labels) {
      const p = label.at();
      v.set(p[0], p[1], p[2]).project(stage.camera);
      const x = ((v.x + 1) / 2) * width;
      const y = ((1 - v.y) / 2) * height;
      label.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) ${label.anchor}`;
      label.el.style.zIndex = String(Math.round(project(p, b).depth * 100) + 1000);
    }
  };

  // ── Interaction: drag to rotate, with a little inertia; buttons animate to a target ──
  let dragging = false;
  let touched = false;
  let last = { x: 0, y: 0 };
  let spin = 0;
  let target: View | null = null;
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    dragging = true;
    touched = true;
    target = null;
    last = { x: event.clientX, y: event.clientY };
    host.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent) => {
    if (!dragging) return;
    const dx = event.clientX - last.x;
    const dy = event.clientY - last.y;
    last = { x: event.clientX, y: event.clientY };
    spin = -dx * 0.009;
    view = { yaw: view.yaw + spin, pitch: Math.min(PITCH[1], Math.max(PITCH[0], view.pitch + dy * 0.005)) };
  };
  const onUp = () => {
    dragging = false;
  };
  host.addEventListener("pointerdown", onDown);
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerup", onUp);
  host.addEventListener("pointercancel", onUp);

  const matrix = new Matrix4();
  const position = new Vector3();
  const scale = new Vector3();
  const quaternion = new Quaternion();
  let shown = false;
  const loop = runLoop(host, (elapsed, dt) => {
    if (target) {
      const ease = 1 - Math.exp(-dt * 6);
      view = { yaw: view.yaw + (target.yaw - view.yaw) * ease, pitch: view.pitch + (target.pitch - view.pitch) * ease };
      if (Math.abs(target.yaw - view.yaw) < 1e-3 && Math.abs(target.pitch - view.pitch) < 1e-3) target = null;
    } else if (!dragging && Math.abs(spin) > 1e-4) {
      view = { ...view, yaw: view.yaw + spin };
      spin *= Math.exp(-dt * 4);
    } else if (!touched) {
      // A slow sway until someone touches it, so it reads as 3D at a glance.
      view = { ...view, yaw: BASE.yaw + Math.sin(elapsed * 0.4) * 0.22 };
    }
    stage.setView(view);

    const { width, height } = stage.size;
    const fit = fitTarget(width, height);
    const ease = perUnit ? 1 - Math.exp(-dt * 5) : 1;
    perUnit += (fit.scale - perUnit) * ease;
    frame.cx += (fit.cx - frame.cx) * ease;
    frame.cy += (fit.cy - frame.cy) * ease;
    applyFrame();

    let index = 0;
    for (const { arc, length } of arcs) {
      for (let i = 0; i < arc.packets; i++) {
        const head = (packetStart(i, arc.packets) + (elapsed * SPEED) / length) % 1;
        [1, 0.7, 0.45].forEach((size, k) => {
          const t = (head - k * 0.04) * 0.93;
          const p = t >= 0 ? arcPoint(arc, t) : arc.from;
          position.set(p[0], p[1], p[2]);
          const s = t >= 0 ? size : 0;
          scale.set(s, s, s);
          packets.setMatrixAt(index++, matrix.compose(position, quaternion, scale));
        });
      }
    }
    packets.instanceMatrix.needsUpdate = true;

    stage.render();
    placeLabels();
    if (!shown) {
      shown = true;
      onFirstFrame();
    }
  });

  return {
    setActive: (active: boolean) => loop.setActive(active),
    reset() {
      touched = true;
      spin = 0;
      target = { ...BASE };
    },
    rotate(delta: number) {
      touched = true;
      spin = 0;
      target = { yaw: (target ?? view).yaw + delta, pitch: (target ?? view).pitch };
    },
    dispose() {
      loop.stop();
      stopTheme();
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerup", onUp);
      host.removeEventListener("pointercancel", onUp);
      layer.remove();
      headGeometry.dispose();
      stage.dispose();
    },
  };
}

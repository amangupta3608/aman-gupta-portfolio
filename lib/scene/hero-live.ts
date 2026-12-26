import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from "three";

import { arcLength, arcPoint, packetStart, type Vec3 } from "@/lib/scene/core";
import { HERO_SCALE, HERO_VIEW, heroPalette, heroScene, heroViewBox } from "@/lib/scene/hero-layout";
import { addBox, createStage, disposeTree, makeResolver, onThemeChange, runLoop, Solids, Strokes } from "@/lib/scene/kit";

const TRAIL = [1, 0.72, 0.5, 0.32];
const TRAIL_GAP = 0.035;
const PACKET = 0.1;
const SPEED = 0.85; // scene units per second
const SPIN = (Math.PI * 2) / 140; // one turn every 140 s
const FADE_S = 0.8; // matches the crossfade, so the turn starts once the still has gone

/** Mounts the live hero scene in `host`. Returns a cleanup function. */
export function mountHeroScene(host: HTMLElement, { onFirstFrame }: { onFirstFrame: () => void }) {
  const vb = heroViewBox();
  // The still is an SVG with preserveAspectRatio="xMidYMid meet": frame the camera the same way.
  const cx = (vb.minX + vb.width / 2) / HERO_SCALE;
  const cy = -(vb.minY + vb.height / 2) / HERO_SCALE;
  const stage = createStage(host, (width, height, camera) => {
    const perUnit = Math.min(width / vb.width, height / vb.height) * HERO_SCALE;
    const halfW = width / 2 / perUnit;
    const halfH = height / 2 / perUnit;
    camera.left = cx - halfW;
    camera.right = cx + halfW;
    camera.top = cy + halfH;
    camera.bottom = cy - halfH;
  });

  const arcs = heroScene.arcs.map((arc) => ({ arc, length: arcLength(arc) }));
  const packetCount = heroScene.arcs.reduce((sum, arc) => sum + arc.packets, 0);
  const packetMaterial = new MeshBasicMaterial();
  const packets = new InstancedMesh(new BoxGeometry(PACKET, PACKET, PACKET), packetMaterial, packetCount * TRAIL.length);
  packets.frustumCulled = false;
  let content = new Group();

  const build = () => {
    stage.scene.remove(content);
    disposeTree(content);
    content = new Group();
    const resolve = makeResolver();
    const solids = new Solids();
    const strokes = new Strokes();

    const [board, pool] = heroScene.plates;
    addBox(solids, strokes, board, heroPalette, resolve);
    const grid = resolve(heroPalette.grid);
    const { min, max, step } = heroScene.grid;
    for (let v = min; v <= max + 1e-6; v += step) {
      strokes.seg([v, 0.002, min], [v, 0.002, max], grid);
      strokes.seg([min, 0.002, v], [max, 0.002, v], grid);
    }
    addBox(solids, strokes, pool, heroPalette, resolve);
    for (const box of [...heroScene.boxes, ...heroScene.pods]) addBox(solids, strokes, box, heroPalette, resolve);

    const arcColor = resolve(heroPalette.arc, 0.4);
    for (const arc of heroScene.arcs) {
      let prev = arc.from;
      for (let k = 1; k <= 24; k++) {
        const p = arcPoint(arc, k / 24);
        strokes.seg(prev, p, arcColor);
        prev = p;
      }
    }

    const [r, g, b] = resolve(heroPalette.arc);
    packetMaterial.color = new Color(r, g, b);
    content.add(solids.build(), strokes.build());
    stage.scene.add(content);
  };
  build();
  stage.scene.add(packets);
  const stopTheme = onThemeChange(build);

  // Tilt toward the pointer, eased.
  const pointer = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  const onPointer = (event: PointerEvent) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  const position = new Vector3();
  const scale = new Vector3();
  let spin = 0;
  let shown = false;

  const loop = runLoop(host, (elapsed, dt) => {
    const ease = 1 - Math.exp(-dt * 2.5);
    tilt.x += (pointer.x - tilt.x) * ease;
    tilt.y += (pointer.y - tilt.y) * ease;
    // Hold the still's exact pose through the crossfade, then ramp the turn and the tilt in.
    const ramp = Math.min(1, Math.max(0, (elapsed - FADE_S) / 2.5));
    spin += dt * SPIN * ramp;
    stage.setView({ yaw: HERO_VIEW.yaw + spin + tilt.x * 0.16 * ramp, pitch: HERO_VIEW.pitch - tilt.y * 0.06 * ramp });

    let index = 0;
    for (const { arc, length } of arcs) {
      for (let i = 0; i < arc.packets; i++) {
        const head = (packetStart(i, arc.packets) + (elapsed * SPEED) / length) % 1;
        TRAIL.forEach((size, k) => {
          const t = head - k * TRAIL_GAP;
          const p: Vec3 = t >= 0 ? arcPoint(arc, t) : arc.from;
          position.set(p[0], p[1], p[2]);
          const s = t >= 0 ? size : 0;
          scale.set(s, s, s);
          matrix.compose(position, quaternion, scale);
          packets.setMatrixAt(index++, matrix);
        });
      }
    }
    packets.instanceMatrix.needsUpdate = true;

    stage.render();
    if (!shown) {
      shown = true;
      onFirstFrame();
    }
  });

  return () => {
    loop.stop();
    stopTheme();
    window.removeEventListener("pointermove", onPointer);
    stage.dispose();
  };
}

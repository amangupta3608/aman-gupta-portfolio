import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  type LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
} from "three";

import {
  anchors,
  board,
  floorLines,
  hoverSpot,
  ingress,
  LOOKS,
  NODE,
  nodeBox,
  palette,
  plate,
  PLATE_TOP,
  POD,
  type PodLook,
  podLook,
  podPalette,
  podSpot,
  SCALE,
  STAGE,
  stageBox,
  VIEW,
  viewBox,
} from "@/lib/cluster/layout";
import * as sim from "@/lib/cluster/sim";
import { type Box, type Vec3 } from "@/lib/scene/core";
import { addBox, createStage, disposeTree, makeResolver, onThemeChange, type Resolve, runLoop, Solids, Strokes } from "@/lib/scene/kit";

type Options = { labels: HTMLElement; reduced: boolean; onFirstFrame: () => void };

const PACKETS = 90;
const PACKET = 0.085;
const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

/** Mounts the live cluster in `host`. Returns a cleanup function. */
export function mountCluster(host: HTMLElement, { labels, reduced, onFirstFrame }: Options) {
  // The scene box has the viewBox's shape, so framing the viewBox fills it exactly, as the SVG does.
  const cx = (viewBox.minX + viewBox.width / 2) / SCALE;
  const cy = -(viewBox.minY + viewBox.height / 2) / SCALE;
  const stage = createStage(host, (width, height, camera) => {
    const perUnit = Math.min(width / viewBox.width, height / viewBox.height) * SCALE;
    const halfW = width / 2 / perUnit;
    const halfH = height / 2 / perUnit;
    camera.left = cx - halfW;
    camera.right = cx + halfW;
    camera.top = cy + halfH;
    camera.bottom = cy - halfH;
  });
  stage.setView(VIEW);

  let resolve: Resolve = makeResolver(host);

  const build = (boxes: { box: Box; pal?: typeof palette }[], lines: ReturnType<typeof floorLines> = []) => {
    const solids = new Solids();
    const strokes = new Strokes();
    for (const { box, pal } of boxes) addBox(solids, strokes, box, pal ?? palette, resolve);
    for (const line of lines) strokes.seg(line.a, line.b, resolve(line.paint, line.alpha ?? 1));
    const group = new Group();
    group.add(solids.build(), strokes.build());
    return group;
  };

  /* ── Static: board, markings, plate, ingress ── */
  let world = new Group();
  const buildWorld = () => {
    stage.scene.remove(world);
    disposeTree(world);
    const all = floorLines();
    world = new Group();
    world.add(build([{ box: board }], all.filter((line) => line.a[1] < 0.01)));
    world.add(build([{ box: plate }, { box: ingress }], all.filter((line) => line.a[1] >= 0.01)));
    stage.scene.add(world);
  };

  /* ── Pipeline stages ── */
  let stages = new Group();
  let stagesKey = "";
  const syncStages = (force = false) => {
    const statuses = sim.getState().pipeline?.stages ?? ["idle", "idle", "idle", "idle"];
    const key = statuses.join();
    if (key === stagesKey && !force) return;
    stagesKey = key;
    stage.scene.remove(stages);
    disposeTree(stages);
    stages = build(STAGE.xs.map((_, i) => ({ box: stageBox(i, statuses[i]) })));
    stage.scene.add(stages);
  };

  /* ── Nodes: one group each, so they can rise, sink and be picked ── */
  type NodeView = { id: number; slot: number; state: sim.NodeState; since: number; group: Group; height: number; leaving: number | null; shake: number };
  const nodes = new Map<number, NodeView>();
  const slotOf = new Map<number, number>();
  const pickable: Mesh[] = [];
  let layoutRev = -1;

  const buildNode = (view: NodeView) => {
    stage.scene.remove(view.group);
    disposeTree(view.group);
    const group = build([{ box: nodeBox(view.slot, view.state, 0) }]);
    group.position.y = PLATE_TOP;
    group.scale.y = Math.max(view.height, 0.001);
    (group.children[0] as Mesh).userData.nodeId = view.id;
    view.group = group;
    stage.scene.add(group);
  };

  const syncNodes = (force = false) => {
    const rev = sim.getLayoutRev();
    if (rev === layoutRev && !force) return;
    layoutRev = rev;
    const present = new Set<number>();
    for (const node of sim.getState().nodes) {
      present.add(node.id);
      slotOf.set(node.id, node.slot);
      let view = nodes.get(node.id);
      if (!view) {
        view = {
          id: node.id,
          slot: node.slot,
          state: node.state,
          since: node.since,
          group: new Group(),
          height: node.state === "provisioning" ? 0.001 : 1,
          leaving: null,
          shake: 0,
        };
        nodes.set(node.id, view);
        buildNode(view);
      } else if (view.state !== node.state || force) {
        if (node.state === "down") view.shake = 1;
        view.state = node.state;
        view.since = node.since;
        buildNode(view);
      }
    }
    for (const view of nodes.values()) {
      if (!present.has(view.id) && view.leaving === null) view.leaving = sim.getState().now;
    }
    pickable.length = 0;
    for (const view of nodes.values()) if (view.state === "ready" && view.leaving === null) pickable.push(view.group.children[0] as Mesh);
  };

  /* ── Pods: shared geometry per look ── */
  type Look = { mesh: Mesh; lines: LineSegments };
  let looks = {} as Record<PodLook, Look>;
  const buildLooks = () => {
    const old = looks;
    looks = {} as Record<PodLook, Look>;
    for (const look of LOOKS) {
      const group = build([{ box: { x: 0, z: 0, y: 0, w: POD.size, d: POD.size, h: POD.h }, pal: podPalette(look) }]);
      looks[look] = { mesh: group.children[0] as Mesh, lines: group.children[1] as LineSegments };
    }
    for (const view of pods.values()) dress(view, view.look);
    disposeLooks(old);
  };
  const disposeLooks = (set: Partial<Record<PodLook, Look>>) => {
    for (const look of Object.values(set)) {
      look.mesh.geometry.dispose();
      (look.mesh.material as MeshBasicMaterial).dispose();
      look.lines.geometry.dispose();
      (look.lines.material as MeshBasicMaterial).dispose();
    }
  };

  type PodView = {
    group: Group;
    mesh: Mesh;
    lines: LineSegments;
    look: PodLook;
    phase: sim.PodPhase | null;
    since: number;
    start: Vector3;
    startScale: number;
    pos: Vector3;
    scale: number;
  };
  const pods = new Map<number, PodView>();
  const podLayer = new Group();
  stage.scene.add(podLayer);

  const dress = (view: PodView, look: PodLook) => {
    view.look = look;
    view.mesh.geometry = looks[look].mesh.geometry;
    view.mesh.material = looks[look].mesh.material;
    view.lines.geometry = looks[look].lines.geometry;
    view.lines.material = looks[look].lines.material;
  };

  const makePod = (look: PodLook): PodView => {
    const mesh = new Mesh(looks[look].mesh.geometry, looks[look].mesh.material);
    const lines = looks[look].lines.clone();
    const group = new Group();
    group.add(mesh, lines);
    podLayer.add(group);
    return { group, mesh, lines, look, phase: null, since: 0, start: new Vector3(), startScale: 0, pos: new Vector3(), scale: 0 };
  };

  /* ── Packets: requests from the ingress to the pods serving them ── */
  const packetMaterial = new MeshBasicMaterial();
  const packets = new InstancedMesh(new BoxGeometry(PACKET, PACKET, PACKET), packetMaterial, PACKETS);
  packets.frustumCulled = false;
  const flights = Array.from({ length: PACKETS }, () => ({
    live: false,
    t0: 0,
    duration: 0.7,
    from: new Vector3(),
    to: new Vector3(),
    target: 0,
    dropped: false,
  }));
  const okColor = new Color();
  const errColor = new Color();
  const setColors = () => {
    const [r, g, bl] = resolve("--console-accent");
    okColor.setRGB(r, g, bl);
    const [er, eg, eb] = resolve("--console-err");
    errColor.setRGB(er, eg, eb);
  };
  stage.scene.add(packets);

  /* ── The commit, travelling the pipeline ── */
  const commitMaterial = new MeshBasicMaterial();
  const commit = new Mesh(new BoxGeometry(0.2, 0.2, 0.2), commitMaterial);
  commit.visible = false;
  stage.scene.add(commit);
  let commitKey = "";
  let commitDoneAt = 0;
  const commitAt = new Vector3(STAGE.xs[0], STAGE.h + 0.42, STAGE.z);

  const paint = () => {
    resolve = makeResolver(host);
    setColors();
    buildWorld();
    syncStages(true);
    syncNodes(true);
    buildLooks();
  };
  paint();
  const stopTheme = onThemeChange(paint);

  /* ── Pointer: sway toward it, pick nodes ── */
  const pointer = { x: 0, y: 0, inside: false };
  const sway = { x: 0, y: 0 };
  const ndc = new Vector2();
  const raycaster = new Raycaster();
  let hovered: number | null = null;
  let pickDirty = false;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const toNdc = (event: PointerEvent | MouseEvent) => {
    const rect = host.getBoundingClientRect();
    ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    return rect;
  };
  const pick = () => {
    raycaster.setFromCamera(ndc, stage.camera);
    const hit = raycaster.intersectObjects(pickable, false)[0];
    return (hit?.object.userData.nodeId as number | undefined) ?? null;
  };
  const setHovered = (id: number | null) => {
    if (id === hovered) return;
    hovered = id;
    // The custom cursor reads its label on pointerover: tell it the target changed.
    if (id === null) delete host.dataset.cursorLabel;
    else host.dataset.cursorLabel = "kill";
    host.style.cursor = id === null ? "" : "pointer";
    host.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  };
  const onMove = (event: PointerEvent) => {
    const rect = toNdc(event);
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointer.inside = true;
    pickDirty = true;
  };
  const onLeave = () => {
    pointer.inside = false;
    setHovered(null);
  };
  const onClick = (event: MouseEvent) => {
    toNdc(event);
    const id = pick();
    if (id !== null) sim.killNode(id);
  };
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerleave", onLeave);
  host.addEventListener("click", onClick);

  /* ── Frame ── */
  const v = new Vector3();
  const matrix = new Matrix4();
  const quaternion = new Quaternion();
  const scaleVec = new Vector3();
  const position = new Vector3();
  let spawn = 0;
  let shown = false;

  const placeLabels = () => {
    for (const el of labels.querySelectorAll<HTMLElement>("[data-anchor]")) {
      const [kind, arg] = (el.dataset.anchor ?? "").split(":");
      let p: Vec3 | null = null;
      if (kind === "node") {
        const slot = Number(arg);
        const view = [...nodes.values()].find((n) => n.slot === slot && n.leaving === null);
        p = anchors.node(slot, view?.height ?? 1);
      } else if (kind === "stage") p = anchors.stage(Number(arg));
      else if (kind === "ingress") p = anchors.ingress;
      else if (kind === "cluster") p = anchors.cluster;
      if (!p) continue;
      v.set(p[0], p[1], p[2]).project(stage.camera);
      el.style.left = `${(((v.x + 1) / 2) * 100).toFixed(2)}%`;
      el.style.top = `${(((1 - v.y) / 2) * 100).toFixed(2)}%`;
    }
  };

  const loop = runLoop(host, (elapsed, dt) => {
    sim.advance();
    const s = sim.getState();
    const now = s.now;

    // Camera: lean a little toward the pointer while it's over the scene.
    if (!reduced && finePointer) {
      const k = 1 - Math.exp(-dt * 3);
      sway.x += ((pointer.inside ? pointer.x : 0) - sway.x) * k;
      sway.y += ((pointer.inside ? pointer.y : 0) - sway.y) * k;
      stage.setView({ yaw: VIEW.yaw + sway.x * 0.07, pitch: VIEW.pitch + sway.y * 0.03 });
    }

    syncNodes();
    syncStages();

    // Nodes rise while provisioning, sink when killed, and drop away when removed.
    for (const view of [...nodes.values()]) {
      let height = 1;
      if (view.leaving !== null) {
        height = (view.state === "down" ? 0.45 : 1) * (1 - ease((now - view.leaving) / 0.45));
        if (now - view.leaving >= 0.45) {
          stage.scene.remove(view.group);
          disposeTree(view.group);
          nodes.delete(view.id);
          continue;
        }
      } else if (view.state === "provisioning") height = Math.max(0.03, ease((now - view.since) / sim.TIMING.provision));
      else if (view.state === "down") height = 1 - 0.55 * ease((now - view.since) / 0.35);
      if (reduced && view.leaving === null) height = view.state === "down" ? 0.45 : view.state === "provisioning" ? 0.35 : 1;
      view.height = height;
      view.group.scale.y = Math.max(height, 0.001);
      const lift = hovered === view.id && view.state === "ready" ? 0.05 : 0;
      view.group.position.y = PLATE_TOP + lift;
      // A short shudder when a node dies.
      view.shake = Math.max(0, view.shake - dt * 2.5);
      view.group.position.x = reduced ? 0 : Math.sin(elapsed * 70) * 0.05 * view.shake;
    }

    // Pods.
    const seen = new Set<number>();
    const waiting = new Map<string, number>();
    const nodeHeight = (id: number | null) => {
      const view = id === null ? undefined : nodes.get(id);
      return view ? view.height + (hovered === view.id ? 0.05 / NODE.h : 0) : 1;
    };
    for (const pod of s.pods) {
      seen.add(pod.id);
      const look = podLook(pod, s.version.web);
      let view = pods.get(pod.id);
      if (!view) {
        view = makePod(look);
        pods.set(pod.id, view);
      }
      if (view.look !== look) dress(view, look);

      // Where it belongs now.
      const target = new Vector3();
      if (pod.node !== null) {
        const slot = slotOf.get(pod.node) ?? 0;
        const [x, , z] = podSpot(slot, pod.spot);
        target.set(x, PLATE_TOP + NODE.h * nodeHeight(pod.node), z);
      } else {
        const slot = pod.from !== null ? (slotOf.get(pod.from) ?? null) : null;
        const key = String(slot);
        const index = waiting.get(key) ?? 0;
        waiting.set(key, index + 1);
        const [x, y, z] = hoverSpot(slot, index);
        target.set(x, y + (reduced ? 0 : Math.sin(elapsed * 3 + pod.id) * 0.05), z);
      }

      if (view.phase !== pod.phase) {
        const first = view.phase === null;
        view.phase = pod.phase;
        view.since = pod.since;
        if (first) {
          // New to the view: running pods are simply there; new ones drop in from above.
          view.pos.copy(target);
          view.scale = pod.phase === "creating" ? 0 : 1;
          if (pod.phase === "creating" && pod.from === null) view.pos.y += 0.8;
        }
        view.start.copy(view.pos);
        view.startScale = view.scale;
      }

      const t = reduced ? 1 : (now - view.since) / (pod.phase === "terminating" ? sim.TIMING.terminate : sim.TIMING.create);
      if (pod.phase === "creating") {
        // Fly to its new node: an arc when it comes from far, a drop when it's new.
        const e = ease(t);
        const far = view.start.distanceTo(target) > 0.7;
        view.pos.lerpVectors(view.start, target, e);
        if (far) view.pos.y += Math.sin(Math.PI * e) * 0.6;
        view.scale = view.startScale + (1 - view.startScale) * ease(t * 1.6);
      } else if (pod.phase === "terminating") {
        const e = ease(t);
        view.pos.set(target.x, target.y + e * 0.35, target.z);
        view.scale = view.startScale * (1 - e);
      } else if (pod.phase === "pending") {
        // Lifted off its dead node, waiting for a new one.
        const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
        view.pos.lerp(target, k);
        view.scale += (1 - view.scale) * k;
      } else {
        view.pos.copy(target);
        view.scale = pod.phase === "failing" && !reduced ? 0.92 + 0.08 * Math.sin(elapsed * 12) : 1;
      }
      view.group.position.copy(view.pos);
      view.group.scale.setScalar(Math.max(view.scale, 0.001));
    }
    for (const [id, view] of pods) {
      if (!seen.has(id)) {
        podLayer.remove(view.group);
        pods.delete(id);
      }
    }

    // Requests: a stream from the ingress to running pods; the ones nobody can serve fall off the edge.
    const st = sim.stats();
    if (!reduced) {
      spawn += (st.traffic / 95) * dt;
      const serving = { web: [] as PodView[], api: [] as PodView[] };
      for (const pod of s.pods) {
        if (pod.phase !== "running" || (pod.app !== "web" && pod.app !== "api")) continue;
        const view = pods.get(pod.id);
        if (view) serving[pod.app].push(view);
      }
      while (spawn >= 1) {
        spawn -= 1;
        const flight = flights.find((f) => !f.live);
        if (!flight) break;
        const pool = Math.random() < 0.6 ? serving.web : serving.api;
        flight.live = true;
        flight.t0 = elapsed;
        flight.dropped = Math.random() < st.errorRate || pool.length === 0;
        flight.from.set(ingress.x + (Math.random() - 0.5) * (ingress.w - 0.4), ingress.h + 0.05, ingress.z - 0.1);
        if (flight.dropped) {
          flight.duration = 0.9;
          flight.to.set(flight.from.x + (Math.random() - 0.5) * 1.2, -1.4, ingress.z + 1.6);
        } else {
          const view = pool[Math.floor(Math.random() * pool.length)];
          flight.duration = 0.55 + view.pos.distanceTo(flight.from) * 0.05;
          flight.to.set(view.pos.x, view.pos.y + POD.h, view.pos.z);
        }
      }
    }
    flights.forEach((flight, index) => {
      let size = 0;
      if (flight.live) {
        const t = (elapsed - flight.t0) / flight.duration;
        if (t >= 1) flight.live = false;
        else {
          position.lerpVectors(flight.from, flight.to, t);
          position.y += Math.sin(Math.PI * t) * (flight.dropped ? 0.5 : 0.9) * (flight.dropped ? 1 - t : 1);
          size = flight.dropped ? 1 - t * 0.4 : t > 0.9 ? (1 - t) * 10 : 1;
        }
      }
      scaleVec.setScalar(Math.max(size, 0.0001));
      packets.setMatrixAt(index, matrix.compose(flight.live ? position : flight.from, quaternion, scaleVec));
      packets.setColorAt(index, flight.dropped ? errColor : okColor);
    });
    packets.instanceMatrix.needsUpdate = true;
    if (packets.instanceColor) packets.instanceColor.needsUpdate = true;

    // The commit: hovers over the stage that's running, then dives into the cluster when it ships.
    const p = s.pipeline;
    const key = p ? `${p.commit.sha}:${p.done}:${p.outcome}` : "";
    if (key !== commitKey) {
      if (p && !commitKey.startsWith(p.commit.sha)) commitAt.set(STAGE.xs[0], STAGE.h + 1.2, STAGE.z);
      commitKey = key;
      commitDoneAt = elapsed;
    }
    let commitScale = 0;
    const goal = new Vector3();
    if (p && !p.done) {
      const failed = p.stages[p.stage] === "failed";
      goal.set(STAGE.xs[p.stage], STAGE.h + 0.42 + (reduced ? 0 : Math.sin(elapsed * 4) * 0.06), STAGE.z);
      if (failed && !reduced) goal.x += Math.sin(elapsed * 40) * 0.03;
      commitMaterial.color.copy(failed ? errColor : okColor);
      commitScale = 1;
    } else if (p?.outcome === "shipped") {
      const t = (elapsed - commitDoneAt) / 0.9;
      goal.set(0.4, PLATE_TOP + NODE.h + 0.5, 0);
      commitMaterial.color.copy(okColor);
      commitScale = t < 1 ? 1 - ease(t) : 0;
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6);
    if (commitScale > 0) commitAt.lerp(goal, k);
    commit.visible = commitScale > 0.01;
    commit.position.copy(commitAt);
    commit.scale.setScalar(Math.max(commitScale, 0.001));
    commit.rotation.y = reduced ? 0 : elapsed * 1.4;

    if (pickDirty && finePointer) {
      pickDirty = false;
      setHovered(pointer.inside ? pick() : null);
    }

    stage.render();
    placeLabels();
    if (!shown) {
      shown = true;
      onFirstFrame();
    }
  });

  return () => {
    loop.stop();
    stopTheme();
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", onLeave);
    host.removeEventListener("click", onClick);
    setHovered(null);
    stage.dispose();
    disposeLooks(looks);
  };
}

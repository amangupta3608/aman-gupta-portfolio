/**
 * A small Kubernetes-flavoured cluster that runs in the browser. The Playground's 3D view, its
 * control panel and the hero terminal all read and drive this one instance.
 *
 * Nodes hold up to four pods. Killing a node evicts its pods, which the scheduler places on other
 * nodes; the node is replaced a few seconds later (auto-repair). Traffic drives a horizontal pod
 * autoscaler, and pods that don't fit make the cluster autoscaler add nodes. `git push` runs a
 * pipeline whose deploy stage is a real rolling update, which can fail and be rolled back.
 *
 * The starting state is deterministic, so the server and the browser render the same thing.
 * Time only moves in the browser.
 */

export type AppId = "web" | "api" | "worker";
export type NodeState = "ready" | "down" | "provisioning";
export type PodPhase = "pending" | "creating" | "running" | "failing" | "terminating";
export type StageStatus = "idle" | "running" | "passed" | "failed";
export type Tone = "ok" | "warn" | "err" | "info" | "muted";

export type ClusterNode = {
  id: number;
  name: string;
  slot: number;
  state: NodeState;
  /** When it entered its current state. */
  since: number;
  created: number;
  autoscaled: boolean;
  emptySince: number | null;
};
export type Pod = {
  id: number;
  name: string;
  app: AppId;
  version: number;
  node: number | null;
  /** Position on its node, 0–3. */
  spot: number;
  phase: PodPhase;
  /** When it entered its current phase. */
  since: number;
  created: number;
  /** The node it was evicted from, so the 3D view can fly it across. */
  from: number | null;
};
export type Commit = { sha: string; message: string };
export type Pipeline = {
  commit: Commit;
  stage: number;
  stages: StageStatus[];
  since: number;
  /** The stage that will fail this run, if any. */
  failAt: number | null;
  reason: string | null;
  done: boolean;
  outcome: "shipped" | "rolled back" | null;
};
export type ClusterEvent = { id: number; at: number; text: string; tone: Tone };

export const APPS: AppId[] = ["web", "api", "worker"];
export const STAGES = ["lint", "test", "build", "deploy"] as const;
export const SLOTS = 9;
export const PODS_PER_NODE = 4;
export const TRAFFIC = { min: 200, max: 6000, step: 100, start: 1500 } as const;
/** Failed requests the visitor may cause before the SLO counts as breached. */
export const ERROR_BUDGET = 10_000;
/** How fast real traffic follows the slider, in requests per second, per second. */
const RAMP = 1200;

const BASE_NODES = 6;
const REQS_PER_POD = 250;
/** The autoscaler aims for pods at 60% of what they can serve, which leaves room for a lost node. */
const TARGET_UTILISATION = 0.6;
const SPLIT: Record<"web" | "api", number> = { web: 0.6, api: 0.4 };
// At full traffic, 20 + 13 + 2 pods leave one slot free for a rolling update's extra pod.
const LIMITS = { web: [2, 20], api: [2, 13], worker: [2, 2] } as const satisfies Record<AppId, readonly [number, number]>;
export const TIMING = {
  create: 0.7,
  terminate: 0.5,
  provision: 2.6,
  repair: 5,
  scaleUpAfter: 0.8,
  scaleInAfter: 8,
  hpaDownAfter: 3,
  stage: [0.9, 1.5, 1.2] as readonly number[],
};
const FAIL_CHANCE = [0.06, 0.2, 0.08, 0.18];
const FAIL_REASON = ["eslint: 3 problems", "2 tests failed", "docker build: no space left on device", "readiness probe failed on new pods"];
const MESSAGES = [
  "fix: retry upstream 503s",
  "feat: add /healthz endpoint",
  "chore: bump base image",
  "perf: cache config lookups",
  "fix: drain connections on SIGTERM",
  "feat: dark mode for the status page",
  "refactor: split the billing worker",
  "fix: off-by-one in pagination",
];

/* ── Deterministic randomness (same names on the server and in the browser) ── */

let seed = 0;
function random() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
const token = (length: number) => Array.from({ length }, () => ALPHABET[Math.floor(random() * ALPHABET.length)]).join("");
const hex = (length: number) => Array.from({ length }, () => Math.floor(random() * 16).toString(16)).join("");

/* ── State ── */

type State = {
  now: number;
  nodes: ClusterNode[];
  pods: Pod[];
  /** Requests per second arriving now. It eases toward `target`, as real traffic does. */
  traffic: number;
  target: number;
  version: Record<AppId, number>;
  /** The last web version that shipped, for rollbacks. */
  stable: number;
  /** The highest web version ever built, so a rolled-back number is never reused. */
  release: number;
  /** Versions whose pods fail their readiness probe. */
  bad: Set<number>;
  hash: Record<AppId, string>;
  desired: Record<AppId, number>;
  lowerSince: Record<AppId, number | null>;
  pipeline: Pipeline | null;
  events: ClusterEvent[];
  served: number;
  dropped: number;
  deploys: number;
  incidents: number;
  nodeCount: number;
  podCount: number;
  eventCount: number;
};

let state: State;
let rev = 0;
/** Bumps when nodes or the pipeline change, so the 3D view only rebuilds those blocks then. */
let layoutRev = 0;
const listeners = new Set<() => void>();

function createState(): State {
  seed = 0x2545f491;
  const s: State = {
    now: 0,
    nodes: [],
    pods: [],
    traffic: TRAFFIC.start,
    target: TRAFFIC.start,
    version: { web: 12, api: 7, worker: 3 },
    stable: 12,
    release: 12,
    bad: new Set(),
    hash: { web: token(5), api: token(5), worker: token(5) },
    desired: { web: 0, api: 0, worker: 0 },
    lowerSince: { web: null, api: null, worker: null },
    pipeline: null,
    events: [],
    served: 0,
    dropped: 0,
    deploys: 0,
    incidents: 0,
    nodeCount: 0,
    podCount: 0,
    eventCount: 0,
  };
  for (let slot = 0; slot < BASE_NODES; slot++) s.nodes.push(newNode(s, slot, "ready", false));
  for (const app of APPS) {
    s.desired[app] = hpaTarget(s.traffic, app);
    for (let i = 0; i < s.desired[app]; i++) s.pods.push(newPod(s, app, s.version[app], "running"));
  }
  // Spread the starting pods across the nodes, round robin. The cluster has been up for a while.
  s.nodes.forEach((node, index) => (node.created = -86_400 * 12 - index * 7_200));
  s.pods.forEach((pod, index) => {
    pod.node = s.nodes[index % s.nodes.length].id;
    pod.spot = Math.floor(index / s.nodes.length);
    pod.created = -3_600 * (3 + ((index * 5) % 7)) - index * 97;
  });
  return s;
}

function newNode(s: State, slot: number, nodeState: NodeState, autoscaled: boolean): ClusterNode {
  s.nodeCount += 1;
  return { id: s.nodeCount, name: `node-${s.nodeCount}`, slot, state: nodeState, since: s.now, created: s.now, autoscaled, emptySince: null };
}

function newPod(s: State, app: AppId, version: number, phase: PodPhase): Pod {
  s.podCount += 1;
  return { id: s.podCount, name: `${app}-${s.hash[app]}-${token(5)}`, app, version, node: null, spot: 0, phase, since: s.now, created: s.now, from: null };
}

function hpaTarget(traffic: number, app: AppId) {
  const [min, max] = LIMITS[app];
  if (app === "worker") return min;
  return Math.min(max, Math.max(min, Math.ceil((traffic * SPLIT[app]) / (REQS_PER_POD * TARGET_UTILISATION))));
}

function log(text: string, tone: Tone = "muted") {
  state.eventCount += 1;
  state.events.push({ id: state.eventCount, at: state.now, text, tone });
  if (state.events.length > 40) state.events.shift();
}

state = createState();

/* ── Clock ── */

let origin: number | null = null;
let ticker: ReturnType<typeof setInterval> | null = null;
const clock = () => {
  if (typeof performance === "undefined") return 0;
  if (origin === null) origin = performance.now() / 1000;
  return performance.now() / 1000 - origin;
};

function changed(layout = false) {
  rev += 1;
  if (layout) layoutRev += 1;
  listeners.forEach((listener) => listener());
}

/** Keeps time moving while something is in flight, even when nothing on screen is drawing it. */
function wake() {
  if (ticker || typeof window === "undefined") return;
  ticker = setInterval(() => {
    advance();
    if (settled() && ticker) {
      clearInterval(ticker);
      ticker = null;
    }
  }, 100);
}

/** Nothing is waiting on a timer. */
function settled() {
  const s = state;
  return (
    s.traffic === s.target &&
    !s.pipeline?.stages.includes("running") &&
    s.pods.every((pod) => pod.phase === "running" || pod.phase === "failing") &&
    s.nodes.every((node) => node.state === "ready" && !(node.autoscaled && node.emptySince !== null)) &&
    APPS.every((app) => s.lowerSince[app] === null)
  );
}

const live = (app: AppId) => state.pods.filter((pod) => pod.app === app && pod.phase !== "terminating");
const nodeById = (id: number | null) => state.nodes.find((node) => node.id === id);

/** Moves the simulation to the current time. Safe to call as often as you like. */
export function advance() {
  const s = state;
  const now = clock();
  const elapsed = Math.max(now - s.now, 0);
  if (elapsed === 0 && now !== 0) return;
  s.now = now;
  let dirty = false;
  let layout = false;

  // Requests since the last step. Steps are short whenever anything is changing.
  for (const app of ["web", "api"] as const) {
    const demand = s.traffic * SPLIT[app];
    const capacity = s.pods.filter((pod) => pod.app === app && pod.phase === "running").length * REQS_PER_POD;
    s.served += Math.min(demand, capacity) * elapsed;
    s.dropped += Math.max(0, demand - capacity) * elapsed;
  }
  if (s.traffic !== s.target) {
    const stepBy = RAMP * elapsed;
    s.traffic = Math.abs(s.target - s.traffic) <= stepBy ? s.target : s.traffic + Math.sign(s.target - s.traffic) * stepBy;
    dirty = true;
  }

  // Nodes: provisioning finishes, dead nodes get replaced, empty extra nodes are removed.
  for (const node of [...s.nodes]) {
    if (node.state === "provisioning" && now - node.since >= TIMING.provision) {
      node.state = "ready";
      node.since = now;
      log(`${node.name} Ready`, "ok");
      dirty = layout = true;
    } else if (node.state === "down" && now - node.since >= TIMING.repair) {
      const replacement = newNode(s, node.slot, "provisioning", node.autoscaled);
      s.nodes.splice(s.nodes.indexOf(node), 1, replacement);
      log(`${node.name} replaced by ${replacement.name} (auto-repair)`, "info");
      dirty = layout = true;
    }
    if (node.state === "ready" && node.autoscaled) {
      const pods = s.pods.some((pod) => pod.node === node.id);
      if (pods) node.emptySince = null;
      else if (node.emptySince === null) node.emptySince = now;
      else if (now - node.emptySince >= TIMING.scaleInAfter && s.nodes.filter((n) => n.state !== "down").length > BASE_NODES) {
        s.nodes.splice(s.nodes.indexOf(node), 1);
        log(`${node.name} removed: cluster scaled in`, "muted");
        dirty = layout = true;
      }
    }
  }

  // Pod lifecycles.
  for (const pod of [...s.pods]) {
    if (pod.phase === "creating" && now - pod.since >= TIMING.create) {
      pod.phase = pod.app === "web" && s.bad.has(pod.version) ? "failing" : "running";
      pod.since = now;
      if (pod.phase === "failing") log(`${pod.name} CrashLoopBackOff`, "err");
      dirty = true;
    } else if (pod.phase === "terminating" && now - pod.since >= TIMING.terminate) {
      s.pods.splice(s.pods.indexOf(pod), 1);
      dirty = true;
    }
  }

  // Replica autoscaling: up at once, down after a short wait.
  for (const app of APPS) {
    const target = hpaTarget(s.traffic, app);
    if (target > s.desired[app]) {
      log(`hpa/${app} scaled ${s.desired[app]} → ${target} replicas`, "info");
      s.desired[app] = target;
      s.lowerSince[app] = null;
      dirty = true;
    } else if (target < s.desired[app]) {
      if (s.lowerSince[app] === null) {
        s.lowerSince[app] = now;
        dirty = true;
      } else if (now - s.lowerSince[app]! >= TIMING.hpaDownAfter) {
        log(`hpa/${app} scaled ${s.desired[app]} → ${target} replicas`, "muted");
        s.desired[app] = target;
        s.lowerSince[app] = null;
        dirty = true;
      }
    } else if (s.lowerSince[app] !== null) {
      s.lowerSince[app] = null;
      dirty = true;
    }
  }

  dirty = reconcile() || dirty;
  dirty = schedule() || dirty;
  if (autoscaleNodes()) dirty = layout = true;
  if (runPipeline()) dirty = layout = true;

  if (dirty) changed(layout);
}

/** Keeps each app at its desired replica count, and rolls pods onto the current version one at a time. */
function reconcile() {
  const s = state;
  let dirty = false;
  for (const app of APPS) {
    // Crashing pods of a version nobody wants any more go straight away.
    for (const pod of live(app)) {
      if (pod.phase === "failing" && pod.version !== s.version[app]) dirty = terminate(pod) || dirty;
    }
    const current = live(app);
    const fresh = current.filter((pod) => pod.version === s.version[app]);
    const stale = current.filter((pod) => pod.version !== s.version[app]);

    if (stale.length > 0) {
      // Rolling update: one extra pod at a time, and never fewer ready pods than wanted.
      const starting = fresh.some((pod) => pod.phase === "pending" || pod.phase === "creating");
      const failing = fresh.some((pod) => pod.phase === "failing");
      if (!starting && !failing && current.length <= s.desired[app]) {
        s.pods.push(newPod(s, app, s.version[app], "pending"));
        dirty = true;
      }
      // Each new pod that's ready lets one old pod go.
      const ready = fresh.filter((pod) => pod.phase === "running").length;
      const retire = Math.max(0, ready + stale.length - s.desired[app]);
      for (const pod of stale.sort(byRemoval).slice(0, retire)) dirty = terminate(pod) || dirty;
      continue;
    }

    if (current.length < s.desired[app]) {
      for (let i = current.length; i < s.desired[app]; i++) s.pods.push(newPod(s, app, s.version[app], "pending"));
      dirty = true;
    } else if (current.length > s.desired[app]) {
      for (const pod of current.sort(byRemoval).slice(0, current.length - s.desired[app])) dirty = terminate(pod) || dirty;
    }
  }
  return dirty;
}

/** Which pods go first: unscheduled, crashing, starting; then pods on extra nodes, so those empty out; then the newest. */
function byRemoval(a: Pod, b: Pod) {
  const rank = (pod: Pod) => {
    const phase = { pending: 0, failing: 1, creating: 2, running: 3, terminating: 4 }[pod.phase];
    return phase * 2 + (nodeById(pod.node)?.autoscaled ? 0 : 1);
  };
  return rank(a) - rank(b) || b.id - a.id;
}

function terminate(pod: Pod) {
  if (pod.phase === "pending") {
    state.pods.splice(state.pods.indexOf(pod), 1);
    return true;
  }
  pod.phase = "terminating";
  pod.since = state.now;
  return true;
}

/** Places pending pods on the ready node with the most room. */
function schedule() {
  const s = state;
  let dirty = false;
  for (const pod of s.pods.filter((p) => p.phase === "pending").sort((a, b) => a.id - b.id)) {
    const pick = s.nodes
      .filter((node) => node.state === "ready")
      .map((node) => ({ node, used: s.pods.filter((p) => p.node === node.id) }))
      .filter(({ used }) => used.length < PODS_PER_NODE)
      .sort((a, b) => a.used.length - b.used.length || a.node.slot - b.node.slot)[0];
    if (!pick) continue;
    const taken = new Set(pick.used.map((p) => p.spot));
    pod.node = pick.node.id;
    pod.spot = [0, 1, 2, 3].find((spot) => !taken.has(spot)) ?? 0;
    pod.phase = "creating";
    pod.since = s.now;
    pick.node.emptySince = null;
    dirty = true;
  }
  return dirty;
}

/** Adds nodes when pods have waited too long for room. */
function autoscaleNodes() {
  const s = state;
  const waiting = s.pods.filter((pod) => pod.phase === "pending" && s.now - pod.since >= TIMING.scaleUpAfter).length;
  if (!waiting) return false;
  const coming = s.nodes.filter((node) => node.state === "provisioning").length;
  const needed = Math.ceil(waiting / PODS_PER_NODE) - coming;
  let added = false;
  for (let i = 0; i < needed; i++) {
    const used = new Set(s.nodes.map((node) => node.slot));
    const slot = Array.from({ length: SLOTS }, (_, k) => k).find((k) => !used.has(k));
    if (slot === undefined) {
      if (!s.events.at(-1)?.text.startsWith("cluster at max")) {
        log(`cluster at max size: ${waiting} pods Pending`, "warn");
        added = true;
      }
      break;
    }
    const node = newNode(s, slot, "provisioning", true);
    s.nodes.push(node);
    log(`cluster-autoscaler: adding ${node.name} for ${waiting} Pending pods`, "info");
    added = true;
  }
  return added;
}

function runPipeline() {
  const s = state;
  const p = s.pipeline;
  if (!p || p.done || p.stages[p.stage] !== "running") return false;
  if (p.stage < 3) {
    if (s.now - p.since < TIMING.stage[p.stage]) return false;
    if (p.failAt === p.stage) return fail(p);
    p.stages[p.stage] = "passed";
    p.stage += 1;
    p.stages[p.stage] = "running";
    p.since = s.now;
    if (p.stage === 3) {
      // Deploy: the new version rolls out pod by pod.
      s.release += 1;
      s.version.web = s.release;
      if (p.failAt === 3) s.bad.add(s.version.web);
      log(`deploy: rolling out web v${s.version.web} (${p.commit.sha})`, "info");
    }
    return true;
  }
  // Deploy ends when every web pod runs the new version, or fails on the first crashing pod.
  const web = live("web");
  if (web.some((pod) => pod.phase === "failing")) return fail(p);
  if (web.length >= s.desired.web && web.every((pod) => pod.version === s.version.web && pod.phase === "running")) {
    p.stages[3] = "passed";
    p.done = true;
    p.outcome = "shipped";
    s.stable = s.version.web;
    s.deploys += 1;
    log(`${p.commit.sha} shipped: web v${s.version.web} is live`, "ok");
    return true;
  }
  return false;
}

function fail(p: Pipeline) {
  p.stages[p.stage] = "failed";
  p.reason = FAIL_REASON[p.stage];
  log(`pipeline ${p.commit.sha}: ${STAGES[p.stage]} failed: ${p.reason}`, "err");
  return true;
}

/* ── Actions ── */

export function killNode(nameOrId: string | number) {
  advance();
  const node = state.nodes.find((n) => n.id === nameOrId || n.name === nameOrId);
  if (!node || node.state !== "ready") return null;
  node.state = "down";
  node.since = state.now;
  let evicted = 0;
  for (const pod of state.pods.filter((p) => p.node === node.id)) {
    if (pod.phase === "terminating") {
      state.pods.splice(state.pods.indexOf(pod), 1);
      continue;
    }
    evicted += 1;
    pod.phase = "pending";
    pod.since = state.now;
    pod.from = node.id;
    pod.node = null;
  }
  state.incidents += 1;
  log(`${node.name} NotReady: ${evicted} pod${evicted === 1 ? "" : "s"} evicted`, "err");
  schedule();
  changed(true);
  wake();
  return { node: node.name, evicted };
}

/** Kills a random ready node. */
export function chaos() {
  advance();
  const ready = state.nodes.filter((node) => node.state === "ready");
  if (!ready.length) return null;
  return killNode(ready[Math.floor(random() * ready.length)].id);
}

export function deletePod(name: string) {
  advance();
  const pod = state.pods.find((p) => p.name === name && p.phase !== "terminating");
  if (!pod) return null;
  terminate(pod);
  log(`pod/${pod.name} deleted: replacing it`, "warn");
  advance();
  changed();
  wake();
  return pod.name;
}

export function setTraffic(value: number) {
  advance();
  const next = Math.round(Math.min(TRAFFIC.max, Math.max(TRAFFIC.min, value)) / TRAFFIC.step) * TRAFFIC.step;
  if (next === state.target) return next;
  state.target = next;
  changed();
  wake();
  return next;
}

export const pipelineBusy = () => Boolean(state.pipeline?.stages.includes("running"));

/** Starts a pipeline for a new commit. Returns null while another run is still going. */
export function push() {
  advance();
  if (pipelineBusy()) return null;
  const roll = random();
  let failAt: number | null = null;
  let acc = 0;
  for (let i = 0; i < FAIL_CHANCE.length; i++) {
    acc += FAIL_CHANCE[i];
    if (roll < acc) {
      failAt = i;
      break;
    }
  }
  const commit = { sha: hex(7), message: MESSAGES[Math.floor(random() * MESSAGES.length)] };
  state.pipeline = { commit, stage: 0, stages: ["running", "idle", "idle", "idle"], since: state.now, failAt, reason: null, done: false, outcome: null };
  log(`git push: ${commit.sha} "${commit.message}"`, "muted");
  changed(true);
  wake();
  return commit;
}

export const pipelineFailed = () => {
  const p = state.pipeline;
  return Boolean(p && !p.done && p.stages[p.stage] === "failed");
};

/** Re-runs the failed stage. A crashing release gets another go at its readiness probe. */
export function retry() {
  advance();
  const p = state.pipeline;
  if (!p || !pipelineFailed()) return false;
  p.failAt = random() < 0.25 ? p.stage : null;
  p.reason = null;
  p.stages[p.stage] = "running";
  p.since = state.now;
  if (p.stage === 3) {
    if (p.failAt === null) state.bad.delete(state.version.web);
    for (const pod of state.pods.filter((pod) => pod.phase === "failing")) {
      pod.phase = "creating";
      pod.since = state.now;
    }
  }
  log(`retrying ${STAGES[p.stage]} for ${p.commit.sha}`, "info");
  changed(true);
  wake();
  return true;
}

/** Abandons a failed run. If it failed while deploying, web goes back to the last good version. */
export function rollback() {
  advance();
  const p = state.pipeline;
  if (!p || !pipelineFailed()) return false;
  if (p.stage === 3) {
    state.version.web = state.stable;
    log(`kubectl rollout undo deployment/web → v${state.stable}`, "warn");
  } else {
    log(`pipeline ${p.commit.sha} cancelled`, "muted");
  }
  p.done = true;
  p.outcome = "rolled back";
  changed(true);
  advance();
  wake();
  return true;
}

export function reset() {
  if (ticker) clearInterval(ticker);
  ticker = null;
  origin = null;
  state = createState();
  changed(true);
}

/* ── Reading ── */

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const getRev = () => rev;
export const getLayoutRev = () => layoutRev;
export const getState = (): Readonly<State> => state;

export function stats() {
  const s = state;
  const runningOf = (app: AppId) => s.pods.filter((pod) => pod.app === app && pod.phase === "running").length;
  const capacity = (["web", "api"] as const).reduce((sum, app) => sum + Math.min(s.traffic * SPLIT[app], runningOf(app) * REQS_PER_POD), 0);
  const total = s.served + s.dropped;
  return {
    running: s.pods.filter((pod) => pod.phase === "running").length,
    wanted: APPS.reduce((sum, app) => sum + s.desired[app], 0),
    pending: s.pods.filter((pod) => pod.phase === "pending").length,
    ready: s.nodes.filter((node) => node.state === "ready").length,
    nodes: s.nodes.length,
    traffic: s.traffic,
    target: s.target,
    /** Share of requests failing right now. */
    errorRate: s.traffic ? 1 - capacity / s.traffic : 0,
    availability: total ? s.served / total : 1,
    served: s.served,
    dropped: s.dropped,
    budgetLeft: Math.max(0, 1 - s.dropped / ERROR_BUDGET),
    deploys: s.deploys,
    incidents: s.incidents,
  };
}

export type Health = { label: string; tone: Tone };

export function health(): Health {
  const s = state;
  const st = stats();
  if (st.budgetLeft === 0) return { label: "SLO breached", tone: "err" };
  if (pipelineFailed()) return { label: s.pipeline!.stage === 3 ? "Rollout failed" : "Pipeline failed", tone: "err" };
  if (st.errorRate > 0.001) return { label: "Dropping requests", tone: "err" };
  if (s.nodes.some((node) => node.state !== "ready") || st.pending > 0) return { label: "Self-healing", tone: "warn" };
  if (pipelineBusy()) return { label: "Deploying", tone: "info" };
  return { label: "Healthy", tone: "ok" };
}

export const podsOn = (nodeId: number) => state.pods.filter((pod) => pod.node === nodeId && pod.phase !== "terminating");
export const nodeName = (id: number | null) => nodeById(id)?.name ?? "<none>";

export const podStatus: Record<PodPhase, string> = {
  pending: "Pending",
  creating: "ContainerCreating",
  running: "Running",
  failing: "CrashLoopBackOff",
  terminating: "Terminating",
};
export const nodeStatus: Record<NodeState, string> = { ready: "Ready", down: "NotReady", provisioning: "Provisioning" };

/** "1.5k", "2.4M" */
export function compact(value: number) {
  if (value >= 1e6) return `${(value / 1e6).toFixed(value >= 1e7 ? 0 : 1)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(value >= 1e4 ? 0 : 1)}k`;
  return String(Math.round(value));
}

/** Time since `from`, written the way kubectl does: 45s, 4m10s, 25m, 5h3m, 12d. */
export function age(from: number) {
  const seconds = Math.max(0, Math.floor(state.now - from));
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (seconds < 120) return `${seconds}s`;
  if (minutes < 10) return seconds % 60 ? `${minutes}m${seconds % 60}s` : `${minutes}m`;
  if (hours < 3) return `${minutes}m`;
  if (hours < 8) return minutes % 60 ? `${hours}h${minutes % 60}m` : `${hours}h`;
  if (hours < 48) return `${hours}h`;
  if (days < 8) return hours % 24 ? `${days}d${hours % 24}h` : `${days}d`;
  return `${days}d`;
}

/** "0:42" since the cluster started. */
export function clockLabel(at: number) {
  const seconds = Math.max(0, Math.floor(at));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

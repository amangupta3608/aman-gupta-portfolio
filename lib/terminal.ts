import { caseStudies, changelog, dailyDrivers, intro, principles, profile, projectPath, stack } from "@/data/portfolio";
import { buildInfo, since } from "@/lib/build-info";
import * as sim from "@/lib/cluster/sim";

export type Tone = "fg" | "muted" | "accent" | "ok" | "warn" | "err" | "info";
export type Segment = { text: string; tone?: Tone; href?: string };
export type Line = Segment[];

export type Effect =
  | { type: "clear" }
  | { type: "scroll"; target: string }
  | { type: "open"; href: string }
  | { type: "navigate"; href: string }
  | { type: "theme"; value: "light" | "dark" };

export type Result = { lines: Line[]; effect?: Effect };

const t = (text: string, tone: Tone = "fg"): Segment => ({ text, tone });
const line = (...segments: (Segment | string)[]): Line => segments.map((s) => (typeof s === "string" ? t(s) : s));
const blank: Line = [t("")];
const pad = (value: string, width: number) => value.padEnd(width, " ");

const files: Record<string, () => Line[]> = {
  "README.md": () => [
    line(t("# ", "muted"), t(`${profile.name} — ${profile.role}`, "accent")),
    blank,
    ...wrap(intro, 64).map((row) => line(row)),
    blank,
    line(t("## How I work", "muted")),
    ...principles.map((p) => line(t("- ", "accent"), t(p.title))),
  ],
  "skills.yaml": () => [
    line(t("production:", "accent")),
    ...stack.filter((s) => s.used === "production").map((s) => line(t("  - "), t(s.name.toLowerCase()), t(`  # ${s.note}`, "muted"))),
    line(t("projects:", "accent")),
    ...stack.filter((s) => s.used === "projects").map((s) => line(t("  - "), t(s.name.toLowerCase()))),
    line(t("toolkit:", "accent")),
    ...stack.filter((s) => s.used === "toolkit").map((s) => line(t("  - "), t(s.name.toLowerCase()))),
  ],
  "contact.txt": () => contactLines(),
};

function wrap(text: string, width: number) {
  const words = text.split(" ");
  const rows: string[] = [];
  let current = "";
  for (const word of words) {
    if ((current + " " + word).trim().length > width) {
      rows.push(current.trim());
      current = word;
    } else {
      current += " " + word;
    }
  }
  if (current.trim()) rows.push(current.trim());
  return rows;
}

function contactLines(): Line[] {
  return [
    line(t("email     ", "muted"), { text: profile.email, tone: "accent", href: `mailto:${profile.email}` }),
    line(t("github    ", "muted"), { text: profile.githubUrl.replace("https://", ""), tone: "info", href: profile.githubUrl }),
    line(t("linkedin  ", "muted"), { text: profile.linkedinUrl.replace("https://", ""), tone: "info", href: profile.linkedinUrl }),
  ];
}

type Command = { summary: string; run: (args: string[]) => Result; cluster?: boolean; usage?: string };

const watch = (): Line => line(t("↓ ", "muted"), { text: "watch it in the playground", tone: "info", href: "#playground" });
const podTone = { pending: "warn", creating: "info", running: "ok", failing: "err", terminating: "muted" } as const;
const nodeTone = { ready: "ok", down: "err", provisioning: "warn" } as const;
const deployment = (arg?: string) => ["deployment/web", "deploy/web", "web"].includes(arg ?? "");

/** "5k", "5000", "5,000" → 5000 */
function parseRate(value?: string) {
  if (!value) return null;
  const match = value.replace(/,/g, "").match(/^(\d+(?:\.\d+)?)(k)?$/i);
  return match ? Number(match[1]) * (match[2] ? 1000 : 1) : null;
}

const cluster: Record<string, Command> = {
  "kubectl get pods": {
    cluster: true,
    summary: "Pods running in the playground",
    run: (args) => {
      sim.advance();
      const { pods } = sim.getState();
      const wide = args.join(" ").replace(/\s/g, "") === "-owide";
      const order = { web: 0, api: 1, worker: 2 };
      const rows = [...pods].sort((a, b) => order[a.app] - order[b.app] || a.id - b.id);
      return {
        lines: [
          line(t(`${pad("NAME", 21)}${pad("READY", 7)}${pad("STATUS", 19)}${pad("RESTARTS", 10)}${wide ? pad("AGE", 8) + "NODE" : "AGE"}`, "muted")),
          ...rows.map((pod) =>
            line(
              t(pad(pod.name, 21)),
              t(pad(pod.phase === "running" ? "1/1" : "0/1", 7), pod.phase === "running" ? "fg" : "muted"),
              t(pad(sim.podStatus[pod.phase], 19), podTone[pod.phase]),
              t(pad(String(pod.phase === "failing" ? 1 + Math.floor((sim.getState().now - pod.since) / 2) : 0), 10), "muted"),
              t(wide ? pad(sim.age(pod.created), 8) : sim.age(pod.created), "muted"),
              ...(wide ? [t(sim.nodeName(pod.node), "muted")] : []),
            ),
          ),
        ],
      };
    },
  },
  "kubectl get nodes": {
    cluster: true,
    summary: "Nodes, and how full each one is",
    run: () => {
      sim.advance();
      const { nodes } = sim.getState();
      return {
        lines: [
          line(t(`${pad("NAME", 10)}${pad("STATUS", 14)}${pad("ROLES", 9)}${pad("AGE", 8)}PODS`, "muted")),
          ...[...nodes]
            .sort((a, b) => a.id - b.id)
            .map((node) =>
              line(
                t(pad(node.name, 10)),
                t(pad(sim.nodeStatus[node.state], 14), nodeTone[node.state]),
                t(pad(node.autoscaled ? "autoscale" : "<none>", 9), "muted"),
                t(pad(sim.age(node.created), 8), "muted"),
                t(`${sim.podsOn(node.id).length}/${sim.PODS_PER_NODE}`),
              ),
            ),
        ],
      };
    },
  },
  "kubectl get events": {
    cluster: true,
    summary: "What just happened",
    run: () => {
      sim.advance();
      const events = sim.getState().events.slice(-12);
      if (!events.length) return { lines: [line(t("No events yet. Try ", "muted"), t("chaos", "accent"))] };
      return {
        lines: [
          line(t(`${pad("AT", 7)}MESSAGE`, "muted")),
          ...events.map((event) => line(t(pad(sim.clockLabel(event.at), 7), "muted"), t(event.text, event.tone))),
        ],
      };
    },
  },
  "kubectl delete node": {
    cluster: true,
    usage: "kubectl delete node",
    summary: "Kill a node, e.g. kubectl delete node node-2",
    run: (args) => {
      const name = args[0];
      const nodes = sim.getState().nodes;
      if (!name) {
        return {
          lines: [
            line(t("usage: kubectl delete node <name>", "warn")),
            line(t("nodes: ", "muted"), t(nodes.filter((node) => node.state === "ready").map((node) => node.name).join("  "))),
          ],
        };
      }
      const node = nodes.find((n) => n.name === name);
      if (!node) return { lines: [line(t(`Error from server (NotFound): nodes "${name}" not found`, "err"))] };
      if (node.state !== "ready") return { lines: [line(t(`${name} is already ${sim.nodeStatus[node.state]}. Give it a second.`, "warn"))] };
      const result = sim.killNode(name)!;
      return {
        lines: [
          line(t(`node "${result.node}" deleted`, "ok")),
          line(t(`${result.evicted} pod${result.evicted === 1 ? "" : "s"} evicted. The scheduler is moving them; the node comes back by itself.`, "muted")),
          watch(),
        ],
      };
    },
  },
  "kubectl delete pod": {
    cluster: true,
    usage: "kubectl delete pod",
    summary: "Delete a pod and watch it come back",
    run: (args) => {
      const name = args[0];
      if (!name) return { lines: [line(t("usage: kubectl delete pod <name>   (names from ", "warn"), t("kubectl get pods", "accent"), t(")", "warn"))] };
      const deleted = sim.deletePod(name);
      if (!deleted) return { lines: [line(t(`Error from server (NotFound): pods "${name}" not found`, "err"))] };
      return { lines: [line(t(`pod "${deleted}" deleted`, "ok")), line(t("Its deployment is already starting a replacement.", "muted")), watch()] };
    },
  },
  "kubectl rollout status": {
    cluster: true,
    usage: "kubectl rollout status",
    summary: "How the latest deploy is going",
    run: (args) => {
      if (!deployment(args[0])) return { lines: [line(t("usage: kubectl rollout status deployment/web", "warn"))] };
      sim.advance();
      const s = sim.getState();
      const web = s.pods.filter((pod) => pod.app === "web" && pod.phase !== "terminating");
      const updated = web.filter((pod) => pod.version === s.version.web && pod.phase === "running").length;
      const p = s.pipeline;
      if (sim.pipelineFailed() && p?.stage === 3) {
        return {
          lines: [
            line(t(`error: deployment "web" exceeded its progress deadline: ${p.reason}`, "err")),
            line(t("Try ", "muted"), t("kubectl rollout undo deployment/web", "accent")),
          ],
        };
      }
      if (p && !p.done && p.stage === 3) {
        return { lines: [line(t(`Waiting for deployment "web" rollout to finish: ${updated} of ${s.desired.web} updated replicas are available...`, "info")), watch()] };
      }
      if (p && !p.done) return { lines: [line(t(`pipeline ${p.commit.sha} is at ${sim.STAGES[p.stage]}. The rollout starts after build.`, "muted"))] };
      return { lines: [line(t(`deployment "web" successfully rolled out (v${s.version.web})`, "ok"))] };
    },
  },
  "kubectl rollout undo": {
    cluster: true,
    usage: "kubectl rollout undo",
    summary: "Roll back a failed deploy",
    run: (args) => {
      if (!deployment(args[0])) return { lines: [line(t("usage: kubectl rollout undo deployment/web", "warn"))] };
      const p = sim.getState().pipeline;
      if (sim.pipelineFailed() && p?.stage === 3) {
        sim.rollback();
        return { lines: [line(t("deployment.apps/web rolled back", "ok"), t(` to v${sim.getState().version.web}`, "muted")), watch()] };
      }
      return {
        lines: [line(t(`deployment.apps/web skipped rollback (current template already matches revision ${sim.getState().version.web})`, "muted"))],
      };
    },
  },
  chaos: {
    cluster: true,
    summary: "Kill a random node",
    run: () => {
      const result = sim.chaos();
      if (!result) return { lines: [line(t("chaos monkey found nothing left to break. Give it a second.", "warn"))] };
      return {
        lines: [
          line(t("chaos monkey terminated ", "err"), t(result.node), t(` (${result.evicted} pod${result.evicted === 1 ? "" : "s"} evicted)`, "muted")),
          watch(),
        ],
      };
    },
  },
  "git push": {
    cluster: true,
    summary: "Ship a commit through the pipeline",
    run: () => {
      const before = sim.getState().pipeline?.commit.sha ?? "3f9c2d1";
      const commit = sim.push();
      if (!commit) return { lines: [line(t(" ! [rejected]        main -> main (a pipeline is already running)", "err"))] };
      return {
        lines: [
          line(t("Enumerating objects: 7, done.", "muted")),
          line(t(`To github.com:${profile.handle}/cluster.git`, "muted")),
          line(t(`   ${before}..${commit.sha}  main -> main`)),
          line(t("pipeline started: ", "ok"), t(commit.message, "muted")),
          watch(),
        ],
      };
    },
  },
  traffic: {
    cluster: true,
    usage: "traffic <req/s>",
    summary: "Set the load, e.g. traffic 5k",
    run: (args) => {
      sim.advance();
      const current = sim.stats();
      if (!args[0]) {
        return {
          lines: [
            line(t(`${sim.compact(current.traffic)} req/s`, "accent"), t(` (${(current.errorRate * 100).toFixed(1)}% failing). Set it with `, "muted"), t("traffic 5k", "fg")),
          ],
        };
      }
      const rate = parseRate(args[0]);
      if (rate === null) return { lines: [line(t("usage: traffic <req/s>, e.g. traffic 5k", "warn"))] };
      const set = sim.setTraffic(rate);
      return {
        lines: [
          line(t(`traffic → ${sim.compact(set)} req/s`, "ok"), t(rate !== set ? ` (range ${sim.compact(sim.TRAFFIC.min)}–${sim.compact(sim.TRAFFIC.max)})` : ". The autoscaler is on it.", "muted")),
          watch(),
        ],
      };
    },
  },
  kubectl: {
    summary: "",
    run: (args) => ({
      lines: [
        line(t(`error: unknown command "${args.join(" ")}" for "kubectl"`, "err")),
        line(t("Try ", "muted"), t("kubectl get pods", "accent"), t(", ", "muted"), t("kubectl get nodes", "accent"), t(" or ", "muted"), t("help", "accent")),
      ],
    }),
  },
  git: {
    summary: "",
    run: () => ({ lines: [line(t("On branch main. Your branch is up to date with 'origin/main'.")), line(t("nothing to commit, working tree clean", "muted"))] }),
  },
};

export const commands: Record<string, Command> = {
  help: {
    summary: "List available commands",
    run: () => ({
      lines: [
        line(t("Available commands", "muted")),
        ...Object.entries(commands)
          .filter(([name, command]) => !hidden.has(name) && !command.cluster)
          .map(([name, command]) => line(t(pad(name, 20), "accent"), t(command.summary, "muted"))),
        blank,
        line(t("The playground cluster ", "muted"), { text: "↓", tone: "info", href: "#playground" }),
        ...Object.entries(commands)
          .filter(([name, command]) => !hidden.has(name) && command.cluster)
          .map(([name, command]) => line(t(pad(command.usage ?? name, 24), "accent"), t(command.summary, "muted"))),
        blank,
        line(t("Tip: ", "muted"), t("Tab", "fg"), t(" completes, ", "muted"), t("↑ ↓", "fg"), t(" walk history.", "muted")),
      ],
    }),
  },
  whoami: {
    summary: "Who is this?",
    run: () => ({
      lines: [
        line(t(profile.name, "accent"), t(` — ${profile.role}`)),
        line(t(`${changelog[0].org} · ${changelog[0].context ?? ""}`.replace(/ · $/, ""), "muted")),
      ],
    }),
  },
  neofetch: {
    summary: "System information",
    run: () => {
      const art = ["  ▄▀▀▀▀▀▄  ", " █  a g  █ ", " █   ▀   █ ", "  ▀▄▄▄▄▄▀  ", "           ", "           ", "           ", "           ", "           "];
      const info: Line[] = [
        line(t(`${profile.handle}@portfolio`, "accent")),
        line(t("-----------------", "muted")),
        line(t("Role      ", "muted"), t(profile.role)),
        line(t("Uptime    ", "muted"), t(`${since(profile.careerStart)} in DevOps`)),
        line(t("Location  ", "muted"), t(profile.location)),
        line(t("Stack     ", "muted"), t(dailyDrivers.slice(0, 3).join(" · "))),
        line(t("Cloud     ", "muted"), t("AWS · EC2 S3 IAM RDS")),
        line(t("Build     ", "muted"), t(`${buildInfo.shortSha} · next ${buildInfo.nextVersion}`)),
        line(t("Shell     ", "muted"), t("portfolio-sh 2.0")),
      ];
      return { lines: info.map((row, index) => [t(art[index] ?? "", "accent"), ...row]) };
    },
  },
  ls: {
    summary: "List files",
    run: (args) => {
      if (args[0]?.replace(/\/$/, "") === "projects") return commands.projects.run([]);
      return {
        lines: [
          line(
            t("README.md  ", "fg"),
            t("skills.yaml  ", "fg"),
            t("contact.txt  ", "fg"),
            t("resume.pdf  ", "ok"),
            t("projects/", "info"),
          ),
        ],
      };
    },
  },
  cat: {
    summary: "Print a file, e.g. cat README.md",
    run: (args) => {
      const name = args[0];
      if (!name) return { lines: [line(t("usage: cat <file>", "warn"))] };
      if (name.toLowerCase() === "resume.pdf") return { lines: [line(t("resume.pdf is binary. Try ", "muted"), t("resume", "accent"))] };
      const key = Object.keys(files).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
      const file = key ? files[key] : undefined;
      if (!file) return { lines: [line(t(`cat: ${name}: No such file or directory`, "err"))] };
      return { lines: file() };
    },
  },
  "git log": {
    summary: "Career history, newest first",
    run: () => ({
      lines: changelog.flatMap((entry, index) => [
        line(t(`commit ${entry.version}`, "warn"), index === 0 ? t(" (HEAD -> main)", "info") : t("")),
        line(t("Date:   ", "muted"), t(entry.period)),
        blank,
        line(t("    "), t(entry.title), t(` @ ${entry.org}`, "accent")),
        ...(entry.context ? [line(t(`    ${entry.context} · ${entry.location}`, "muted"))] : []),
        ...entry.changes.map((change) => line(t(`    ${pad(change.type + ":", 6)}`, "ok"), t(change.short ?? change.text))),
        ...(entry.kind === "education" ? [line(t(`    ${entry.tags.join(" · ")}`, "muted"))] : []),
        blank,
      ]),
    }),
  },
  projects: {
    summary: "List projects",
    run: () => ({
      lines: [
        ...caseStudies.map((study) =>
          line(t(pad(study.slug, 14), "accent"), t(pad(study.title, 20)), t(study.stack.slice(0, 3).join(", "), "muted")),
        ),
        blank,
        line(t("Run ", "muted"), t("open <name>", "fg"), t(" to read one.", "muted")),
      ],
    }),
  },
  open: {
    summary: "Open a project page",
    run: (args) => {
      const name = args[0];
      const study = caseStudies.find((item) => item.slug === name);
      if (!study) return { lines: [line(t(`open: unknown project '${name ?? ""}'. Try `, "err"), t("projects", "accent"))] };
      return { lines: [line(t(`→ ${projectPath(study.slug)}`, "ok"))], effect: { type: "navigate", href: projectPath(study.slug) } };
    },
  },
  "kubectl get skills": {
    summary: "Toolchain, with where each tool was used",
    run: () => {
      const status = { production: "Running", projects: "Ready", toolkit: "Available" } as const;
      return {
        lines: [
          line(t(`${pad("NAME", 20)}${pad("KIND", 14)}${pad("STATUS", 10)}CONTEXT`, "muted")),
          ...stack.map((item) =>
            line(
              t(pad(item.name.toLowerCase().replace(/ & /g, "-").replace(/ /g, "-"), 20)),
              t(pad(item.kind, 14), "muted"),
              t(pad(status[item.used], 10), item.used === "production" ? "ok" : item.used === "projects" ? "info" : "muted"),
              t(item.used, "muted"),
            ),
          ),
        ],
      };
    },
  },
  "terraform plan": {
    summary: "Preview the change of hiring me",
    run: () => ({
      lines: [
        line(t("Terraform will perform the following actions:", "fg")),
        blank,
        line(t('  # team.engineers["aman"]', "fg"), t(" will be created", "muted")),
        line(t("  + ", "ok"), t('resource "engineer" "aman" {')),
        line(t("      + ", "ok"), t('role      = "'), t(profile.role, "accent"), t('"')),
        line(t("      + ", "ok"), t("stack     = ["), t(dailyDrivers.slice(0, 3).map((d) => `"${d.toLowerCase()}"`).join(", "), "accent"), t("]")),
        line(t("      + ", "ok"), t('cloud     = "'), t("aws", "accent"), t('"')),
        line(t("      + ", "ok"), t('location  = "'), t(profile.location, "accent"), t('"')),
        line(t("      + ", "ok"), t("start     = "), t("(known after apply)", "muted")),
        line(t("    }")),
        blank,
        line(t("Plan: ", "fg"), t("1 to add", "ok"), t(", 0 to change, 0 to destroy.")),
        line(t("Run ", "muted"), t("terraform apply", "accent"), t(" to get in touch.", "muted")),
      ],
    }),
  },
  "terraform apply": {
    summary: "Get in touch",
    run: () => ({
      lines: [
        line(t('engineer.aman: Creating...', "fg")),
        line(t("engineer.aman: Creation complete ", "ok"), t("→ opening contact", "muted")),
      ],
      effect: { type: "scroll", target: "#contact" },
    }),
  },
  uptime: {
    summary: "Time in production DevOps",
    run: () => ({
      lines: [line(t(`up ${since(profile.careerStart)}`, "ok"), t(` since ${profile.careerStart.slice(0, 7)} · load average: steady`, "muted"))],
    }),
  },
  contact: {
    summary: "Ways to reach me",
    run: () => ({ lines: contactLines() }),
  },
  resume: {
    summary: "Open my resume (PDF)",
    run: () => ({ lines: [line(t(`→ ${profile.resumeUrl}`, "ok"))], effect: { type: "open", href: profile.resumeUrl } }),
  },
  theme: {
    summary: "theme light | dark",
    run: (args) => {
      const value = args[0];
      if (value !== "light" && value !== "dark") return { lines: [line(t("usage: theme light | dark", "warn"))] };
      return { lines: [line(t(`theme set to ${value}`, "ok"))], effect: { type: "theme", value } };
    },
  },
  clear: { summary: "Clear the screen", run: () => ({ lines: [], effect: { type: "clear" } }) },

  ...cluster,

  // Hidden extras
  pwd: { summary: "", run: () => ({ lines: [line(t(`/home/${profile.handle}`))] }) },
  date: { summary: "", run: () => ({ lines: [line(t(new Date().toString()))] }) },
  echo: { summary: "", run: (args) => ({ lines: [line(t(args.join(" ")))] }) },
  exit: { summary: "", run: () => ({ lines: [line(t("There is no exit. Only rollbacks.", "muted"))] }) },
  sudo: {
    summary: "",
    run: (args) =>
      args.join(" ") === "hire aman" || args[0] === "hire-aman"
        ? {
            lines: [line(t("[sudo] password for recruiter: ", "muted"), t("********")), line(t("Access granted. Opening contact…", "ok"))],
            effect: { type: "scroll", target: "#contact" },
          }
        : { lines: [line(t("recruiter is not in the sudoers file. This incident will be reported.", "err"))] },
  },
  rm: { summary: "", run: () => ({ lines: [line(t("rm: refusing to remove production. Nice try.", "err"))] }) },
};

const hidden = new Set(["pwd", "date", "echo", "exit", "sudo", "rm", "terraform apply", "kubectl", "git"]);

const aliases: Record<string, string> = {
  about: "cat README.md",
  experience: "git log",
  skills: "kubectl get skills",
  "kubectl get po": "kubectl get pods",
  "kubectl get no": "kubectl get nodes",
  "kubectl get ev": "kubectl get events",
  "k get pods": "kubectl get pods",
  "k get nodes": "kubectl get nodes",
  "ssh aman": "contact",
  cls: "clear",
  "?": "help",
};

/** Parse and run one input line. Multi-word commands ("git log") are matched before single-word ones. */
export function run(rawInput: string): Result {
  const input = rawInput.trim().replace(/\s+/g, " ");
  if (!input) return { lines: [] };

  const resolved = aliases[input.toLowerCase()] ?? input;
  const lower = resolved.toLowerCase();
  const name = Object.keys(commands)
    .filter((key) => lower === key || lower.startsWith(`${key} `))
    .sort((a, b) => b.length - a.length)[0];

  if (!name) {
    const first = lower.split(" ")[0];
    return {
      lines: [line(t(`command not found: ${first}`, "err")), line(t("Type ", "muted"), t("help", "accent"), t(" to see what's available.", "muted"))],
    };
  }

  const args = resolved.slice(name.length).trim().split(" ").filter(Boolean);
  return commands[name].run(args);
}

const completions = [
  ...Object.keys(commands).filter((name) => !hidden.has(name)),
  "kubectl get pods -o wide",
  "kubectl rollout status deployment/web",
  "kubectl rollout undo deployment/web",
  "cat README.md",
  "cat skills.yaml",
  "cat contact.txt",
  ...caseStudies.map((study) => `open ${study.slug}`),
  "open this-site",
  "theme light",
  "theme dark",
];

export function complete(partial: string) {
  const value = partial.toLowerCase();
  if (!value) return null;
  // Node and pod names come from the live cluster.
  const live = [
    ...sim.getState().nodes.map((node) => `kubectl delete node ${node.name}`),
    ...sim.getState().pods.map((pod) => `kubectl delete pod ${pod.name}`),
  ];
  const matches = [...completions, ...live].filter((candidate) => candidate.startsWith(value));
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];
  // Longest common prefix.
  let prefix = matches[0];
  for (const match of matches) {
    while (!match.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix.length > value.length ? prefix : null;
}

export const suggestions = ["help", "neofetch", "git log", "kubectl get skills", "terraform plan", "chaos"];

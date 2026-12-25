import { caseStudies, changelog, dailyDrivers, principles, profile, stack, summary } from "@/data/portfolio";
import { buildInfo, since } from "@/lib/build-info";

export type Tone = "fg" | "muted" | "accent" | "ok" | "warn" | "err" | "info";
export type Segment = { text: string; tone?: Tone; href?: string };
export type Line = Segment[];

export type Effect =
  | { type: "clear" }
  | { type: "scroll"; target: string }
  | { type: "open"; href: string }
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
    ...wrap(summary, 64).map((row) => line(row)),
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

export const commands: Record<string, { summary: string; run: (args: string[]) => Result }> = {
  help: {
    summary: "List available commands",
    run: () => ({
      lines: [
        line(t("Available commands", "muted")),
        ...Object.entries(commands)
          .filter(([name]) => !hidden.has(name))
          .map(([name, command]) => line(t(pad(name, 16), "accent"), t(command.summary, "muted"))),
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
        ...entry.changes.map((change) => line(t(`    ${pad(change.type + ":", 6)}`, "ok"), t(change.text))),
        ...(entry.kind === "education" ? [line(t(`    ${entry.tags.join(" · ")}`, "muted"))] : []),
        blank,
      ]),
    }),
  },
  projects: {
    summary: "List case studies",
    run: () => ({
      lines: [
        ...caseStudies.map((study) =>
          line(t(pad(study.slug, 14), "accent"), t(pad(study.title, 20)), t(study.stack.slice(0, 3).join(", "), "muted")),
        ),
        line(t(pad("this-site", 14), "accent"), t(pad("This website", 20)), t("Next.js, GitHub Actions, Docker", "muted")),
        blank,
        line(t("Run ", "muted"), t("open <name>", "fg"), t(" to jump to one.", "muted")),
      ],
    }),
  },
  open: {
    summary: "Jump to a case study",
    run: (args) => {
      const name = args[0];
      if (name === "this-site") return { lines: [line(t("→ How this site ships", "ok"))], effect: { type: "scroll", target: "#ships" } };
      const study = caseStudies.find((item) => item.slug === name);
      if (!study) return { lines: [line(t(`open: unknown project '${name ?? ""}'. Try `, "err"), t("projects", "accent"))] };
      return { lines: [line(t(`→ ${study.title}`, "ok"))], effect: { type: "scroll", target: `#${study.slug}` } };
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

const hidden = new Set(["pwd", "date", "echo", "exit", "sudo", "rm", "terraform apply"]);

const aliases: Record<string, string> = {
  about: "cat README.md",
  experience: "git log",
  skills: "kubectl get skills",
  "kubectl get pods": "kubectl get skills",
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

export const completions = [
  ...Object.keys(commands).filter((name) => !hidden.has(name)),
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
  const matches = completions.filter((candidate) => candidate.startsWith(value));
  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];
  // Longest common prefix.
  let prefix = matches[0];
  for (const match of matches) {
    while (!match.startsWith(prefix)) prefix = prefix.slice(0, -1);
  }
  return prefix.length > value.length ? prefix : null;
}

export const suggestions = ["help", "neofetch", "git log", "kubectl get skills", "terraform plan", "projects"];

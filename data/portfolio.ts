/**
 * Single source of truth for every word on the site, the terminal, the
 * command palette and the /resume page. Edit here, not in components.
 */

export const profile = {
  name: "Aman Gupta",
  handle: "aman",
  role: "DevOps & Cloud Engineer",
  title: "Software Engineer – DevOps & Cloud Engineering",
  location: "Delhi, India",
  email: "amangupta0213@gmail.com",
  githubUrl: "https://github.com/amangupta3608",
  linkedinUrl: "https://linkedin.com/in/amangupta0213",
  repoUrl: "https://github.com/amangupta3608/aman-gupta-portfolio",
  /** First day in a DevOps role. Drives the live "uptime" counters. */
  careerStart: "2025-06-01",
};

export const socialLinks = {
  github: profile.githubUrl,
  linkedin: profile.linkedinUrl,
  email: `mailto:${profile.email}`,
};

export const site = {
  url: "https://aman-gupta-portfolio.vercel.app",
  description:
    "Aman Gupta is a DevOps & Cloud Engineer building CI/CD pipelines, Terraform and Ansible automation, and Vault-backed secrets delivery on AWS.",
};

export const navItems = [
  { label: "README", href: "#readme", index: "01" },
  { label: "Changelog", href: "#changelog", index: "02" },
  { label: "Case studies", href: "#work", index: "03" },
  { label: "How it ships", href: "#ships", index: "04" },
  { label: "Stack", href: "#stack", index: "05" },
  { label: "Contact", href: "#contact", index: "06" },
];

export const summary =
  "Software Engineer with hands-on experience in CI/CD, infrastructure automation, secrets management, cloud environments, and production support. I work daily with Terraform, Ansible, HashiCorp Vault, AWS, and Git-based workflows — the plumbing that lets product teams ship without thinking about it.";

export const principles = [
  {
    title: "Automate the second time",
    body: "Do it by hand once to understand it. The second time, it becomes a pipeline step or a playbook.",
  },
  {
    title: "Secrets never live in Git",
    body: "Credentials are delivered at runtime from Vault, scoped to the workload that needs them.",
  },
  {
    title: "Infrastructure is reviewed like code",
    body: "Every environment change is a Terraform or Ansible diff that someone can read, question, and roll back.",
  },
  {
    title: "Predictable beats clever",
    body: "A good release is one nobody remembers. When production is on the line, the plain, well-worn path wins.",
  },
];

export const dailyDrivers = ["Terraform", "Ansible", "Vault", "AWS", "Linux", "Git", "Python", "Java"] as const;

export type ChangelogEntry = {
  version: string;
  kind: "role" | "education";
  title: string;
  org: string;
  context?: string;
  location: string;
  period: string;
  current?: boolean;
  tags: string[];
  changes: { type: "feat" | "ops" | "sec" | "fix"; text: string }[];
};

export const changelog: ChangelogEntry[] = [
  {
    version: "v2025.06",
    kind: "role",
    title: "Software Engineer – DevOps & Cloud Engineering",
    org: "Pratiti Technologies",
    context: "Client: Siemens Digital Solutions",
    location: "Pune, India",
    period: "06/2025 – Present",
    current: true,
    tags: ["CI/CD", "Terraform", "Ansible", "Vault", "AWS", "Git"],
    changes: [
      { type: "feat", text: "Automated CI/CD workflows for consistent builds, deployments, and releases across environments." },
      { type: "ops", text: "Provisioned and configured repeatable infrastructure with Terraform and Ansible." },
      { type: "sec", text: "Integrated HashiCorp Vault for secure secrets delivery across application and deployment workflows." },
      { type: "fix", text: "Supported AWS production environments through deployment troubleshooting, root cause analysis, and operational automation." },
    ],
  },
  {
    version: "v2020.11",
    kind: "education",
    title: "Bachelor of Technology",
    org: "Maharaja Agrasen Institute of Technology",
    location: "New Delhi, India",
    period: "11/2020 – 06/2024",
    tags: ["CGPA 8.215"],
    changes: [],
  },
];

export type ArchNode = {
  id: string;
  label: string;
  sub?: string;
  /** Grid column / row, 0-indexed. The diagram is a 4 x 3 grid. */
  col: number;
  row: number;
  tone?: "edge" | "core" | "data" | "ext";
};

export type ArchEdge = { from: string; to: string; label?: string; dashed?: boolean };

/** A labelled boundary drawn behind a block of grid cells (inclusive ranges). */
export type ArchGroup = { label: string; cols: [number, number]; rows: [number, number] };

export type CaseStudy = {
  slug: string;
  index: string;
  title: string;
  kicker: string;
  summary: string;
  stack: string[];
  architecture: { nodes: ArchNode[]; edges: ArchEdge[]; groups?: ArchGroup[] };
  decisions: { title: string; why: string; tradeoff: string }[];
  links: { label: string; href: string }[];
};

export const caseStudies: CaseStudy[] = [
  {
    slug: "task-forge",
    index: "CS-01",
    title: "Task Forge",
    kicker: "Microservices · Spring Boot",
    summary:
      "A microservices-based project management platform. Modular backend services talk over REST, with JWT authentication and role-based access control guarding every call.",
    stack: ["Java", "Spring Boot", "PostgreSQL", "JWT", "REST"],
    architecture: {
      nodes: [
        { id: "client", label: "Client", sub: "REST calls", col: 0, row: 1, tone: "edge" },
        { id: "auth", label: "Auth", sub: "JWT · RBAC", col: 1, row: 0, tone: "core" },
        { id: "svc", label: "Domain services", sub: "Spring Boot ×N", col: 2, row: 1, tone: "core" },
        { id: "cfg", label: "Env config", sub: "per environment", col: 1, row: 2, tone: "ext" },
        { id: "db", label: "PostgreSQL", sub: "relational store", col: 3, row: 1, tone: "data" },
      ],
      edges: [
        { from: "client", to: "auth", label: "token" },
        { from: "client", to: "svc", label: "Bearer JWT" },
        { from: "auth", to: "svc", label: "claims", dashed: true },
        { from: "cfg", to: "svc", dashed: true },
        { from: "svc", to: "db", label: "SQL" },
      ],
      groups: [{ label: "backend · per environment", cols: [1, 3], rows: [0, 2] }],
    },
    decisions: [
      {
        title: "Split by service boundary, not by layer",
        why: "Each service owns one area of the domain and its API, so it can be built and deployed on its own.",
        tradeoff: "More moving parts to run and observe than a single monolith.",
      },
      {
        title: "Stateless JWT + RBAC across services",
        why: "Any service can verify a request and check the caller's role without calling a central session store.",
        tradeoff: "Revoking a token early needs short expiries or a deny-list.",
      },
      {
        title: "Configuration comes from the environment",
        why: "The same artifact moves through every environment; only the config changes, following cloud-native practice.",
        tradeoff: "Config drift has to be managed outside the codebase.",
      },
    ],
    links: [{ label: "GitHub", href: profile.githubUrl }],
  },
  {
    slug: "local-rag",
    index: "CS-02",
    title: "Local RAG Chatbot",
    kicker: "Retrieval-augmented generation · Python",
    summary:
      "A fully local retrieval-augmented chatbot. FastAPI ties together document embeddings, a FAISS vector index, and an Ollama-hosted LLM, so no document ever leaves the machine.",
    stack: ["Python", "FastAPI", "FAISS", "Ollama"],
    architecture: {
      nodes: [
        { id: "docs", label: "Documents", sub: "source corpus", col: 0, row: 0, tone: "ext" },
        { id: "embed", label: "Embeddings", sub: "chunk + vectorise", col: 1, row: 0, tone: "core" },
        { id: "faiss", label: "FAISS", sub: "vector index", col: 2, row: 0, tone: "data" },
        { id: "user", label: "User", sub: "question", col: 0, row: 2, tone: "edge" },
        { id: "api", label: "FastAPI", sub: "orchestration", col: 1, row: 2, tone: "core" },
        { id: "llm", label: "Ollama", sub: "local LLM", col: 3, row: 2, tone: "core" },
      ],
      edges: [
        { from: "docs", to: "embed" },
        { from: "embed", to: "faiss" },
        { from: "user", to: "api", label: "query" },
        { from: "api", to: "faiss", label: "top-k", dashed: true },
        { from: "api", to: "llm", label: "prompt + context" },
      ],
      groups: [{ label: "localhost · nothing leaves the machine", cols: [1, 3], rows: [0, 2] }],
    },
    decisions: [
      {
        title: "Local-first inference with Ollama",
        why: "Documents and prompts stay on the host, and there's no per-token API bill.",
        tradeoff: "Model size and speed are capped by local hardware.",
      },
      {
        title: "FAISS as an in-process vector index",
        why: "Fast similarity search with no extra database server to deploy or operate.",
        tradeoff: "Persistence and scaling past one node are up to the app.",
      },
      {
        title: "FastAPI as the single seam",
        why: "Retrieval, embedding, and inference sit behind one typed API, and a documentation frontend comes free.",
        tradeoff: "One service carries every role, so heavy indexing jobs compete with live queries.",
      },
    ],
    links: [{ label: "GitHub", href: profile.githubUrl }],
  },
];

/** The real jobs in .github/workflows/ci.yml, in run order. Keep them in sync. */
export const shipStages = [
  { id: "checkout", name: "Checkout", cmd: "actions/checkout", detail: "Pull the exact commit that triggered the run." },
  { id: "install", name: "Install", cmd: "npm ci", detail: "Reproducible install from the lockfile, cached between runs." },
  { id: "lint", name: "Lint", cmd: "npm run lint", detail: "ESLint with the Next.js core-web-vitals rules." },
  { id: "typecheck", name: "Typecheck", cmd: "npm run typecheck", detail: "Strict TypeScript, no emit. A type error fails the run." },
  { id: "build", name: "Build", cmd: "npm run build", detail: "Production Next.js build. Pages are prerendered to static HTML." },
  { id: "lighthouse", name: "Lighthouse", cmd: "lhci autorun", detail: "Fails the run if performance, accessibility, best practices, or SEO drop below budget." },
  { id: "docker", name: "Container", cmd: "docker build · curl /api/health", detail: "Builds the standalone image and smoke-tests the health endpoint." },
  { id: "deploy", name: "Deploy", cmd: "vercel (git integration)", detail: "Merges to main go to production; every PR gets a preview URL." },
] as const;

export const lighthouseBudgets = [
  { label: "Performance", min: 95 },
  { label: "Accessibility", min: 100 },
  { label: "Best practices", min: 100 },
  { label: "SEO", min: 100 },
];

/** Mirrors next.config.ts. Shown in the "How it ships" section. */
export const securityHeaders = [
  "Content-Security-Policy",
  "Strict-Transport-Security",
  "X-Content-Type-Options",
  "X-Frame-Options",
  "Referrer-Policy",
  "Permissions-Policy",
  "Cross-Origin-Opener-Policy",
];

export type StackItem = {
  name: string;
  kind: string;
  /** Where it has been used: production work, a case study, or general toolkit. */
  used: "production" | "projects" | "toolkit";
  note: string;
};

export const stack: StackItem[] = [
  { name: "Terraform", kind: "IaC", used: "production", note: "Repeatable environment provisioning" },
  { name: "Ansible", kind: "Config mgmt", used: "production", note: "Service configuration, runtime consistency" },
  { name: "HashiCorp Vault", kind: "Secrets", used: "production", note: "Secrets delivery to apps and pipelines" },
  { name: "AWS", kind: "Cloud", used: "production", note: "EC2 · S3 · IAM · RDS" },
  { name: "CI/CD", kind: "Delivery", used: "production", note: "Build, test, and release automation" },
  { name: "Git", kind: "VCS", used: "production", note: "Git-based workflows and releases" },
  { name: "Linux", kind: "OS", used: "production", note: "Production debugging and operations" },
  { name: "Shell", kind: "Scripting", used: "production", note: "Glue for automation and runbooks" },
  { name: "Monitoring & logging", kind: "Observability", used: "production", note: "Incident triage and root-cause analysis" },
  { name: "Maven", kind: "Build", used: "toolkit", note: "Java build and packaging" },
  { name: "Python", kind: "Language", used: "projects", note: "FastAPI services, automation" },
  { name: "Java", kind: "Language", used: "projects", note: "Spring Boot microservices" },
  { name: "Spring Boot", kind: "Backend", used: "projects", note: "REST APIs, microservices" },
  { name: "FastAPI", kind: "Backend", used: "projects", note: "Typed Python APIs" },
  { name: "PostgreSQL", kind: "Database", used: "projects", note: "Relational storage" },
  { name: "MySQL", kind: "Database", used: "toolkit", note: "Relational storage" },
  { name: "MongoDB", kind: "Database", used: "toolkit", note: "Document storage" },
];

export const education = {
  school: "Maharaja Agrasen Institute of Technology, New Delhi, India",
  degree: "Bachelor of Technology",
  period: "11/2020 – 06/2024",
  cgpa: "8.215",
};

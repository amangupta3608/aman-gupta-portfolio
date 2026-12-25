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
  /** The resume PDF in public/. The Resume button, ⌘K and the terminal's `resume` all open it. */
  resumeUrl: "/Aman_Gupta_Resume.pdf",
  /** First day in a DevOps role. Drives the live "uptime" counters. */
  careerStart: "2025-06-01",
};

export const socialLinks = {
  github: profile.githubUrl,
  linkedin: profile.linkedinUrl,
  email: `mailto:${profile.email}`,
};

export const site = {
  url: "https://aman-gupta-portfolio.amangupta0213.workers.dev",
  description:
    "Aman Gupta, DevOps & Cloud Engineer: deployment and access-management automation with GitLab CI and AWS that cut a ~9-hour deployment cycle to 30–40 minutes.",
};

export const navItems = [
  { label: "README", href: "#readme", index: "01" },
  { label: "Changelog", href: "#changelog", index: "02" },
  { label: "Case studies", href: "#work", index: "03" },
  { label: "How it ships", href: "#ships", index: "04" },
  { label: "Stack", href: "#stack", index: "05" },
  { label: "Contact", href: "#contact", index: "06" },
];

/** Matches the Professional Summary in public/Aman_Gupta_Resume.pdf. Update both together. */
export const summary =
  "Software Engineer with 1.5 years of experience across Java backend development and DevOps/cloud engineering. Currently at Pratiti Technologies (client: Siemens Digital Solutions), building deployment and access-management automation that reduced a ~9-hour deployment cycle to 30–40 minutes. Hands-on with Java, Spring Boot, REST APIs and PostgreSQL, plus CI/CD automation with GitLab CI, Linux, AWS and production support. Interested in DevOps/cloud and Java/backend roles in Delhi NCR and remote.";

/** Real numbers from the current role, as on the resume. Shown in the README section. */
export const impact = {
  deploy: {
    label: "Deployment cycle",
    before: "~9 h",
    after: "30–40 min",
    note: "About 8.5 hours saved on configuration and access-management turnaround.",
  },
  stats: [
    { value: "40+", label: "Feature stories closed" },
    { value: "20+", label: "Defects resolved" },
  ],
};

/** The resume's Technical Skills, group for group. /resume renders these. */
export const skillGroups = [
  { label: "Languages", items: ["Java", "Python", "JavaScript", "Shell Scripting (Bash)", "SQL"] },
  { label: "Backend & APIs", items: ["Spring Boot", "REST APIs", "JSON", "Microservices", "JWT", "RBAC"] },
  { label: "Databases", items: ["PostgreSQL", "MySQL", "MongoDB"] },
  { label: "Deployment & Tools", items: ["Git", "Maven", "Linux", "CI/CD (GitLab CI)", "Terraform", "Ansible", "Docker", "Kubernetes"] },
  { label: "Cloud & Security", items: ["AWS (EC2, S3, IAM, RDS)", "HashiCorp Vault"] },
  { label: "Operations", items: ["Datadog", "Monitoring", "Logging", "Production Debugging", "L3 Support"] },
];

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

export const dailyDrivers = ["GitLab CI", "AWS", "Linux", "Datadog", "Terraform", "Ansible", "Vault", "Java", "Python"] as const;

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
  /** highlight: shown in bold, like the lead bullet on the resume. */
  changes: { type: "feat" | "ops" | "sec" | "fix"; text: string; highlight?: boolean }[];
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
    tags: ["GitLab CI", "AWS", "Linux", "Datadog", "Multi-tenant", "Production support"],
    // Same bullets, same order, as Work Experience on the resume PDF.
    changes: [
      {
        type: "feat",
        highlight: true,
        text: "Built an automation workflow that replaced a full deployment cycle (~9 hours) with a 30–40 minute operation, cutting configuration and access-management turnaround by about 8.5 hours.",
      },
      { type: "sec", text: "Automated user and service-account provisioning and access configuration through GitLab CI pipeline inputs, reducing manual effort and improving consistency across environments." },
      { type: "ops", text: "Deployed multiple tenants and enhanced deployment automation across Pre-Production, Testing and Production environments, including automatic generation of usage reports." },
      { type: "feat", text: "Closed 40+ feature stories and resolved 20+ defects, delivering automation and platform improvements end to end." },
      { type: "fix", text: "Troubleshot and resolved issues in live environments as part of production support, using logs, monitoring and Git history to find root causes." },
      { type: "ops", text: "Implemented Datadog dashboards tracking onboarded and active tenants, replacing manual status checks." },
      { type: "ops", text: "Integrated monitoring lifecycle management into teardown automation, preventing stale monitoring resources." },
      { type: "feat", text: "Developed automated test enumeration workflows for application integrations and monitoring lifecycle operations." },
      { type: "ops", text: "Configured environment-specific settings, synthetic test users and configuration options; improved deployment documentation with restart and shutdown procedures; maintained release branches." },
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
  /** Entry for /resume, as on the resume PDF. Studies without one stay off /resume. */
  resume?: { title: string; stack: string[]; points: string[] };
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
    resume: {
      title: "Task Forge – Microservices Application",
      stack: ["Java", "Spring Boot", "PostgreSQL", "JWT"],
      points: [
        "Designed a microservices-based project management platform with modular backend services communicating through REST APIs (JSON).",
        "Implemented JWT authentication and role-based access control (RBAC) across services.",
        "Designed the PostgreSQL schema and service boundaries for maintainability and independent deployment with environment-based configuration.",
      ],
    },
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
  { id: "deploy", name: "Deploy", cmd: "cloudflare workers builds", detail: "Every push to main is built and deployed to Cloudflare Workers, served from the edge." },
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
  { name: "GitLab CI", kind: "Delivery", used: "production", note: "Pipeline-driven deploys and access provisioning" },
  { name: "Git", kind: "VCS", used: "production", note: "Git-based workflows and releases" },
  { name: "Linux", kind: "OS", used: "production", note: "Production debugging and operations" },
  { name: "Shell", kind: "Scripting", used: "production", note: "Glue for automation and runbooks" },
  { name: "Datadog", kind: "Observability", used: "production", note: "Tenant dashboards, monitoring lifecycle" },
  { name: "Maven", kind: "Build", used: "toolkit", note: "Java build and packaging" },
  { name: "Docker", kind: "Containers", used: "toolkit", note: "Images and container workflows" },
  { name: "Kubernetes", kind: "Orchestration", used: "toolkit", note: "Container orchestration" },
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

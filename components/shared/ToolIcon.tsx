import { Activity, Boxes, KeyRound, Network, Workflow, type LucideIcon } from "lucide-react";
import { FaAws, FaJava } from "react-icons/fa";
import type { CSSProperties } from "react";
import type { IconType } from "react-icons";
import {
  SiAnsible,
  SiCloudflareworkers,
  SiLighthouse,
  SiResend,
  SiApachemaven,
  SiDatadog,
  SiDocker,
  SiFastapi,
  SiGit,
  SiGithubactions,
  SiGitlab,
  SiGnubash,
  SiKubernetes,
  SiLinux,
  SiMongodb,
  SiMysql,
  SiNextdotjs,
  SiOllama,
  SiPostgresql,
  SiPython,
  SiSpringboot,
  SiTerraform,
  SiVault,
  SiVercel,
} from "react-icons/si";

const icons: Record<string, IconType> = {
  terraform: SiTerraform,
  ansible: SiAnsible,
  vault: SiVault,
  "hashicorp vault": SiVault,
  aws: FaAws,
  linux: SiLinux,
  git: SiGit,
  python: SiPython,
  java: FaJava,
  "spring boot": SiSpringboot,
  postgresql: SiPostgresql,
  fastapi: SiFastapi,
  docker: SiDocker,
  kubernetes: SiKubernetes,
  "gitlab ci": SiGitlab,
  datadog: SiDatadog,
  "github actions": SiGithubactions,
  vercel: SiVercel,
  "next.js": SiNextdotjs,
  "cloudflare workers": SiCloudflareworkers,
  cloudflare: SiCloudflareworkers,
  lighthouse: SiLighthouse,
  resend: SiResend,
  ollama: SiOllama,
  shell: SiGnubash,
  maven: SiApachemaven,
  mysql: SiMysql,
  mongodb: SiMongodb,
};

const fallbacks: Record<string, LucideIcon> = {
  "ci/cd": Workflow,
  "monitoring & logging": Activity,
  jwt: KeyRound,
  rest: Network,
  faiss: Boxes,
};

/**
 * Official brand colours, used on hover. `light` / `dark` override the colour on one theme
 * where the brand colour is too pale (on the light theme) or too deep (on the dark theme) to see.
 */
const brands: Record<string, { color: string; light?: string; dark?: string }> = {
  "gitlab ci": { color: "#FC6D26" },
  aws: { color: "#FF9900" },
  linux: { color: "#FCC624", light: "#C99700" },
  datadog: { color: "#632CA6", dark: "#8A5CD1" },
  terraform: { color: "#844FBA" },
  ansible: { color: "#EE0000" },
  vault: { color: "#FFEC6E", light: "#B39B00" },
  java: { color: "#ED8B00" },
  python: { color: "#3776AB", dark: "#4B8BC8" },
  git: { color: "#F05032" },
  shell: { color: "#4EAA25" },
  maven: { color: "#C71A36", dark: "#E0475F" },
  docker: { color: "#2496ED" },
  kubernetes: { color: "#326CE5", dark: "#5A8AF0" },
  "spring boot": { color: "#6DB33F" },
  fastapi: { color: "#009688", dark: "#19B3A5" },
  postgresql: { color: "#4169E1", dark: "#6A8BEA" },
  mysql: { color: "#4479A1", dark: "#5B97C7" },
  mongodb: { color: "#47A248" },
};

/** CSS variables for a tool's brand colour: pair with `group-hover:text-(--brand-light) dark:group-hover:text-(--brand-dark)`. */
export function brandStyle(name: string): CSSProperties | undefined {
  const brand = brands[name.toLowerCase()];
  if (!brand) return undefined;
  return { "--brand-light": brand.light ?? brand.color, "--brand-dark": brand.dark ?? brand.color } as CSSProperties;
}

export function ToolIcon({ name, className }: { name: string; className?: string }) {
  const key = name.toLowerCase();
  const Icon = icons[key] ?? fallbacks[key];
  return Icon ? <Icon aria-hidden className={className} /> : null;
}

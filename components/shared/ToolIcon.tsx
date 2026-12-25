import { Activity, Boxes, KeyRound, Network, Workflow, type LucideIcon } from "lucide-react";
import { FaAws, FaJava } from "react-icons/fa";
import type { IconType } from "react-icons";
import {
  SiAnsible,
  SiApachemaven,
  SiDocker,
  SiFastapi,
  SiGit,
  SiGithubactions,
  SiGnubash,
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
  "github actions": SiGithubactions,
  vercel: SiVercel,
  "next.js": SiNextdotjs,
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

export function ToolIcon({ name, className }: { name: string; className?: string }) {
  const key = name.toLowerCase();
  const Icon = icons[key] ?? fallbacks[key];
  return Icon ? <Icon aria-hidden className={className} /> : null;
}

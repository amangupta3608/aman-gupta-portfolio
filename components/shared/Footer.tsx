import { FaGithub } from "react-icons/fa";

import { profile } from "@/data/portfolio";
import { buildInfo } from "@/lib/build-info";

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="shell flex flex-col gap-6 py-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[0.8125rem] text-fg">
            aman<span className="text-accent">.</span>gupta
          </p>
          <p className="mt-2 max-w-sm text-[0.8125rem] leading-relaxed text-muted">
            Built with Next.js {buildInfo.nextVersion}, gated by GitHub Actions, and served from the edge. No trackers, no cookies.
          </p>
        </div>
        <div className="flex flex-col gap-2 font-mono text-[0.6875rem] text-muted sm:items-end">
          <a href={profile.repoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-fg hover:text-accent">
            <FaGithub className="h-3.5 w-3.5" aria-hidden /> View source
          </a>
          <span>
            build {buildInfo.shortSha} · {buildInfo.branch} · © {new Date(buildInfo.builtAt).getFullYear()} {profile.name}
          </span>
        </div>
      </div>
    </footer>
  );
}

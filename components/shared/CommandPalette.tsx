"use client";

import { Command } from "cmdk";
import { ArrowRight, Copy, FileText, Hash, Moon, SquareTerminal, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { FaGithub, FaLinkedinIn } from "react-icons/fa";

import { useThemeSwitch } from "@/components/shared/ThemeToggle";
import { caseStudies, navItems, profile, projectPath } from "@/data/portfolio";

const OPEN_EVENT = "command-palette:open";

export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

type Action = { id: string; label: string; hint?: string; icon: React.ReactNode; run: () => void; keywords?: string[] };

export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const { resolvedTheme, switchTheme } = useThemeSwitch();
  const router = useRouter();

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  const close = (then: () => void) => () => {
    setOpen(false);
    window.setTimeout(then, 60);
  };

  // Scroll to a home-page section, or go to the home page first when it isn't on this page.
  const go = (selector: string) =>
    close(() => {
      const target = document.querySelector(selector);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      else router.push(`/${selector}`);
    });

  const groups: { heading: string; items: Action[] }[] = [
    {
      heading: "Sections",
      items: navItems.map((item) => ({
        id: item.href,
        label: item.label,
        hint: item.index,
        icon: <Hash className="h-4 w-4" />,
        run: go(item.href),
      })),
    },
    {
      heading: "Projects",
      items: caseStudies.map((study) => ({
        id: study.slug,
        label: study.title,
        hint: study.index,
        icon: <ArrowRight className="h-4 w-4" />,
        run: close(() => router.push(projectPath(study.slug))),
        keywords: study.stack,
      })),
    },
    {
      heading: "Actions",
      items: [
        {
          id: "terminal",
          label: "Focus the terminal",
          icon: <SquareTerminal className="h-4 w-4" />,
          run: close(() => {
            const input = document.querySelector<HTMLInputElement>("#top input");
            if (!input) return router.push("/#top");
            document.querySelector("#top")?.scrollIntoView({ behavior: "smooth" });
            input.focus({ preventScroll: true });
          }),
          keywords: ["shell", "cli"],
        },
        { id: "resume", label: "Open resume (PDF)", icon: <FileText className="h-4 w-4" />, run: close(() => window.open(profile.resumeUrl, "_blank", "noopener")) },
        {
          id: "copy-email",
          label: "Copy email address",
          hint: profile.email,
          icon: <Copy className="h-4 w-4" />,
          run: close(() => void navigator.clipboard?.writeText(profile.email)),
        },
        {
          id: "theme",
          label: resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme",
          icon: resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
          run: close(() => switchTheme()),
        },
        { id: "github", label: "GitHub", icon: <FaGithub className="h-4 w-4" />, run: close(() => window.open(profile.githubUrl, "_blank", "noopener")) },
        { id: "linkedin", label: "LinkedIn", icon: <FaLinkedinIn className="h-4 w-4" />, run: close(() => window.open(profile.linkedinUrl, "_blank", "noopener")) },
        { id: "source", label: "View this site's source", icon: <FaGithub className="h-4 w-4" />, run: close(() => window.open(profile.repoUrl, "_blank", "noopener")) },
      ],
    },
  ];

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Command palette"
      overlayClassName="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm"
      contentClassName="fixed left-1/2 top-[14vh] z-[91] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-2xl border border-line-strong bg-bg shadow-[0_40px_120px_-30px_rgba(0,0,0,0.6)]"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <span className="font-mono text-sm text-accent">›</span>
        <Command.Input placeholder="Jump to a section, project, or action…" className="h-14 w-full bg-transparent text-[0.9375rem] text-fg outline-none placeholder:text-subtle" />
        <span className="kbd">esc</span>
      </div>
      <Command.List className="max-h-[min(60vh,26rem)] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-8 text-center text-sm text-muted">No match. Try &ldquo;terraform&rdquo; or &ldquo;contact&rdquo;.</Command.Empty>
        {groups.map((group) => (
          <Command.Group key={group.heading} heading={group.heading} className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:font-mono [&_[cmdk-group-heading]]:text-[0.6875rem] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-muted [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-3">
            {group.items.map((item) => (
              <Command.Item
                key={item.id}
                value={`${item.label} ${item.id}`}
                keywords={item.keywords}
                onSelect={item.run}
                className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-[0.875rem] text-fg data-[selected=true]:bg-surface-2"
              >
                <span className="text-muted">{item.icon}</span>
                <span className="flex-1 truncate">{item.label}</span>
                {item.hint ? <span className="truncate font-mono text-[0.6875rem] text-subtle">{item.hint}</span> : null}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
      <div className="flex items-center justify-between border-t border-line bg-raised px-4 py-2.5 font-mono text-[0.6875rem] text-muted">
        <span className="flex items-center gap-2">
          <span className="kbd">↑</span>
          <span className="kbd">↓</span> navigate <span className="kbd">↵</span> select
        </span>
        <span>
          <span className="kbd">⌘K</span> toggle
        </span>
      </div>
    </Command.Dialog>
  );
}

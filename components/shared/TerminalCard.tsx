"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";

const commands = [
  {
    prompt: "$ terraform apply",
    output: ["Initializing provider plugins...", "Plan ready: 8 resources to change", "Apply complete"],
  },
  {
    prompt: "$ vault kv get secret/app",
    output: ["Key: secret/app", "status: active", "db.password: [hidden]"],
  },
  {
    prompt: "$ ansible-playbook deploy.yml",
    output: ["PLAY [deploy]", "TASK [configure services]", "ok=12  changed=2"],
  },
];

export function TerminalCard() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [activeIndex, setActiveIndex] = useState(0);
  const active = commands[activeIndex];

  return (
    <motion.div
      className="glass-card relative overflow-hidden rounded-lg p-4 sm:p-5"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <div className="mb-5 flex items-center justify-between border-b border-line pb-4">
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="h-2.5 w-2.5 rounded-full bg-brass-300/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-brass-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-sage-500/80" />
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Command samples</span>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" aria-label="Choose a command sample">
        {commands.map((command, index) => (
          <button
            key={command.prompt}
            type="button"
            aria-pressed={activeIndex === index}
            onClick={() => setActiveIndex(index)}
            className={`rounded-full border px-3 py-1.5 font-mono text-[10px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              activeIndex === index
                ? "border-accent/35 bg-accent/10 text-accent"
                : "border-line text-muted hover:border-accent/35 hover:text-ink"
            }`}
          >
            {command.prompt.replace("$ ", "")}
          </button>
        ))}
      </div>

      <div className="min-w-0 overflow-hidden rounded-md border border-white/[0.1] bg-pine-950 p-4 font-mono text-xs leading-6 text-slate-300 sm:p-5">
        <div className="mb-3 text-slate-500">$ whoami</div>
        <div className="mb-5 break-words text-slate-300">aman.gupta <span className="text-slate-600">/</span> devops-cloud</div>
        <div className="mb-2 break-all text-accent-soft">{active.prompt}</div>
        <div aria-live="polite" aria-atomic="true">
          {active.output.map((line, index) => (
            <div key={line} className={`break-words ${index === active.output.length - 1 ? "text-accent-soft" : "text-slate-400"}`}>
              <span className="mr-2 text-slate-600">›</span>{line}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

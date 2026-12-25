"use client";

import * as React from "react";

import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ToolIcon } from "@/components/shared/ToolIcon";
import { stack, type StackItem } from "@/data/portfolio";
import { cn } from "@/lib/utils";

const filters = [
  { id: "all", label: "All" },
  { id: "production", label: "In production" },
  { id: "projects", label: "In projects" },
  { id: "toolkit", label: "Toolkit" },
] as const;

type Filter = (typeof filters)[number]["id"];

const status: Record<StackItem["used"], { label: string; className: string }> = {
  production: { label: "Running", className: "text-ok border-ok/30 bg-ok/[0.07]" },
  projects: { label: "Ready", className: "text-accent border-accent/30 bg-accent/[0.07]" },
  toolkit: { label: "Available", className: "text-muted border-line-strong bg-surface-2" },
};

const iconName = (name: string) => (name === "HashiCorp Vault" ? "vault" : name);

export function Stack() {
  const [filter, setFilter] = React.useState<Filter>("all");
  const rows = filter === "all" ? stack : stack.filter((item) => item.used === filter);
  const count = (id: Filter) => (id === "all" ? stack.length : stack.filter((item) => item.used === id).length);

  return (
    <section id="stack" className="shell scroll-mt-24 py-24 sm:py-32">
      <SectionHeader
        index="04"
        label="STACK"
        title={
          <>
            <span className="font-mono text-[0.62em] tracking-[-0.03em]">kubectl get tools</span>{" "}
            <span className="serif text-accent">-o wide</span>
          </>
        }
        aside="Listed by where each tool has actually been used, not by how confident I feel about it. Running means it's in production work today."
      />

      <Reveal>
        <div role="group" aria-label="Filter tools" className="mb-6 flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              data-cursor-label="filter"
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[13px] transition-colors",
                filter === item.id ? "border-fg bg-fg text-bg" : "border-line text-muted hover:border-line-strong hover:text-fg",
              )}
            >
              {item.label}
              <span className={cn("font-mono text-[11px]", filter === item.id ? "text-bg/70" : "text-subtle")}>{count(item.id)}</span>
            </button>
          ))}
        </div>

        <div data-spotlight className="overflow-hidden rounded-xl border border-line">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Tools, their category, and where they have been used</caption>
            <thead className="bg-raised">
              <tr className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                <th scope="col" className="px-4 py-3 font-normal sm:px-6">Name</th>
                <th scope="col" className="hidden px-4 py-3 font-normal md:table-cell">Kind</th>
                <th scope="col" className="px-4 py-3 font-normal">Status</th>
                <th scope="col" className="hidden px-4 py-3 font-normal lg:table-cell">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((item) => (
                <tr key={item.name} className="transition-colors hover:bg-raised">
                  <th scope="row" className="px-4 py-3.5 font-normal sm:px-6">
                    <span className="flex items-center gap-3 text-[15px] text-fg">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-surface">
                        <ToolIcon name={iconName(item.name)} className="h-3.5 w-3.5 text-fg/80" />
                      </span>
                      {item.name}
                    </span>
                  </th>
                  <td className="hidden px-4 py-3.5 font-mono text-[12px] text-muted md:table-cell">{item.kind}</td>
                  <td className="px-4 py-3.5">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px]", status[item.used].className)}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
                      {status[item.used].label}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3.5 text-[14px] text-muted lg:table-cell">{item.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>
    </section>
  );
}

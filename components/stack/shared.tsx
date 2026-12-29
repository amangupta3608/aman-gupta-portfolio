import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { brandStyle, ToolIcon } from "@/components/shared/ToolIcon";
import { caseStudies, changelog, projectPath, stack, type StackItem } from "@/data/portfolio";
import { cn } from "@/lib/utils";

/** The icon and brand colour are keyed by the short name. */
export const iconName = (name: string) => (name === "HashiCorp Vault" ? "vault" : name);

const byNameMap = new Map(stack.map((item) => [item.name, item]));
export function byName(name: string): StackItem {
  const item = byNameMap.get(name);
  if (!item) throw new Error(`No stack item named ${name}`);
  return item;
}

const STATUS: Record<StackItem["used"], { label: string; hint: string }> = {
  production: { label: "Running", hint: "In production work today" },
  projects: { label: "Ready", hint: "Used in my projects" },
  toolkit: { label: "Available", hint: "In my toolkit" },
};

/** Status colours: a dot, and a pill with its label. */
export const TONES: Record<StackItem["used"], { dot: string; pill: string }> = {
  production: { dot: "bg-ok", pill: "border-ok/30 bg-ok/[0.07] text-ok" },
  projects: { dot: "bg-accent", pill: "border-accent/30 bg-accent/[0.07] text-accent" },
  toolkit: { dot: "bg-subtle", pill: "border-line-strong bg-surface-2 text-muted" },
};

/** An icon in its brand colour, in the shade that fits the theme. Needs `brandStyle` on an ancestor. */
export const BRAND_TEXT = "text-(--brand-light) dark:text-(--brand-dark)";

const job = changelog.find((entry) => entry.kind === "role" && entry.current);

/** Where a tool has really been used: the current job for production tools, and any case study that lists it. */
function usedIn(item: StackItem) {
  const places: { label: string; href: string }[] = [];
  if (item.used === "production" && job) {
    const client = job.context?.replace(/^Client:\s*/, "");
    places.push({ label: client ? `${job.org} · ${client}` : job.org, href: "#experience" });
  }
  for (const study of caseStudies) {
    if (study.stack.some((tool) => tool.toLowerCase() === item.name.toLowerCase())) {
      places.push({ label: study.title, href: projectPath(study.slug) });
    }
  }
  return places;
}

function StatusPill({ used }: { used: StackItem["used"] }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[0.6875rem]", TONES[used].pill)}>
      <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", TONES[used].dot)} />
      {STATUS[used].label}
    </span>
  );
}

/** The selected tool: what it is, its status, how it's been used, and where. */
export function StackDetail({ item, className }: { item: StackItem; className?: string }) {
  const places = usedIn(item);

  return (
    <div aria-live="polite" className={className}>
      <div className="flex items-center gap-4">
        <span style={brandStyle(iconName(item.name))} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface">
          <ToolIcon name={iconName(item.name)} className={cn("h-6 w-6", BRAND_TEXT)} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xl font-medium tracking-tight text-fg">{item.name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[0.6875rem] text-muted">
            {item.kind}
            <StatusPill used={item.used} />
          </p>
        </div>
      </div>

      <p className="mt-4 text-[0.9375rem] leading-relaxed text-fg">{item.note}</p>
      <p className="mt-1 text-[0.8125rem] text-muted">{STATUS[item.used].hint}.</p>

      {places.length > 0 && (
        <div className="mt-5">
          <p className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-muted">Used in</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {places.map((place) => (
              <li key={place.label}>
                <Link
                  href={place.href}
                  className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[0.8125rem] text-fg transition-colors hover:border-accent/60"
                >
                  {place.label}
                  <ArrowUpRight aria-hidden className="h-3.5 w-3.5 opacity-60" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** What the three statuses mean. */
export function StatusLegend({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-1.5 font-mono text-[0.6875rem] text-muted", className)}>
      {(Object.keys(STATUS) as StackItem["used"][]).map((used) => (
        <li key={used} className="flex items-center gap-1.5">
          <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", TONES[used].dot)} />
          <span className="text-fg">{STATUS[used].label}</span>
          {STATUS[used].hint.toLowerCase()}
        </li>
      ))}
    </ul>
  );
}

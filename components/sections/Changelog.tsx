import { GitCommitHorizontal, GraduationCap } from "lucide-react";

import { Reveal } from "@/components/shared/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { ShowMore } from "@/components/shared/ShowMore";
import { changelog, type ChangelogEntry } from "@/data/portfolio";
import { cn } from "@/lib/utils";

const typeStyle: Record<ChangelogEntry["changes"][number]["type"], string> = {
  feat: "text-ok border-ok/30 bg-ok/[0.07]",
  ops: "text-accent border-accent/30 bg-accent/[0.07]",
  sec: "text-warn border-warn/30 bg-warn/[0.07]",
  fix: "text-fg border-line-strong bg-surface-2",
};

export function Changelog() {
  return (
    <section id="experience" className="scroll-mt-24 border-t border-line bg-raised/50 py-16 sm:py-20">
      <div className="shell">
        <SectionHeader
          index="02"
          label="WORK EXPERIENCE"
          title={
            <>
              Release notes <span className="serif text-accent">for a career.</span>
            </>
          }
          aside="Newest first, written the way I'd write a release: what changed, and which kind of change it was."
        />

        <ol className="relative">
          <span aria-hidden className="absolute bottom-0 left-[0.4375rem] top-2 w-px bg-gradient-to-b from-accent via-line-strong to-transparent lg:left-[calc(25%+7px)]" />
          {changelog.map((entry, index) => (
            <Reveal as="li" key={entry.version} delay={index * 0.08} className="relative grid gap-4 pb-14 pl-8 last:pb-0 lg:grid-cols-4 lg:gap-10 lg:pl-0">
              <div className="lg:pr-10 lg:text-right">
                <p className="font-mono text-sm text-fg">{entry.version}</p>
                <p className="mt-1 font-mono text-xs text-muted">{entry.period}</p>
                {entry.current ? (
                  <span className="mt-3 inline-flex items-center gap-2 rounded-full border border-ok/30 bg-ok/[0.07] px-2.5 py-1 font-mono text-[0.625rem] uppercase tracking-[0.12em] text-ok">
                    <span className="live-dot h-1.5 w-1.5" aria-hidden /> HEAD
                  </span>
                ) : null}
              </div>

              <span
                aria-hidden
                className={cn(
                  "absolute left-0 top-1 flex h-[0.9375rem] w-[0.9375rem] items-center justify-center rounded-full border-2 bg-bg lg:left-[25%]",
                  entry.current ? "border-accent" : "border-line-strong",
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", entry.current ? "bg-accent" : "bg-subtle")} />
              </span>

              <div className="lg:col-span-3 lg:pl-8">
                <div className="flex items-start gap-3">
                  {entry.kind === "education" ? (
                    <GraduationCap className="mt-1 h-5 w-5 shrink-0 text-muted" aria-hidden />
                  ) : (
                    <GitCommitHorizontal className="mt-1 h-5 w-5 shrink-0 text-accent" aria-hidden />
                  )}
                  <div>
                    <h3 className="text-2xl font-medium leading-tight tracking-tight text-fg sm:text-[1.75rem]">{entry.title}</h3>
                    <p className="mt-2 text-[0.9375rem] text-muted">
                      <span className="text-fg">{entry.org}</span>
                      {entry.context ? <> · {entry.context}</> : null} · {entry.location}
                    </p>
                  </div>
                </div>

                <Changes changes={entry.changes} />

                <ul className="mt-6 flex flex-wrap gap-2">
                  {entry.tags.map((tag) => (
                    <li key={tag} className="chip">
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

type Change = ChangelogEntry["changes"][number];

/** Featured changes first; the rest open under them, with the toggle after the last one. */
function Changes({ changes }: { changes: Change[] }) {
  if (changes.length === 0) return null;
  const hasFeatured = changes.some((change) => change.featured);
  const shown = hasFeatured ? changes.filter((change) => change.featured) : changes;
  const more = hasFeatured ? changes.filter((change) => !change.featured) : [];

  return (
    <div className="mt-7">
      <ChangeList changes={shown} />
      {more.length > 0 ? (
        <ShowMore total={changes.length}>
          <ChangeList changes={more} className="mt-3" />
        </ShowMore>
      ) : null}
    </div>
  );
}

function ChangeList({ changes, className }: { changes: Change[]; className?: string }) {
  return (
    <ul className={cn("space-y-3", className)}>
      {changes.map((change) => (
        <li key={change.text} className="grid grid-cols-[3.25rem_1fr] items-baseline gap-3">
          <span className={cn("rounded border px-1.5 py-0.5 text-center font-mono text-[0.625rem] uppercase", typeStyle[change.type])}>
            {change.type}
          </span>
          <span className={cn("text-[0.9375rem] leading-relaxed", change.highlight ? "font-medium text-fg" : "text-fg/90")}>
            {change.short ?? change.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

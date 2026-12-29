import type { ReactNode } from "react";

import { Reveal } from "@/components/shared/Reveal";
import { cn } from "@/lib/utils";

export function SectionHeader({
  index,
  label,
  title,
  aside,
  className,
}: {
  index: string;
  label: string;
  title: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <Reveal className={cn("mb-10 grid gap-6 sm:mb-12 lg:grid-cols-12 lg:items-end", className)}>
      <div className="lg:col-span-8">
        <p className="eyebrow flex items-center gap-3">
          <span className="text-accent">{index}</span>
          <span aria-hidden className="h-px w-8 bg-line-strong" />
          {label}
        </p>
        <h2 className="section-title mt-5 max-w-[18ch]">{title}</h2>
      </div>
      {aside ? <div className="max-w-md text-[0.9375rem] leading-relaxed text-muted lg:col-span-4 lg:justify-self-end">{aside}</div> : null}
    </Reveal>
  );
}

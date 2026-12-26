"use client";

import { ChevronDown } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Extra items that open above their toggle, so the button always sits after the last item.
 * The items are in the HTML from the start, just hidden.
 */
export function ShowMore({ total, children }: { total: number; children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const id = React.useId();
  const buttonRef = React.useRef<HTMLButtonElement>(null);

  const toggle = () => {
    setOpen(!open);
    // Collapsing moves the button up; keep it in view so the reader stays where they were.
    if (open) requestAnimationFrame(() => buttonRef.current?.scrollIntoView({ block: "nearest" }));
  };

  return (
    <>
      <div id={id} hidden={!open}>
        {children}
      </div>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={toggle}
        className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-mono text-xs text-muted transition-colors hover:border-line-strong hover:text-fg"
      >
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} aria-hidden />
        {open ? "Show fewer" : `Show all ${total} changes`}
      </button>
    </>
  );
}

"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import * as React from "react";

import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { navItems } from "@/data/portfolio";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState("#top");

  React.useEffect(() => {
    const sections = document.querySelectorAll("section[id]");

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visible) {
          setActiveSection(`#${visible.target.id}`);
        }
      },
      { rootMargin: "-30% 0px -50% 0px", threshold: [0.2, 0.5, 0.8] },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <a href="#top" className="group flex shrink-0 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Aman Gupta, back to top">
          <span className="flex h-9 w-9 items-center justify-center border border-accent/35 bg-paper-alt font-mono text-xs font-semibold tracking-tight text-accent transition-colors group-hover:bg-paper">
            AG
          </span>
          <span>
            <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-ink">Aman Gupta</span>
            <span className="mt-0.5 hidden font-mono text-[9px] uppercase tracking-[0.16em] text-muted sm:block">Field notes / systems</span>
          </span>
        </a>

        <nav aria-label="Main navigation" className="hidden items-center gap-4 text-xs text-muted lg:flex xl:gap-6 xl:text-sm">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={activeSection === item.href ? "location" : undefined}
              className={`rounded-sm transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                activeSection === item.href ? "text-accent" : "text-muted"
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <a href="#contact" className="hidden items-center gap-2 rounded-full border border-accent/35 px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-accent hover:bg-paper-alt lg:inline-flex">
            Let&apos;s talk <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-accent/50 hover:text-accent lg:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-navigation" className="border-t border-line bg-background/95 px-4 pb-4 pt-3 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1 text-sm text-muted">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={activeSection === item.href ? "location" : undefined}
                className={activeSection === item.href ? "rounded-lg bg-paper-alt px-3 py-2.5 text-accent" : "rounded-lg px-3 py-2.5 text-muted transition-colors hover:bg-paper-alt hover:text-ink"}
              >
                {item.label}
              </a>
            ))}
            <a href="#contact" onClick={() => setMobileOpen(false)} className="mt-2 rounded-lg border border-accent/35 px-3 py-2.5 text-accent">
              Let&apos;s talk
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}

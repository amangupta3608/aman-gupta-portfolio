"use client";

import { ArrowUpRight, Command, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { openCommandPalette } from "@/components/shared/CommandPalette";
import { StatusBar } from "@/components/shared/StatusBar";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { navItems } from "@/data/portfolio";
import { cn } from "@/lib/utils";

function useActiveSection(ids: string[]) {
  const [active, setActive] = React.useState<string | null>(null);

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const element = document.querySelector(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

const sectionIds = navItems.map((item) => item.href);

export function Navbar() {
  const [open, setOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const active = useActiveSection(sectionIds);
  // Section links are in-page anchors on the home page and point back to it everywhere else.
  const onHome = usePathname() === "/";
  const toHome = (hash: string) => (onHome ? hash : `/${hash}`);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const frame = window.requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background-color,backdrop-filter,border-color] duration-300",
        scrolled || open ? "bg-bg/80 backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <StatusBar className="hidden sm:block" />
      <div className={cn("border-b transition-colors", scrolled || open ? "border-line" : "border-transparent")}>
        <div className="shell flex h-14 items-center justify-between gap-4">
          <NavLink href={onHome ? "#top" : "/"} className="group flex items-center gap-2.5">
            <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-md bg-fg font-mono text-[11px] font-semibold text-bg transition-colors group-hover:bg-accent group-hover:text-accent-fg">
              ag
            </span>
            <span className="font-mono text-[13px] text-fg">
              aman<span className="text-accent">.</span>gupta
              <span className="sr-only">{onHome ? ", back to top" : ", home"}</span>
            </span>
          </NavLink>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = active === item.href;
                return (
                  <li key={item.href}>
                    <NavLink
                      href={toHome(item.href)}
                      aria-current={isActive ? "location" : undefined}
                      className={cn(
                        "group inline-flex items-baseline gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] transition-colors xl:px-3",
                        isActive ? "bg-surface-2 text-fg" : "text-muted hover:text-fg",
                      )}
                    >
                      <span className={cn("hidden font-mono text-[10px] xl:inline", isActive ? "text-accent" : "text-subtle group-hover:text-accent")}>
                        {item.index}
                      </span>
                      {item.label}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openCommandPalette}
              className="hidden h-9 items-center gap-2 rounded-full border border-line pl-3 pr-2 text-[12px] text-muted transition-colors hover:border-line-strong hover:text-fg md:inline-flex"
              aria-keyshortcuts="Control+K Meta+K"
            >
              <Command className="h-3.5 w-3.5" aria-hidden />
              {/* The accessible name comes from this text, so it always matches what's visible. */}
              <span className="sr-only whitespace-nowrap xl:not-sr-only">Jump to</span>
              <span className="sr-only"> a section or action</span>
              <span aria-hidden className="kbd">⌘K</span>
            </button>
            <ThemeToggle />
            <NavLink
              href={toHome("#contact")}
              data-magnetic
              className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-fg px-4 text-[13px] font-medium text-bg transition-colors hover:bg-accent hover:text-accent-fg sm:inline-flex"
            >
              Hire me <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </NavLink>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-fg lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X className="h-4 w-4" aria-hidden /> : <Menu className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>
      </div>

      {open ? (
        <nav id="mobile-nav" aria-label="Mobile" className="border-b border-line bg-bg/95 backdrop-blur-xl lg:hidden">
          <ul className="shell grid gap-1 py-3">
            {navItems.map((item) => (
              <li key={item.href}>
                <NavLink
                  href={toHome(item.href)}
                  onClick={() => setOpen(false)}
                  className="flex items-baseline gap-3 rounded-lg px-3 py-3 text-base text-fg hover:bg-surface-2"
                >
                  <span className="font-mono text-xs text-accent">{item.index}</span>
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li className="mt-2 px-3">
              <NavLink
                href={toHome("#contact")}
                onClick={() => setOpen(false)}
                className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-fg text-sm font-medium text-bg"
              >
                Hire me <ArrowUpRight className="h-4 w-4" aria-hidden />
              </NavLink>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

/** In-page anchors (#section) on the home page; app navigation everywhere else, so moving between
 *  pages doesn't reload the document (which would replay the boot screen). */
function NavLink({ href, ...props }: React.ComponentProps<"a"> & { href: string }) {
  return href.startsWith("#") ? <a href={href} {...props} /> : <Link href={href} {...props} />;
}

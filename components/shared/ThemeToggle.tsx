"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";
import { flushSync } from "react-dom";

import { cn } from "@/lib/utils";

const noopSubscribe = () => () => undefined;

/** True after hydration, false during SSR. Avoids a setState-in-effect round trip. */
export function useMounted() {
  return React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Switch themes with a circular reveal from the click point, where View Transitions are supported. */
export function useThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();

  const switchTheme = React.useCallback(
    (origin?: { x: number; y: number }, next?: "light" | "dark") => {
      const target = next ?? (resolvedTheme === "dark" ? "light" : "dark");
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!document.startViewTransition || reduced) {
        setTheme(target);
        return;
      }

      const x = origin?.x ?? window.innerWidth - 40;
      const y = origin?.y ?? 40;
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

      const transition = document.startViewTransition(() => {
        flushSync(() => setTheme(target));
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 520, easing: "cubic-bezier(0.6, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
          );
        })
        .catch(() => undefined);
    },
    [resolvedTheme, setTheme],
  );

  return { resolvedTheme, switchTheme };
}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, switchTheme } = useThemeSwitch();
  const mounted = useMounted();
  const isDark = mounted ? resolvedTheme === "dark" : true;

  return (
    <button
      type="button"
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={(event) => switchTheme({ x: event.clientX, y: event.clientY })}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-line-strong hover:text-fg",
        className,
      )}
    >
      {isDark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
    </button>
  );
}

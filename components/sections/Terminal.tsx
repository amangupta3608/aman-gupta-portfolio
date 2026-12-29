"use client";

import { useRouter } from "next/navigation";
import * as React from "react";

import { useThemeSwitch } from "@/components/shared/ThemeToggle";
import { profile } from "@/data/portfolio";
import { complete, run, suggestions, type Line, type Result, type Tone } from "@/lib/terminal";
import { cn } from "@/lib/utils";

type Entry = { id: number; kind: "input"; text: string } | { id: number; kind: "output"; line: Line };

const toneClass: Record<Tone, string> = {
  fg: "text-console-fg",
  muted: "text-console-muted",
  accent: "text-console-accent",
  ok: "text-console-ok",
  warn: "text-console-warn",
  err: "text-red-400",
  info: "text-console-info",
};

const prompt = `${profile.handle}@portfolio:~$`;

let entryId = 0;
const nextId = () => ++entryId;

function Prompt() {
  return (
    <span aria-hidden className="select-none">
      <span className="text-console-ok">{profile.handle}@portfolio</span>
      <span className="text-console-muted">:</span>
      <span className="text-console-info">~</span>
      <span className="text-console-muted">$ </span>
    </span>
  );
}

export function Terminal() {
  const [entries, setEntries] = React.useState<Entry[]>([]);
  const [value, setValue] = React.useState("");
  const [history, setHistory] = React.useState<string[]>([]);
  const [cursor, setCursor] = React.useState<number | null>(null);
  const [focused, setFocused] = React.useState(false);
  const [busy, setBusy] = React.useState(true);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const { switchTheme } = useThemeSwitch();
  const router = useRouter();

  const applyEffect = React.useCallback(
    (effect: Result["effect"]) => {
      if (!effect) return;
      if (effect.type === "clear") setEntries([]);
      if (effect.type === "scroll") {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.setTimeout(
          () => document.querySelector(effect.target)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" }),
          350,
        );
      }
      if (effect.type === "open") window.open(effect.href, "_blank", "noopener,noreferrer");
      if (effect.type === "navigate") router.push(effect.href);
      if (effect.type === "theme") switchTheme(undefined, effect.value);
    },
    [router, switchTheme],
  );

  const execute = React.useCallback(
    (command: string) => {
      const result = run(command);
      setEntries((current) => [
        ...current,
        { id: nextId(), kind: "input", text: command },
        ...result.lines.map((line) => ({ id: nextId(), kind: "output" as const, line })),
      ]);
      applyEffect(result.effect);
      if (command.trim()) setHistory((current) => [...current.filter((item) => item !== command), command]);
    },
    [applyEffect],
  );

  /** Type a command out character by character, then run it. */
  const typeAndRun = React.useCallback(
    (command: string, onDone?: () => void) => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        execute(command);
        onDone?.();
        return () => undefined;
      }
      setBusy(true);
      let index = 0;
      const timer = window.setInterval(() => {
        index += 1;
        setValue(command.slice(0, index));
        if (index >= command.length) {
          window.clearInterval(timer);
          window.setTimeout(() => {
            setValue("");
            execute(command);
            setBusy(false);
            onDone?.();
          }, 160);
        }
      }, 42);
      return () => window.clearInterval(timer);
    },
    [execute],
  );

  // Boot sequence: a login banner, then neofetch types itself.
  React.useEffect(() => {
    const banner: Entry[] = [
      {
        id: nextId(),
        kind: "output",
        line: [
          { text: "Last login: ", tone: "muted" },
          { text: new Date().toUTCString().replace(" GMT", ""), tone: "muted" },
          { text: " on ttys001", tone: "muted" },
        ],
      },
    ];
    const start = window.setTimeout(() => setEntries(banner), 0);
    let cancelType: () => void = () => undefined;
    const boot = window.setTimeout(() => {
      cancelType = typeAndRun("neofetch", () => {
        setEntries((current) => [
          ...current,
          {
            id: nextId(),
            kind: "output",
            line: [
              { text: "Type ", tone: "muted" },
              { text: "help", tone: "accent" },
              { text: " or pick a command below.", tone: "muted" },
            ],
          },
        ]);
        setBusy(false);
      });
    }, 700);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(boot);
      cancelType();
    };
    // Boot runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the newest output in view inside the terminal, without moving the page.
  React.useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [entries, value]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (busy) return;
      execute(value);
      setValue("");
      setCursor(null);
    } else if (event.key === "Tab") {
      const completion = complete(value);
      if (completion) {
        event.preventDefault();
        setValue(completion);
      } else if (value) {
        event.preventDefault();
      }
    } else if (event.key === "ArrowUp") {
      if (history.length === 0) return;
      event.preventDefault();
      const next = cursor === null ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(next);
      setValue(history[next]);
    } else if (event.key === "ArrowDown") {
      if (cursor === null) return;
      event.preventDefault();
      const next = cursor + 1;
      if (next >= history.length) {
        setCursor(null);
        setValue("");
      } else {
        setCursor(next);
        setValue(history[next]);
      }
    } else if (event.key === "l" && event.ctrlKey) {
      event.preventDefault();
      setEntries([]);
    }
  };

  return (
    <div className="relative">
      <div aria-hidden className="absolute -inset-px rounded-[0.875rem] bg-gradient-to-b from-white/15 via-white/5 to-transparent" />
      <div data-cursor="caret" data-spotlight data-boot-target className="relative overflow-clip rounded-xl bg-console/90 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.65)] ring-1 ring-console-line backdrop-blur-md dark:bg-console/75">
        <div className="flex items-center justify-between border-b border-console-line bg-console-raised/85 px-4 py-2.5">
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          </div>
          <p className="font-mono text-[0.6875rem] text-console-muted">{prompt.replace("$", "")} — portfolio-sh</p>
          <span className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-console-muted">interactive</span>
        </div>

        <div
          ref={scrollRef}
          onClick={() => inputRef.current?.focus({ preventScroll: true })}
          className="console-dots h-[22rem] cursor-text overflow-y-auto overscroll-contain [scrollbar-color:rgba(255,255,255,0.14)_transparent] [scrollbar-width:thin] px-4 py-4 font-mono text-[0.75rem] leading-[1.7] sm:h-[25rem] sm:text-[0.78125rem]"
        >
          <div role="log" aria-live="polite" aria-label="Terminal output">
            {entries.map((entry) =>
              entry.kind === "input" ? (
                <div key={entry.id} className="whitespace-pre-wrap break-words text-console-fg">
                  <Prompt />
                  {entry.text}
                </div>
              ) : (
                <div key={entry.id} className="whitespace-pre">
                  {entry.line.map((segment, index) =>
                    segment.href ? (
                      <a
                        key={index}
                        href={segment.href}
                        // Links into the page (#playground) and mail stay in this tab.
                        target={/^(mailto:|#)/.test(segment.href) ? undefined : "_blank"}
                        rel={segment.href.startsWith("#") ? undefined : "noopener noreferrer"}
                        className={cn(toneClass[segment.tone ?? "fg"], "underline decoration-white/20 underline-offset-4 hover:decoration-current")}
                      >
                        {segment.text}
                      </a>
                    ) : (
                      <span key={index} className={toneClass[segment.tone ?? "fg"]}>
                        {segment.text}
                      </span>
                    ),
                  )}
                  {entry.line.every((segment) => segment.text === "") ? "\u00a0" : null}
                </div>
              ),
            )}
          </div>

          <div className="flex items-center text-console-fg">
            <Prompt />
            <span className="relative flex-1">
              <input
                ref={inputRef}
                value={value}
                onChange={(event) => {
                  setValue(event.target.value);
                  setCursor(null);
                }}
                onKeyDown={onKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                readOnly={busy}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                enterKeyHint="go"
                aria-label="Terminal command"
                className="w-full bg-transparent p-0 font-mono text-console-fg caret-[var(--console-accent)] outline-none focus-visible:outline-none"
              />
              {!focused ? (
                <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex items-center">
                  <span className="invisible whitespace-pre">{value}</span>
                  <span className="caret" />
                </span>
              ) : null}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-console-line bg-console-raised/85 px-3 py-2.5">
          <span className="mr-1 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-console-muted">Try</span>
          {suggestions.map((command) => (
            <button
              key={command}
              type="button"
              disabled={busy}
              onClick={() => typeAndRun(command)}
              data-cursor-label="run"
              className="rounded-md border border-console-line px-2 py-1 font-mono text-[0.6875rem] text-console-fg/85 transition-colors hover:border-console-accent/60 hover:text-console-accent disabled:opacity-40"
            >
              {command}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

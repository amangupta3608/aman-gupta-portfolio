/**
 * When the live 3D scenes may load. They wait for the boot screen to finish, for the visitor to
 * move the mouse, scroll or press a key, and then for an idle moment. Until then the still drawing
 * shows, so three.js never competes with the first paint or with a visitor who isn't there.
 */

let booted = false;
const waiting = new Set<() => void>();

/** Called by the boot screen once its curtain has lifted. */
export function markBooted() {
  booted = true;
  waiting.forEach((resolve) => resolve());
  waiting.clear();
}

/** Resolves when the boot screen is done, or after `timeout` ms on pages without one. */
export function whenBooted(timeout = 4000): Promise<void> {
  if (booted) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      window.clearTimeout(timer);
      waiting.delete(done);
      resolve();
    };
    const timer = window.setTimeout(done, timeout);
    waiting.add(done);
  });
}

let active = false;
const SIGNS = ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"] as const;

/** Resolves on the first sign that someone is using the page. Shared by every scene on it. */
export function whenActive(): Promise<void> {
  if (active) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      active = true;
      SIGNS.forEach((type) => window.removeEventListener(type, done, true));
      resolve();
    };
    SIGNS.forEach((type) => window.addEventListener(type, done, { capture: true, passive: true }));
  });
}

export function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(() => resolve(), { timeout: 1500 });
    else setTimeout(resolve, 200);
  });
}

/** A mouse or trackpad, motion allowed, no data saver, WebGL 2, and at least `minWidth` px. */
export function canRunLive(minWidth: number) {
  if (typeof window === "undefined" || !("WebGL2RenderingContext" in window)) return false;
  const query = `(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (min-width: ${minWidth}px)`;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return window.matchMedia(query).matches && !connection?.saveData;
}

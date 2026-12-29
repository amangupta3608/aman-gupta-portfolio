"use client";

import * as React from "react";

/**
 * Mouse-reactive effects: a custom cursor (an arrow whose tip sits exactly at the pointer, plus a trailing ring),
 * a glow that lights up the blueprint grid, spotlight borders on [data-spotlight] cards,
 * and [data-magnetic] buttons.
 *
 * The native pointer is hidden (html.has-custom-cursor) only while the custom one is on screen,
 * so it comes back whenever the custom cursor can't be seen: before the first move, after the
 * pointer leaves the window, and on touch.
 *
 * One pointer listener and one rAF loop drive all of it. The loop stops as soon as everything
 * has settled, so an idle page does no work. Touch screens and reduced-motion users get none of it.
 */

const QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
// In rem, to match .blueprint's background-size and half the .cursor-glow size. Read in px on resize.
const GRID_REM = 3.5;
const GLOW_RADIUS_REM = 20;
let GRID = 56;
let GLOW_RADIUS = 320;

const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const useCursorFxEnabled = () =>
  React.useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);

const mod = (value: number, by: number) => ((value % by) + by) % by;
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

type RingState = { state: "default" | "link" | "caret" | "text"; label: string };

const INTERACTIVE = 'a[href], button, [role="button"], summary, select, label:has(> input[type="radio"]), [data-cursor-label]';

function ringStateFor(target: Element | null): RingState {
  if (!target) return { state: "default", label: "" };
  const interactive = target.closest(INTERACTIVE);
  if (interactive && !interactive.matches(':disabled, [aria-disabled="true"]')) {
    const label = interactive.getAttribute("data-cursor-label") ?? (interactive.matches('a[target="_blank"]') ? "open ↗" : "");
    return { state: "link", label };
  }
  if (target.closest('[data-cursor="caret"]')) return { state: "caret", label: "" };
  if (target.closest('input, textarea, [contenteditable="true"]')) return { state: "text", label: "" };
  return { state: "default", label: "" };
}

type Magnet = { x: number; y: number; vx: number; vy: number; tx: number; ty: number };

export function CursorFX() {
  const enabled = useCursorFxEnabled();
  const glowRef = React.useRef<HTMLDivElement>(null);
  const ringRef = React.useRef<HTMLDivElement>(null);
  const arrowRef = React.useRef<HTMLDivElement>(null);
  const labelRef = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    const glow = glowRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;
    const arrow = arrowRef.current;
    if (!enabled || !glow || !ring || !label || !arrow) return;
    const root = document.documentElement;

    // Line the page's .blueprint grids up with the document so the glow's grid overlays them exactly.
    const blueprints = () => Array.from(document.querySelectorAll<HTMLElement>(".blueprint"));
    const alignBlueprints = () => {
      const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      GRID = GRID_REM * rem;
      GLOW_RADIUS = GLOW_RADIUS_REM * rem;
      for (const el of blueprints()) {
        const rect = el.getBoundingClientRect();
        el.style.backgroundPosition = `${-mod(rect.left + window.scrollX, GRID) - 1}px ${-mod(rect.top + window.scrollY, GRID) - 1}px`;
      }
    };
    alignBlueprints();
    const layoutObserver = new ResizeObserver(alignBlueprints);
    layoutObserver.observe(document.body);

    const pointer = { x: 0, y: 0, seen: false, target: null as Element | null };
    const ringPos = { x: 0, y: 0 };
    const glowPos = { x: 0, y: 0 };
    const magnets = new Map<HTMLElement, Magnet>();
    for (const el of document.querySelectorAll<HTMLElement>("[data-magnetic]")) {
      magnets.set(el, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
    }

    let currentState = "";
    let currentLabel = "";
    let spotlight: HTMLElement | null = null;
    let dirty = false; // pointer moved or page scrolled since the last frame
    let frame = 0;
    let lastTime = 0;

    const applyRingState = (next: RingState) => {
      if (next.state !== currentState) {
        ring.dataset.state = next.state;
        arrow.dataset.state = next.state;
        currentState = next.state;
      }
      if (next.label !== currentLabel) {
        label.textContent = next.label;
        if (next.label) ring.dataset.label = "";
        else delete ring.dataset.label;
        currentLabel = next.label;
      }
    };

    const show = (visible: boolean) => {
      if (visible) {
        ring.dataset.visible = "";
        arrow.dataset.visible = "";
        glow.dataset.visible = "";
        root.classList.add("has-custom-cursor");
      } else {
        delete ring.dataset.visible;
        delete arrow.dataset.visible;
        delete glow.dataset.visible;
        root.classList.remove("has-custom-cursor");
      }
    };

    const tick = (time: number) => {
      frame = 0;
      const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = time;

      // Reads first (layout), then writes, so nothing forces a synchronous reflow.
      let spotRect: DOMRect | null = null;
      let nextSpot: HTMLElement | null = spotlight;
      if (dirty) {
        nextSpot = (pointer.target?.closest("[data-spotlight]") as HTMLElement | null) ?? null;
        spotRect = nextSpot?.getBoundingClientRect() ?? null;
        for (const [el, m] of magnets) {
          const rect = el.getBoundingClientRect();
          const dx = pointer.x - (rect.left + rect.width / 2 - m.x);
          const dy = pointer.y - (rect.top + rect.height / 2 - m.y);
          const near = pointer.seen && Math.abs(dx) < rect.width / 2 + 36 && Math.abs(dy) < rect.height / 2 + 36;
          m.tx = near ? clamp(dx * 0.22, 10) : 0;
          m.ty = near ? clamp(dy * 0.3, 7) : 0;
        }
      }

      // The arrow marks the exact point, so the ring can trail a little.
      const ringEase = 1 - Math.exp(-dt * 18);
      const glowEase = 1 - Math.exp(-dt * 9);
      ringPos.x += (pointer.x - ringPos.x) * ringEase;
      ringPos.y += (pointer.y - ringPos.y) * ringEase;
      glowPos.x += (pointer.x - glowPos.x) * glowEase;
      glowPos.y += (pointer.y - glowPos.y) * glowEase;

      ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;
      glow.style.transform = `translate3d(${glowPos.x}px, ${glowPos.y}px, 0)`;
      const gx = -mod(glowPos.x - GLOW_RADIUS + window.scrollX, GRID) - 1;
      const gy = -mod(glowPos.y - GLOW_RADIUS + window.scrollY, GRID) - 1;
      glow.style.backgroundPosition = `${gx}px ${gy}px, ${gx}px ${gy}px, 0 0`;

      if (dirty) {
        spotlight = nextSpot;
        if (spotlight && spotRect) {
          spotlight.style.setProperty("--sx", `${pointer.x - spotRect.left}px`);
          spotlight.style.setProperty("--sy", `${pointer.y - spotRect.top}px`);
        }
        dirty = false;
      }

      // Springy magnets: a little overshoot on release reads as "physical".
      let magnetsMoving = false;
      for (const [el, m] of magnets) {
        const ax = (m.tx - m.x) * 170 - m.vx * 15;
        const ay = (m.ty - m.y) * 170 - m.vy * 15;
        m.vx += ax * dt;
        m.vy += ay * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (Math.abs(m.tx - m.x) < 0.05 && Math.abs(m.vx) < 0.05 && Math.abs(m.ty - m.y) < 0.05 && Math.abs(m.vy) < 0.05) {
          m.x = m.tx;
          m.y = m.ty;
          m.vx = 0;
          m.vy = 0;
        } else {
          magnetsMoving = true;
        }
        el.style.translate = m.x === 0 && m.y === 0 ? "" : `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px`;
      }

      const moving =
        Math.abs(pointer.x - ringPos.x) > 0.1 ||
        Math.abs(pointer.y - ringPos.y) > 0.1 ||
        Math.abs(pointer.x - glowPos.x) > 0.1 ||
        Math.abs(pointer.y - glowPos.y) > 0.1;

      if (moving || magnetsMoving) frame = requestAnimationFrame(tick);
      else lastTime = 0;
    };

    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") {
        show(false);
        return;
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.target = event.target as Element | null;
      // The arrow follows the pointer directly, not through the eased loop, so aiming feels native.
      arrow.style.translate = `${pointer.x}px ${pointer.y}px`;
      if (!pointer.seen) {
        // First sighting: start at the cursor instead of flying in from the corner.
        pointer.seen = true;
        ringPos.x = glowPos.x = pointer.x;
        ringPos.y = glowPos.y = pointer.y;
      }
      show(true);
      dirty = true;
      kick();
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = event.target as Element | null;
      applyRingState(ringStateFor(target));
      const magnetic = target?.closest<HTMLElement>("[data-magnetic]");
      if (magnetic && !magnets.has(magnetic)) magnets.set(magnetic, { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
    };

    const onScroll = () => {
      if (!pointer.seen) return;
      pointer.target = document.elementFromPoint(pointer.x, pointer.y);
      applyRingState(ringStateFor(pointer.target));
      dirty = true;
      kick();
    };

    const onLeave = (event: MouseEvent) => {
      if (event.relatedTarget) return;
      show(false);
      pointer.seen = false;
      dirty = true;
      kick();
    };
    const onBlur = () => show(false);
    const onDown = () => {
      ring.dataset.pressed = "";
      arrow.dataset.pressed = "";
    };
    const onUp = () => {
      delete ring.dataset.pressed;
      delete arrow.dataset.pressed;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", onLeave);
    window.addEventListener("blur", onBlur);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      layoutObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onLeave);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      for (const el of magnets.keys()) el.style.translate = "";
      for (const el of blueprints()) el.style.backgroundPosition = "";
      root.classList.remove("has-custom-cursor");
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <>
      <div ref={glowRef} aria-hidden className="cursor-glow" />
      <div ref={ringRef} aria-hidden className="cursor-ring" data-state="default">
        <span className="cursor-ring__shape" />
        <span ref={labelRef} className="cursor-ring__label" />
      </div>
      <div ref={arrowRef} aria-hidden className="cursor-arrow" data-state="default">
        {/* A tail-less pointer with a curved back. The tip is at (2.5, 2.5) in this 21×21 box,
            and the CSS offsets it so the tip lands on the pointer. */}
        <svg width="21" height="21" viewBox="0 0 21 21" fill="none">
          <path
            d="M2.5 2.5 18.4 8.9Q10 10 8.9 18.4Z"
            fill="#fff"
            stroke="var(--accent)"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </>
  );
}

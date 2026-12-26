import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";

import { basis, type Box, boxEdges, boxParts, type Paint, paintRgba, type Palette, parseColor, type RGBA, type Vec3, type View } from "@/lib/scene/core";

/** Resolves paints against the page's CSS custom properties, into three's linear working space. */
export function makeResolver(el: Element = document.documentElement) {
  const style = getComputedStyle(el);
  const cache = new Map<string, RGBA>();
  const lookup = (name: string) => {
    let value = cache.get(name);
    if (!value) {
      value = parseColor(style.getPropertyValue(name) || "#808080");
      cache.set(name, value);
    }
    return value;
  };
  const color = new Color();
  return (paint: Paint, alpha = 1): RGBA => {
    const [r, g, b, a] = paintRgba(paint, lookup);
    color.setRGB(r, g, b, SRGBColorSpace);
    return [color.r, color.g, color.b, a * alpha];
  };
}
export type Resolve = ReturnType<typeof makeResolver>;

/** Flat-coloured quads, all in one mesh. */
export class Solids {
  private positions: number[] = [];
  private colors: number[] = [];

  quad([a, b, c, d]: Vec3[], color: RGBA) {
    for (const v of [a, b, c, a, c, d]) {
      this.positions.push(...v);
      this.colors.push(color[0], color[1], color[2]);
    }
  }

  build() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    // Pushed back a touch, so outlines drawn on the same edges stay on top.
    const material = new MeshBasicMaterial({
      vertexColors: true,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    return new Mesh(geometry, material);
  }
}

/** Line segments with per-vertex colour and alpha, all in one draw call. */
export class Strokes {
  private positions: number[] = [];
  private colors: number[] = [];

  seg(a: Vec3, b: Vec3, color: RGBA) {
    this.positions.push(...a, ...b);
    this.colors.push(...color, ...color);
  }

  build() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 4));
    return new LineSegments(geometry, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  }
}

export function addBox(solids: Solids, strokes: Strokes, box: Box, palette: Palette, resolve: Resolve) {
  const { faces, marks } = boxParts(box, palette);
  for (const face of faces) solids.quad(face.pts, resolve(face.paint));
  const edge = resolve(palette.edge);
  for (const [a, b] of boxEdges(box)) strokes.seg(a, b, edge);
  for (const mark of marks) strokes.seg(mark.a, mark.b, resolve(mark.paint, mark.alpha));
}

export function disposeTree(root: Object3D) {
  root.traverse((object) => {
    const mesh = object as Mesh;
    mesh.geometry?.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach((m) => m.dispose());
    else material?.dispose();
  });
}

/** A transparent canvas filling `host`, with an orthographic camera aimed at the origin. */
export function createStage(host: HTMLElement, fit: (width: number, height: number, camera: OrthographicCamera) => void) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  let size = { width: 0, height: 0 };

  const resize = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height || (width === size.width && height === size.height)) return;
    size = { width, height };
    renderer.setSize(width, height, false);
    fit(width, height, camera);
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  return {
    renderer,
    scene,
    camera,
    canvas,
    get size() {
      return size;
    },
    setView(view: View) {
      const { z } = basis(view);
      camera.position.set(z[0] * 30, z[1] * 30, z[2] * 30);
      camera.up.set(0, 1, 0);
      camera.lookAt(0, 0, 0);
    },
    render() {
      renderer.render(scene, camera);
    },
    dispose() {
      observer.disconnect();
      disposeTree(scene);
      renderer.dispose();
      canvas.remove();
    },
  };
}

/** Runs `frame` every animation frame while `host` is on screen, the tab is visible and the loop is active. */
export function runLoop(host: HTMLElement, frame: (elapsed: number, dt: number) => void) {
  let raf = 0;
  let last = 0;
  let elapsed = 0;
  let onScreen = true;
  let active = true;
  let running = false;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    elapsed += dt;
    frame(elapsed, dt);
  };
  const update = () => {
    const should = onScreen && active && !document.hidden;
    if (should && !running) {
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  };
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    update();
  });
  intersection.observe(host);
  document.addEventListener("visibilitychange", update);
  update();

  return {
    setActive(value: boolean) {
      active = value;
      update();
    },
    stop() {
      cancelAnimationFrame(raf);
      intersection.disconnect();
      document.removeEventListener("visibilitychange", update);
      running = false;
    },
  };
}

/** Calls `fn` when the theme (the class on <html>) changes. */
export function onThemeChange(fn: () => void) {
  const observer = new MutationObserver(fn);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

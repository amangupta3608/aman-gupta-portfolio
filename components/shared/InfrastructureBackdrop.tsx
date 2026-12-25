"use client";

import * as React from "react";

type Point = {
  x: number;
  y: number;
  relay: boolean;
  phase: number;
};

type Connection = {
  from: number;
  to: number;
  phase: number;
};

function seededValue(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function InfrastructureBackdrop() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let points: Point[] = [];
    let connections: Connection[] = [];
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let animationFrame = 0;
    let lastFrame = 0;
    let pointerX = -1000;
    let pointerY = -1000;

    const buildNetwork = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const columns = Math.max(4, Math.ceil(width / 190));
      const rows = Math.max(4, Math.ceil(height / 160));
      points = [];
      connections = [];

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const index = row * columns + column;
          points.push({
            x: ((column + 0.2 + seededValue(index * 2 + 1) * 0.6) / columns) * width,
            y: ((row + 0.2 + seededValue(index * 2 + 2) * 0.6) / rows) * height,
            relay: index % 13 === 4 || (row === Math.floor(rows / 2) && column === Math.floor(columns / 2)),
            phase: seededValue(index + 11) * Math.PI * 2,
          });

          if (column < columns - 1) {
            connections.push({ from: index, to: index + 1, phase: seededValue(index + 31) });
          }
          if (row < rows - 1) {
            connections.push({ from: index, to: index + columns, phase: seededValue(index + 59) });
          }
          if (
            row < rows - 1 &&
            column < columns - 1 &&
            seededValue(index + 83) > 0.54
          ) {
            connections.push({ from: index, to: index + columns + 1, phase: seededValue(index + 101) });
          }
        }
      }
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.lineWidth = 1;

      for (const connection of connections) {
        const start = points[connection.from];
        const end = points[connection.to];
        const distance = Math.hypot(pointerX - (start.x + end.x) / 2, pointerY - (start.y + end.y) / 2);
        const pointerInfluence = Math.max(0, 1 - distance / 210);
        const opacity = 0.16 + pointerInfluence * 0.2 + (start.relay || end.relay ? 0.06 : 0);

        context.beginPath();
        context.moveTo(start.x, start.y);
        context.lineTo(end.x, end.y);
        context.strokeStyle = `rgba(153, 162, 137, ${opacity})`;
        context.stroke();
      }

      const packetCount = Math.min(16, connections.length);
      for (let index = 0; index < packetCount; index += 1) {
        const connection = connections[(index * 17) % connections.length];
        const start = points[connection.from];
        const end = points[connection.to];
        const progress = (time * 0.000075 + connection.phase) % 1;
        const x = start.x + (end.x - start.x) * progress;
        const y = start.y + (end.y - start.y) * progress;

        context.beginPath();
        context.arc(x, y, 2.2, 0, Math.PI * 2);
        context.fillStyle = "rgba(222, 201, 157, 0.88)";
        context.shadowBlur = 14;
        context.shadowColor = "rgba(197, 170, 120, 0.58)";
        context.fill();
      }

      context.shadowBlur = 0;
      for (const point of points) {
        const distance = Math.hypot(pointerX - point.x, pointerY - point.y);
        const pointerInfluence = Math.max(0, 1 - distance / 170);
        const pulse = 0.5 + Math.sin(time * 0.0012 + point.phase) * 0.5;
        const radius = (point.relay ? 3 + pulse * 1.3 : 1.8) + pointerInfluence * 1.8;

        if (point.relay) {
          context.beginPath();
          context.arc(point.x, point.y, radius * 2.6, 0, Math.PI * 2);
          context.strokeStyle = `rgba(197, 170, 120, ${0.06 + pulse * 0.06 + pointerInfluence * 0.1})`;
          context.lineWidth = 0.8;
          context.stroke();
        }
        context.beginPath();
        context.arc(point.x, point.y, radius, 0, Math.PI * 2);
        context.fillStyle = point.relay
          ? `rgba(207, 185, 139, ${0.52 + pulse * 0.2 + pointerInfluence * 0.12})`
          : `rgba(164, 174, 151, ${0.38 + pointerInfluence * 0.42})`;
        if (point.relay || pointerInfluence > 0.1) {
          context.shadowBlur = point.relay ? 12 : pointerInfluence * 12;
          context.shadowColor = "rgba(197, 170, 120, 0.42)";
        }
        context.fill();
        context.shadowBlur = 0;
      }
    };

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const animate = (time: number) => {
      animationFrame = window.requestAnimationFrame(animate);
      if (time - lastFrame < 1000 / 30) return;
      lastFrame = time;
      draw(time);
    };

    const startAnimation = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastFrame = 0;
      if (document.hidden || prefersReducedMotion.matches) {
        draw(0);
        return;
      }
      animationFrame = window.requestAnimationFrame(animate);
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
    };

    const clearPointer = () => {
      pointerX = -1000;
      pointerY = -1000;
    };

    buildNetwork();
    startAnimation();

    window.addEventListener("resize", buildNetwork, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("blur", clearPointer);
    document.addEventListener("visibilitychange", startAnimation);
    prefersReducedMotion.addEventListener("change", startAnimation);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", buildNetwork);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("blur", clearPointer);
      document.removeEventListener("visibilitychange", startAnimation);
      prefersReducedMotion.removeEventListener("change", startAnimation);
    };
  }, []);

  return <canvas ref={canvasRef} className="infrastructure-field" aria-hidden="true" />;
}

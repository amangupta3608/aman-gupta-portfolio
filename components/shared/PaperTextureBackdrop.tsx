"use client";

import * as React from "react";
import { PaperTexture } from "@paper-design/shaders-react";
import { useTheme } from "next-themes";

export function PaperTextureBackdrop() {
  const [webglAvailable, setWebglAvailable] = React.useState(false);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  React.useEffect(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    const loseContext = context?.getExtension("WEBGL_lose_context");

    if (!loseContext) return;

    loseContext.loseContext();
    const frameId = window.requestAnimationFrame(() => setWebglAvailable(true));
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  if (!webglAvailable) return null;

  return (
    <div className="paper-texture-field" aria-hidden="true">
      <PaperTexture
        width="100%"
        height="100%"
        colorBack={isDark ? "#111912" : "#eeece3"}
        colorPaper={isDark ? "#111912" : "#f8f6ef"}
        colorShadow={isDark ? "#7c6e4e" : "#8b7348"}
        seed={73}
        angle={135}
        scale={1.1}
        fit="cover"
        roughness={0.68}
        roughnessSize={0.5}
        roughnessRows={0}
        fiber={0.2}
        fiberSize={0.45}
        drops={0.04}
        folds={0}
        wrinkles={0.18}
        wrinkleSize={0.65}
        crumples={0}
        speed={0}
        frame={0}
        minPixelRatio={1}
        maxPixelCount={1_500_000}
      />
    </div>
  );
}

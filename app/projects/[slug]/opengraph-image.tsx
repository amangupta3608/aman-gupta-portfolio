import { ImageResponse } from "next/og";

import { caseStudies, profile } from "@/data/portfolio";

// The link preview for a project page, in the same style as the home page's.
export const alt = `${profile.name}: project case study`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return caseStudies.map((study) => ({ slug: study.slug }));
}

export default async function ProjectOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const study = caseStudies.find((item) => item.slug === slug) ?? caseStudies[0];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "#0a0b0a",
          backgroundImage:
            "linear-gradient(rgba(236,235,229,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(236,235,229,0.05) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          color: "#ecebe5",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 24, color: "#a3a29b" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 48,
                height: 48,
                borderRadius: 10,
                background: "#ecebe5",
                color: "#0a0b0a",
                fontSize: 22,
                fontWeight: 700,
              }}
            >
              ag
            </div>
            <span style={{ color: "#ecebe5" }}>aman.gupta</span>
          </div>
          <div style={{ display: "flex" }}>case study · {study.index}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: "#ff6a2b", letterSpacing: 4, textTransform: "uppercase" }}>{study.kicker}</div>
          <div style={{ display: "flex", fontSize: 112, fontWeight: 600, letterSpacing: -5, lineHeight: 1.02, marginTop: 20 }}>
            {study.title}
          </div>
        </div>

        <div style={{ display: "flex", gap: 14, fontSize: 24, color: "#a3a29b" }}>
          {study.stack.slice(0, 6).map((tool) => (
            <div key={tool} style={{ display: "flex", padding: "8px 18px", border: "1px solid rgba(236,235,229,0.16)", borderRadius: 999 }}>
              {tool}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}

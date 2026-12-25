import { buildInfo } from "@/lib/build-info";

// Prerendered at build time and served from the CDN, so the health check measures real edge latency.
export const dynamic = "force-static";

export function GET() {
  return Response.json(
    {
      status: "ok",
      commit: buildInfo.sha,
      branch: buildInfo.branch,
      builtAt: buildInfo.builtAt,
      runner: buildInfo.env,
      next: buildInfo.nextVersion,
    },
    { headers: { "Cache-Control": "public, max-age=0, must-revalidate" } },
  );
}

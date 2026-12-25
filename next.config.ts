import { execSync } from "node:child_process";
import type { NextConfig } from "next";

import nextPackage from "next/package.json" with { type: "json" };

const isProd = process.env.NODE_ENV === "production";

function git(command: string) {
  try {
    return execSync(`git ${command}`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "";
  }
}

/** Build metadata, resolved once per build and inlined into the client bundle. */
const commitSha =
  process.env.WORKERS_CI_COMMIT_SHA ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  git("rev-parse HEAD") ||
  "development";
const branch =
  process.env.WORKERS_CI_BRANCH ||
  process.env.VERCEL_GIT_COMMIT_REF ||
  process.env.GITHUB_REF_NAME ||
  git("rev-parse --abbrev-ref HEAD") ||
  "local";
const buildEnv =
  process.env.BUILD_RUNNER ||
  // Cloudflare Workers Builds sets WORKERS_CI=1 (plus WORKERS_CI_COMMIT_SHA / WORKERS_CI_BRANCH).
  (process.env.WORKERS_CI
    ? "cloudflare"
    : process.env.VERCEL
      ? "vercel"
      : process.env.GITHUB_ACTIONS
        ? "github-actions"
        : "local");

const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js inlines its hydration bootstrap, so inline scripts are allowed but no third-party origins.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // The Docker image sets BUILD_STANDALONE=1 to get a self-contained server.js.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_BUILD_SHA: commitSha,
    NEXT_PUBLIC_BUILD_BRANCH: branch,
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
    NEXT_PUBLIC_BUILD_ENV: buildEnv,
    NEXT_PUBLIC_NEXT_VERSION: nextPackage.version,
  },
  async headers() {
    // CSP and HSTS would break hot reload and plain-http localhost, so they apply to production builds only.
    return isProd ? [{ source: "/:path*", headers: securityHeaders }] : [];
  },
};

export default nextConfig;

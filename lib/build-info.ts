import { profile } from "@/data/portfolio";

export type BuildInfo = {
  sha: string;
  shortSha: string;
  branch: string;
  builtAt: string;
  env: "cloudflare" | "vercel" | "github-actions" | "docker" | "local";
  nextVersion: string;
  commitUrl: string | null;
};

const sha = process.env.NEXT_PUBLIC_BUILD_SHA ?? "development";
const isRealSha = /^[0-9a-f]{40}$/i.test(sha);

export const buildInfo: BuildInfo = {
  sha,
  shortSha: isRealSha ? sha.slice(0, 7) : sha,
  branch: process.env.NEXT_PUBLIC_BUILD_BRANCH ?? "local",
  builtAt: process.env.NEXT_PUBLIC_BUILD_TIME ?? new Date(0).toISOString(),
  env: (process.env.NEXT_PUBLIC_BUILD_ENV as BuildInfo["env"]) ?? "local",
  nextVersion: process.env.NEXT_PUBLIC_NEXT_VERSION ?? "16",
  commitUrl: isRealSha ? `${profile.repoUrl}/commit/${sha}` : null,
};

/** "1y 6m" style duration between an ISO date and now. */
export function since(isoDate: string, now = new Date()) {
  const start = new Date(isoDate);
  let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (now.getDate() < start.getDate()) months -= 1;
  months = Math.max(0, months);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest}m`;
  return rest === 0 ? `${years}y` : `${years}y ${rest}m`;
}

export function relativeTime(isoDate: string, now = Date.now()) {
  const seconds = Math.round((now - new Date(isoDate).getTime()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return formatter.format(-Math.round(seconds / size), unit);
  }
  return "just now";
}

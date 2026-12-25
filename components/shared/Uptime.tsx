"use client";

import * as React from "react";

import { since } from "@/lib/build-info";

const noopSubscribe = () => () => undefined;
const buildTime = new Date(process.env.NEXT_PUBLIC_BUILD_TIME ?? "2025-06-01T00:00:00Z");

/** Server render uses the build time; the browser recomputes against today so it stays correct between deploys. */
export function Uptime({ since: start }: { since: string }) {
  const value = React.useSyncExternalStore(
    noopSubscribe,
    () => since(start),
    () => since(start, buildTime),
  );
  return <span>{value}</span>;
}

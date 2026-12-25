import type { MetadataRoute } from "next";

import { site } from "@/data/portfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(process.env.NEXT_PUBLIC_BUILD_TIME ?? Date.now());
  return [
    { url: site.url, lastModified, priority: 1 },
    { url: `${site.url}/resume`, lastModified, priority: 0.8 },
  ];
}

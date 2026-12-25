import type { MetadataRoute } from "next";

import { caseStudies, projectPath, site } from "@/data/portfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(process.env.NEXT_PUBLIC_BUILD_TIME ?? Date.now());
  return [
    { url: site.url, lastModified, priority: 1 },
    { url: `${site.url}/resume`, lastModified, priority: 0.8 },
    ...caseStudies.map((study) => ({ url: `${site.url}${projectPath(study.slug)}`, lastModified, priority: 0.7 })),
  ];
}

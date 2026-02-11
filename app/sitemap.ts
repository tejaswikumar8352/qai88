import type { MetadataRoute } from "next";
import { getAllRouteSlugs, getSuggestedComparisons } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://qai88.com";
  const now = new Date();

  const staticRoutes = [
    "",
    "/can-i-run",
    "/benchmarks",
    "/submit",
    "/daily"
  ].map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified: now
  }));

  try {
    const [{ modelSlugs, hardwareSlugs }, comparisons] = await Promise.all([
      getAllRouteSlugs(),
      getSuggestedComparisons(20)
    ]);

    const modelRoutes = modelSlugs.map((slug) => ({
      url: `${siteUrl}/models/${slug}`,
      lastModified: now
    }));

    const hardwareRoutes = hardwareSlugs.map((slug) => ({
      url: `${siteUrl}/hardware/${slug}`,
      lastModified: now
    }));

    const compareRoutes = comparisons.map((pair) => ({
      url: `${siteUrl}/compare/${pair.a}-vs-${pair.b}`,
      lastModified: now
    }));

    return [...staticRoutes, ...modelRoutes, ...hardwareRoutes, ...compareRoutes];
  } catch {
    return staticRoutes;
  }
}

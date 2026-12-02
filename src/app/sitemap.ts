import type { MetadataRoute } from "next";
import { getShowrooms, getVehicles } from "@/lib/data";

/**
 * Sitemap for the live site. /admin and /dashboard/* are excluded here
 * and blocked in robots.txt.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";
  const now = new Date();

  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/cars`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/showrooms`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/auctions`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/parts`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...getVehicles().map((v) => ({
      url: `${base}/cars/${v.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...getShowrooms().map((s) => ({
      url: `${base}/showrooms/${s.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}

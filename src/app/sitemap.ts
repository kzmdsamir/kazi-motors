import type { MetadataRoute } from "next";
import { getAuctionsAsync, getShowroomsAsync, getVehiclesAsync } from "@/lib/data";

/**
 * Sitemap for the live site. /admin and /dashboard/* are excluded here
 * and blocked in robots.txt.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";
  const now = new Date();

  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/cars`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/showrooms`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/auctions`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/sell-your-car`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/parts`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    ...(await getVehiclesAsync()).map((v) => ({
      url: `${base}/cars/${v.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...(await getShowroomsAsync()).map((s) => ({
      url: `${base}/showrooms/${s.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...(await getAuctionsAsync()).map((a) => ({
      url: `${base}/auctions/${a.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}

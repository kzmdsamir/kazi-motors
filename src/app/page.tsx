import { getAnnouncement } from "@/lib/server/homepage";
import { HomeAnnouncement } from "@/components/home/HomeAnnouncement";
import type { Metadata } from "next";
import {
  getCountsAsync,
  getPartsAsync,
  getFeaturedShowroomsAsync,
  getAuctionsAsync,
  getRecentlyListedAsync,
  getTrendingVehiclesAsync,
} from "@/lib/data";
import { HomeContent } from "@/components/home/HomeContent";

export const metadata: Metadata = {
  title: "KZ MOTORS — Buy, Sell & Upgrade Cars in Bangladesh | Dhaka",
  description:
    "KZ MOTORS is Dhaka's car marketplace: buy genuine reconditioned cars, browse 140 Uttara showrooms, follow live auctions, and order genuine Japanese reconditioned car parts — all with honest papers and WhatsApp support.",
  alternates: { canonical: "/" },
};

/** Server wrapper: fetches the real data, hands it to the translated client content. */
export default async function Home() {
  const [counts, parts] = await Promise.all([getCountsAsync(),getPartsAsync()]);
  const trending = await getTrendingVehiclesAsync();
  const recent = await getRecentlyListedAsync();
  const featuredShowrooms = await getFeaturedShowroomsAsync(6);
  const brands = [...new Set(trending.map(v => v.make))];
  const categories = [...new Set(trending.map(v => v.bodyType))];
  const liveAuctions = (await getAuctionsAsync()).filter(
    (a) => a.status === "live" || a.status === "ending_soon",
  );
  const models = [...new Set(trending.map((v) => v.model))];

  const [announcement, hero] = await Promise.all([getAnnouncement(),getAnnouncement('hero')]);
  return (<>
    {announcement && <HomeAnnouncement {...announcement}/>}
    <HomeContent
      hero={hero}
      counts={counts}
      trending={trending}
      recent={recent}
      featuredShowrooms={featuredShowrooms}
      brands={brands}
      categories={categories}
      liveAuctions={liveAuctions}
      models={models}
      partsCount={parts.length}
    /></>
  );
}

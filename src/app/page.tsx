import type { Metadata } from "next";
import {
  getBrands,
  getCategories,
  getCountsAsync,
  getFeaturedShowroomsAsync,
  getLiveAuctions,
  getRecentlyListedAsync,
  getTrendingVehiclesAsync,
} from "@/lib/data";
import { HomeContent } from "@/components/home/HomeContent";
import { PARTS } from "@/data/products";

export const metadata: Metadata = {
  title: "KZ MOTORS — Buy, Sell & Upgrade Cars in Bangladesh | Dhaka",
  description:
    "KZ MOTORS is Dhaka's car marketplace: buy genuine reconditioned cars, browse 140 Uttara showrooms, follow live auctions, and order genuine Japanese reconditioned car parts — all with honest papers and WhatsApp support.",
  alternates: { canonical: "/" },
};

/** Server wrapper: fetches the real data, hands it to the translated client content. */
export default async function Home() {
  const counts = await getCountsAsync();
  const trending = await getTrendingVehiclesAsync();
  const recent = await getRecentlyListedAsync();
  const featuredShowrooms = await getFeaturedShowroomsAsync(6);
  const brands = getBrands();
  const categories = getCategories();
  const liveAuctions = getLiveAuctions();
  const models = [...new Set(trending.map((v) => v.model))];

  return (
    <HomeContent
      counts={counts}
      trending={trending}
      recent={recent}
      featuredShowrooms={featuredShowrooms}
      brands={brands}
      categories={categories}
      liveAuctions={liveAuctions}
      models={models}
      partsCount={PARTS.length}
    />
  );
}

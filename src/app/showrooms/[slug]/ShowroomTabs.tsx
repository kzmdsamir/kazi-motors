"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/AppContext";

export type ShowroomTabId = "cars" | "auctions" | "sold";

const TABS: { id: ShowroomTabId; en: string; bn: string }[] = [
  { id: "cars", en: "Available Cars", bn: "খালি গাড়ি" },
  { id: "auctions", en: "Live Auctions", bn: "লাইভ নিলাম" },
  { id: "sold", en: "Recently Sold", bn: "সম্প্রতি বিক্রিত" },
];

/**
 * URL-synced tabs (?tab=cars|auctions|sold). Plain links — the server
 * page renders the tab content, so the tabs work with or without JS.
 * Counts are the real zeros from the showroom record.
 */
export function ShowroomTabs({
  slug,
  counts,
}: {
  slug: string;
  counts: { cars: number; auctions: number; sold: number };
}) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const searchParams = useSearchParams();
  const active = (searchParams.get("tab") as ShowroomTabId | null) ?? "cars";

  return (
    <div
      className="no-scrollbar flex gap-1 overflow-x-auto border-b border-subtle"
      role="tablist"
      aria-label={bn ? "শোরুমের তালিকা" : "Showroom inventory"}
    >
      {TABS.map((tab) => {
        const isActive = active === tab.id;
        const count =
          tab.id === "cars"
            ? counts.cars
            : tab.id === "auctions"
              ? counts.auctions
              : counts.sold;
        return (
          <Link
            key={tab.id}
            href={`/showrooms/${slug}?tab=${tab.id}`}
            role="tab"
            aria-selected={isActive}
            scroll={false}
            className={
              isActive
                ? "shrink-0 border-b-2 border-crimson px-4 py-3 text-sm font-bold text-primary"
                : "shrink-0 border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-secondary transition hover:text-primary"
            }
          >
            {bn ? tab.bn : tab.en}{" "}
            <span className="tabular-nums text-muted">({count})</span>
          </Link>
        );
      })}
    </div>
  );
}

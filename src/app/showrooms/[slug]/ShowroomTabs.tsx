"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export type ShowroomTabId = "cars" | "auctions" | "sold";

const TABS: { id: ShowroomTabId; label: string }[] = [
  { id: "cars", label: "Available Cars" },
  { id: "auctions", label: "Live Auctions" },
  { id: "sold", label: "Recently Sold" },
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
  const searchParams = useSearchParams();
  const active = (searchParams.get("tab") as ShowroomTabId | null) ?? "cars";

  return (
    <div
      className="no-scrollbar flex gap-1 overflow-x-auto border-b border-[#262B35]"
      role="tablist"
      aria-label="Showroom inventory"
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
                ? "shrink-0 border-b-2 border-[#E61E2A] px-4 py-3 text-sm font-bold text-[#F8FAFC]"
                : "shrink-0 border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-[#9CA3AF] transition hover:text-[#F8FAFC]"
            }
          >
            {tab.label}{" "}
            <span className="tabular-nums text-[#6B7280]">({count})</span>
          </Link>
        );
      })}
    </div>
  );
}

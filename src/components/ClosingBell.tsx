"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatBDT } from "@/lib/format";
import type { Auction } from "@/lib/types";
import { useLanguage } from "@/context/AppContext";

const CLOSING_WINDOW_MS = 15 * 60 * 1000;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

interface ClosingAuction {
  auction: Auction;
  endsAt: number;
}

/**
 * Pinned "Closing Bell" ticker strip. Renders NOTHING unless a live auction
 * ends in under 15 minutes — with zero live auctions it never renders,
 * which is the honest state. (Skill §3B.)
 */
export function ClosingBell({ auctions }: { auctions: Auction[] }) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const closing: ClosingAuction | undefined = auctions
    .flatMap((auction): ClosingAuction[] => {
      const endsAt = new Date(auction.endsAt).getTime();
      if (Number.isNaN(endsAt)) return [];
      return [{ auction, endsAt }];
    })
    .filter(({ endsAt }) => endsAt > now && endsAt - now < CLOSING_WINDOW_MS)
    .sort((a, b) => a.endsAt - b.endsAt)[0];

  if (!closing) return null;

  const { auction, endsAt } = closing;
  const title = auction.vehicleTitle;
  const bid = auction.currentBid ?? auction.startingPrice;

  return (
    <div
      role="status"
      className="border-b border-subtle bg-elevated"
      aria-label={bn ? `শীঘ্রই বন্ধ: ${title}` : `Closing soon: ${title}`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 sm:px-6">
        <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-urgent">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-urgent opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-urgent" />
          </span>
          {bn ? "শীঘ্রই বন্ধ" : "Closing soon"}
        </span>
        <span className="min-w-0 truncate text-sm font-bold text-primary">
          {title}
        </span>
        <span className="font-mono text-sm font-bold tabular-nums text-urgent">
          {formatCountdown(endsAt - now)}
        </span>
        {bid !== null && (
          <span className="text-sm text-secondary">
            {bn ? "বর্তমান বিড" : "Current bid"}{" "}
            <span className="font-mono font-bold tabular-nums text-primary">
              {formatBDT(bid)}
            </span>
          </span>
        )}
        <Link
          href="/auctions"
          className="ml-auto rounded-md bg-crimson px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-crimson-hover"
        >
          {bn ? "এখনই বিড করুন" : "Bid now"}
        </Link>
      </div>
    </div>
  );
}

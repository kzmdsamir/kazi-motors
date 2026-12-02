"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getLiveAuctions, getVehicles } from "@/lib/data";
import { formatBDT } from "@/lib/format";
import type { Auction, Vehicle } from "@/lib/types";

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
  vehicle: Vehicle;
  endsAt: number;
}

/**
 * Pinned "Closing Bell" ticker strip. Renders NOTHING unless a live auction
 * ends in under 15 minutes — with zero live auctions it never renders,
 * which is the honest state. (Skill §3B.)
 */
export function ClosingBell() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const vehicles = getVehicles();
  const closing: ClosingAuction | undefined = getLiveAuctions()
    .flatMap((auction): ClosingAuction[] => {
      if (!auction.endsAt) return [];
      const endsAt = new Date(auction.endsAt).getTime();
      if (Number.isNaN(endsAt)) return [];
      const vehicle = vehicles.find(
        (v) => v.id === auction.vehicleId || v.slug === auction.vehicleId,
      );
      if (!vehicle) return [];
      return [{ auction, vehicle, endsAt }];
    })
    .filter(({ endsAt }) => endsAt > now && endsAt - now < CLOSING_WINDOW_MS)
    .sort((a, b) => a.endsAt - b.endsAt)[0];

  if (!closing) return null;

  const { auction, vehicle, endsAt } = closing;
  const title = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const bid = auction.currentBid ?? auction.startingPrice;

  return (
    <div
      role="status"
      className="border-b border-subtle bg-elevated"
      aria-label={`Closing soon: ${title}`}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 sm:px-6">
        <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-urgent">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-urgent opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-urgent" />
          </span>
          Closing soon
        </span>
        <span className="min-w-0 truncate text-sm font-bold text-primary">
          {title}
        </span>
        <span className="font-mono text-sm font-bold tabular-nums text-urgent">
          {formatCountdown(endsAt - now)}
        </span>
        {bid !== null && (
          <span className="text-sm text-secondary">
            Current bid{" "}
            <span className="font-mono font-bold tabular-nums text-primary">
              {formatBDT(bid)}
            </span>
          </span>
        )}
        <Link
          href="/auctions"
          className="ml-auto rounded-md bg-crimson px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-crimson-hover"
        >
          Bid now
        </Link>
      </div>
    </div>
  );
}

"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Subscribes to the sanitized auction_updates realtime feed (migration
 * 0007) and re-renders the server component on any change, so bids,
 * extensions and closings appear without polling. Unconfigured Supabase
 * or a failed channel simply leaves the page on normal reloads — no
 * invented activity either way.
 */
export function AuctionRealtime({ label = "auction updates" }: { label?: string }) {
  const router = useRouter();
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    const channel = supabase
      .channel(`auction-updates-${label.replace(/\s+/g, "-")}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "auction_updates" },
        () => router.refresh(),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router, label]);
  return null;
}

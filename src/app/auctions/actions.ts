"use server";
import { createClient } from "@/lib/supabase/server";
import { uuid } from "@/lib/server/validation";
import { formatBDT } from "@/lib/format";
import { revalidatePath } from "next/cache";

export type BidResult = { ok: boolean; message: string };

/**
 * Places a bid through the SQL-layer place_bid() RPC. Authentication is
 * re-checked server-side (the SQL function enforces it independently),
 * amounts are whole BDT integers, and every failure maps to an honest
 * message — no optimistic or invented bid state.
 */
export async function placeAuctionBid(form: FormData): Promise<BidResult> {
  try {
    const db = await createClient();
    if (!db)
      return { ok: false, message: "Bidding is unavailable — Supabase is not configured." };
    const { data: auth } = await db.auth.getUser();
    if (!auth.user)
      return { ok: false, message: "Sign in to bid. Bidding requires an account." };
    const auctionId = uuid(form.get("auction"));
    const raw = String(form.get("amount") ?? "").trim();
    if (!/^\d{1,9}$/.test(raw))
      return { ok: false, message: "Enter a whole BDT amount (no decimals, no symbols)." };
    const amount = Number(raw);
    const { error } = await db.rpc("place_bid", {
      p_auction_id: auctionId,
      p_amount: amount,
    });
    if (error) {
      const msg = error.message || "";
      if (msg.includes("not authenticated"))
        return { ok: false, message: "Sign in to bid. Bidding requires an account." };
      const min = msg.match(/bid must be at least (\d+)/);
      if (min)
        return { ok: false, message: `Bid too low — the minimum right now is ${formatBDT(Number(min[1]))}.` };
      if (msg.includes("auction is not live"))
        return { ok: false, message: "This auction is not accepting bids right now." };
      if (msg.includes("auction has ended"))
        return { ok: false, message: "This auction has already ended." };
      if (msg.includes("own showroom vehicle") || msg.includes("own auction"))
        return { ok: false, message: "You cannot bid on your own lot." };
      if (msg.includes("duplicate bid"))
        return { ok: false, message: "You just placed this exact amount — wait a few seconds." };
      if (msg.includes("platform operators"))
        return { ok: false, message: "Platform operators cannot bid on auctions." };
      if (msg.includes("account suspended"))
        return { ok: false, message: "This account cannot bid." };
      if (msg.includes("invalid bid amount"))
        return { ok: false, message: "Enter a whole BDT amount of at least ৳1." };
      return { ok: false, message: "Bid was not placed. Reload and try again." };
    }
    revalidatePath("/auctions");
    revalidatePath(`/auctions/${auctionId}`);
    return { ok: true, message: "Bid placed — you are the highest bidder." };
  } catch {
    return { ok: false, message: "Bid was not placed. Reload and try again." };
  }
}

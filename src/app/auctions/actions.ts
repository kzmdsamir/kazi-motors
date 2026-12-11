"use server";
import { createClient } from "@/lib/supabase/server";
import { uuid } from "@/lib/server/validation";
import { formatBDT } from "@/lib/format";
import { revalidatePath } from "next/cache";

export type BidResult = { ok: boolean; message: string };

/**
 * EN/BN message picker for the bid form: the client posts its current
 * language as a hidden `lang` field (default `en` keeps every existing
 * caller and test unchanged).
 */
function msg(lang: unknown, en: string, bn: string): string {
  return lang === "bn" ? bn : en;
}

/**
 * Places a bid through the SQL-layer place_bid() RPC. Authentication is
 * re-checked server-side (the SQL function enforces it independently),
 * amounts are whole BDT integers, and every failure maps to an honest
 * message — no optimistic or invented bid state.
 */
export async function placeAuctionBid(form: FormData): Promise<BidResult> {
  const lang = form.get("lang");
  try {
    const db = await createClient();
    if (!db)
      return {
        ok: false,
        message: msg(
          lang,
          "Bidding is unavailable — Supabase is not configured.",
          "বিডিং অনুপলব্ধ — Supabase কনফিগার করা নেই।",
        ),
      };
    const { data: auth } = await db.auth.getUser();
    if (!auth.user)
      return {
        ok: false,
        message: msg(
          lang,
          "Sign in to bid. Bidding requires an account.",
          "বিড দিতে সাইন ইন করুন। বিডিংয়ের জন্য অ্যাকাউন্ট লাগবে।",
        ),
      };
    const auctionId = uuid(form.get("auction"));
    const raw = String(form.get("amount") ?? "").trim();
    if (!/^\d{1,9}$/.test(raw))
      return {
        ok: false,
        message: msg(
          lang,
          "Enter a whole BDT amount (no decimals, no symbols).",
          "পূর্ণ BDT পরিমাণ লিখুন (দশমিক বা চিহ্ন ছাড়া)।",
        ),
      };
    const amount = Number(raw);
    const { error } = await db.rpc("place_bid", {
      p_auction_id: auctionId,
      p_amount: amount,
    });
    if (error) {
      const m = error.message || "";
      if (m.includes("not authenticated"))
        return {
          ok: false,
          message: msg(
            lang,
            "Sign in to bid. Bidding requires an account.",
            "বিড দিতে সাইন ইন করুন। বিডিংয়ের জন্য অ্যাকাউন্ট লাগবে।",
          ),
        };
      const min = m.match(/bid must be at least (\d+)/);
      if (min)
        return {
          ok: false,
          message: msg(
            lang,
            `Bid too low — the minimum right now is ${formatBDT(Number(min[1]))}.`,
            `বিড খুব কম — এখন ন্যূনতম ${formatBDT(Number(min[1]))}।`,
          ),
        };
      if (m.includes("auction is not live"))
        return {
          ok: false,
          message: msg(
            lang,
            "This auction is not accepting bids right now.",
            "এই নিলাম এখন বিড গ্রহণ করছে না।",
          ),
        };
      if (m.includes("auction has ended"))
        return {
          ok: false,
          message: msg(
            lang,
            "This auction has already ended.",
            "এই নিলাম ইতিমধ্যে শেষ হয়েছে।",
          ),
        };
      if (m.includes("own showroom vehicle") || m.includes("own auction"))
        return {
          ok: false,
          message: msg(
            lang,
            "You cannot bid on your own lot.",
            "নিজের লটে বিড দিতে পারবেন না।",
          ),
        };
      if (m.includes("duplicate bid"))
        return {
          ok: false,
          message: msg(
            lang,
            "You just placed this exact amount — wait a few seconds.",
            "আপনি একই পরিমাণ এইমাত্র দিয়েছেন — কয়েক সেকেন্ড অপেক্ষা করুন।",
          ),
        };
      if (m.includes("platform operators"))
        return {
          ok: false,
          message: msg(
            lang,
            "Platform operators cannot bid on auctions.",
            "প্ল্যাটফর্ম অপারেটররা নিলামে বিড দিতে পারবেন না।",
          ),
        };
      if (m.includes("account suspended"))
        return {
          ok: false,
          message: msg(
            lang,
            "This account cannot bid.",
            "এই অ্যাকাউন্ট দিয়ে বিড দেওয়া যাবে না।",
          ),
        };
      if (m.includes("invalid bid amount"))
        return {
          ok: false,
          message: msg(
            lang,
            "Enter a whole BDT amount of at least ৳1.",
            "কমপক্ষে ৳১ পূর্ণ BDT পরিমাণ লিখুন।",
          ),
        };
      return {
        ok: false,
        message: msg(
          lang,
          "Bid was not placed. Reload and try again.",
          "বিড দেওয়া যায়নি। রিলোড করে আবার চেষ্টা করুন।",
        ),
      };
    }
    revalidatePath("/auctions");
    revalidatePath(`/auctions/${auctionId}`);
    return {
      ok: true,
      message: msg(
        lang,
        "Bid placed — you are the highest bidder.",
        "বিড দেওয়া হয়েছে — আপনি সর্বোচ্চ বিডার।",
      ),
    };
  } catch {
    return {
      ok: false,
      message: msg(
        lang,
        "Bid was not placed. Reload and try again.",
        "বিড দেওয়া যায়নি। রিলোড করে আবার চেষ্টা করুন।",
      ),
    };
  }
}

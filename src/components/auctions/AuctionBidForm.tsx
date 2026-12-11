"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { placeAuctionBid } from "@/app/auctions/actions";
import { formatBDT } from "@/lib/format";
import { useLanguage } from "@/context/AppContext";

/**
 * Bid entry for a live auction. The value shown as the minimum comes
 * from server state; the server action and the SQL RPC re-validate
 * everything, so a tampered form can never place an invalid bid.
 */
export function AuctionBidForm({
  auctionId,
  minNext,
  signedIn,
}: {
  auctionId: string;
  minNext: number;
  signedIn: boolean;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [amount, setAmount] = useState(String(minNext));

  if (!signedIn)
    return (
      <div className="rounded-lg border border-subtle bg-elevated p-4 text-sm">
        <p className="font-bold">{bn ? "বিড দিতে সাইন ইন করুন" : "Sign in to bid"}</p>
        <p className="mt-1 text-secondary">
          {bn
            ? "বিড যোগ্য করার জন্য অ্যাকাউন্ট লাগবে যাতে বিড চিহ্নিত হয় এবং নিজের লটে বিড আটকানো যায়। এই সাইটে কোনো অর্থ গ্রহণ করা হয় না।"
            : "Bidding requires an account so bids are attributable and self-bidding can be blocked. No payment is taken on this site."}
        </p>
        <a
          href={`/login?next=/auctions/${auctionId}`}
          className="mt-3 inline-flex rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
        >
          {bn ? "সাইন ইন" : "Sign in"}
        </a>
      </div>
    );

  return (
    <form
      action={async (formData) => {
        setBusy(true);
        setMessage(null);
        try {
          const result = await placeAuctionBid(formData);
          setMessage(result.message);
          if (result.ok) router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className="rounded-lg border border-subtle bg-elevated p-4"
    >
      <input type="hidden" name="auction" value={auctionId} />
      <label htmlFor="bid-amount" className="text-sm font-bold">
        {bn ? "আপনার বিড (BDT)" : "Your bid (BDT)"}
      </label>
      <input type="hidden" name="lang" value={lang} />
      <div className="mt-2 flex flex-wrap gap-3">
        <input
          id="bid-amount"
          name="amount"
          inputMode="numeric"
          pattern="[0-9]*"
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
          required
          className="w-40 rounded-md border border-subtle bg-canvas px-3 py-2.5 font-mono tabular-nums text-primary focus:ring-2 focus:ring-crimson focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-crimson px-5 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover disabled:opacity-60"
        >
          {busy ? (bn ? "দেওয়া হচ্ছে…" : "Placing…") : bn ? `বিড ${formatBDT(Number(amount) || 0)}` : `Bid ${formatBDT(Number(amount) || 0)}`}
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-secondary">
        {message}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        {bn ? (
          <>
            এখন ন্যূনতম {formatBDT(minNext)}। প্রতিটি বিড সার্ভারে যাচাই ও সংরক্ষিত
            হয়। অ্যান্টি-স্নাইপিং: শেষ ৩০ সেকেন্ডের বিড নিলাম ৬০ সেকেন্ড বাড়ায়।
            সেটেলমেন্ট WhatsApp-এ KZ MOTORS-এর সাথে — এই সাইটে কখনো নয়।
          </>
        ) : (
          <>
            Minimum now {formatBDT(minNext)}. Every bid is validated and stored
            on the server. Anti-sniping: a bid in the final 30 seconds extends
            the auction by 60 seconds. Settlement happens with KZ MOTORS on
            WhatsApp — never on this site.
          </>
        )}
      </p>
    </form>
  );
}

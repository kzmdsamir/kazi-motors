"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { runAuctionCloser } from "@/app/admin/actions/auctions";
import { useLanguage } from "@/context/AppContext";

/** Explicit admin entry point for the clock-driven auction closer. */
export function AuctionCloser() {
  const router = useRouter();
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage(null);
          try {
            const r = await runAuctionCloser();
            setMessage(r.message);
            if (r.ok) router.refresh();
          } finally {
            setBusy(false);
          }
        }}
        className="rounded-md bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
      >
        {busy ? (bn ? "চলছে…" : "Running…") : bn ? "এখনই নিলাম ক্লোজার চালান" : "Run auction closer now"}
      </button>
      <p role="status" className="text-sm text-secondary">
        {message}
      </p>
    </div>
  );
}

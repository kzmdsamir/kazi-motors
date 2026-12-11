"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { runSheetSyncAction } from "@/app/admin/actions/sync";
import { useLanguage } from "@/context/AppContext";

/**
 * "Sync now" trigger for the server sheet sync. No schedule exists —
 * each run is an explicit administrator action with an honest result.
 */
export function SyncTrigger() {
  const router = useRouter();
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  return (
    <div className="my-4 space-y-3 rounded-lg border border-subtle bg-surface p-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMessage(null);
            setFailed(false);
            try {
              const r = await runSheetSyncAction();
              setMessage(r.message);
              setFailed(!r.ok);
              if (r.ok) router.refresh();
            } finally {
              setBusy(false);
            }
          }}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {busy ? (bn ? "সিঙ্ক হচ্ছে…" : "Syncing…") : bn ? "এখনই সিঙ্ক" : "Sync now"}
        </button>
        <p className="text-xs text-muted">
          {bn
            ? "শুধু ম্যানুয়াল ট্রিগার — কোনো cron বা শিডিউল চালু নয়। লিংক-পাঠযোগ্য Google Sheets পড়ে, গোপনীয়তা স্ক্রাব প্রয়োগ করে, তারপর আপসার্ট করে; লক করা সারি কখনো ছোঁয়া হয় না এবং নতুন সারি মডারেশনের অপেক্ষায় থাকে।"
            : "Manual trigger only — no cron or scheduled job runs this. Reads the link-readable Google Sheets, applies the privacy scrub, then upserts; locked rows are never touched and new rows await moderation."}
        </p>
      </div>
      {message ? (
        <p
          role={failed ? "alert" : "status"}
          className={`text-sm ${failed ? "text-amber-400" : "text-secondary"}`}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}

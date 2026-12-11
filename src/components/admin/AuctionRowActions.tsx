"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "./ConfirmDialog";
import { cancelAuction, rescheduleAuction } from "@/app/admin/actions/auctions";
import { useLanguage } from "@/context/AppContext";

function dtLocal(iso: string): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date(iso))
    .replace(" ", "T");
}

/** Reschedule (scheduled/draft only) and cancel with confirmation + audit. */
export function AuctionRowActions({
  id,
  startsAt,
  endsAt,
}: {
  id: string;
  startsAt: string;
  endsAt: string;
}) {
  const router = useRouter();
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-3">
      <details className="rounded border border-subtle bg-canvas p-3">
        <summary className="cursor-pointer text-sm font-bold">
          {bn ? "সময় পরিবর্তন" : "Reschedule"}
        </summary>
        <form
          action={async (fd) => {
            setBusy(true);
            try {
              const r = await rescheduleAuction(fd);
              setMessage(r.message);
              if (r.ok) router.refresh();
            } finally {
              setBusy(false);
            }
          }}
          className="mt-3 space-y-2"
        >
          <input type="hidden" name="id" value={id} />
          <label className="block text-xs text-muted">
            {bn ? "শুরু (ঢাকা)" : "Starts (Dhaka)"}
            <input
              type="datetime-local"
              name="starts_at"
              defaultValue={dtLocal(startsAt)}
              required
              className="mt-1 w-full rounded border border-subtle bg-surface px-2 py-1.5 text-sm text-primary"
            />
          </label>
          <label className="block text-xs text-muted">
            {bn ? "শেষ (ঢাকা)" : "Ends (Dhaka)"}
            <input
              type="datetime-local"
              name="ends_at"
              defaultValue={dtLocal(endsAt)}
              required
              className="mt-1 w-full rounded border border-subtle bg-surface px-2 py-1.5 text-sm text-primary"
            />
          </label>
          <button
            disabled={busy}
            className="rounded bg-red-600 px-3 py-1.5 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? (bn ? "সংরক্ষণ হচ্ছে…" : "Saving…") : bn ? "সময়সূচী সংরক্ষণ" : "Save schedule"}
          </button>
        </form>
      </details>
      <ConfirmDialog
        label={bn ? "নিলাম বাতিল" : "Cancel auction"}
        description={bn ? "নিলাম শেষ হওয়ার আগেই থেমে যায়। কোনো রেকর্ড বা বিড মুছে ফেলা হয় না, এবং কার্যক্রম অডিট হয়। শেষ হওয়া নিলাম বাতিল করা যায় না।" : "The auction stops before it finishes. No record or bid is deleted, and the action is audited. Finished auctions cannot be cancelled."}
        onConfirm={async () => {
          const fd = new FormData();
          fd.set("id", id);
          const r = await cancelAuction(fd);
          setMessage(r.message);
          if (r.ok) router.refresh();
        }}
      />
      <p role="status" className="text-xs text-secondary">
        {message}
      </p>
    </div>
  );
}

"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "./ConfirmDialog";
import { cancelAuction, rescheduleAuction } from "@/app/admin/actions/auctions";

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
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="space-y-3">
      <details className="rounded border border-subtle bg-canvas p-3">
        <summary className="cursor-pointer text-sm font-bold">
          Reschedule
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
            Starts (Dhaka)
            <input
              type="datetime-local"
              name="starts_at"
              defaultValue={dtLocal(startsAt)}
              required
              className="mt-1 w-full rounded border border-subtle bg-surface px-2 py-1.5 text-sm text-primary"
            />
          </label>
          <label className="block text-xs text-muted">
            Ends (Dhaka)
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
            {busy ? "Saving…" : "Save schedule"}
          </button>
        </form>
      </details>
      <ConfirmDialog
        label="Cancel auction"
        description="The auction stops before it finishes. No record or bid is deleted, and the action is audited. Finished auctions cannot be cancelled."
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

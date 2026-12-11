"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAuction } from "@/app/admin/actions/auctions";
import { useLanguage } from "@/context/AppContext";

type VehicleOption = { id: string; year: number; make: string; model: string };

/** Create/schedule form with honest success/failure feedback. */
export function AuctionCreateForm({ vehicles }: { vehicles: VehicleOption[] }) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  return (
    <form
      action={async (fd) => {
        setBusy(true);
        setMessage(null);
        try {
          const r = await createAuction(fd);
          setMessage(r.message);
          if (r.ok) router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className="mt-4 grid max-w-3xl gap-4 rounded-lg border border-subtle bg-surface p-4 sm:grid-cols-2"
    >
      <label className="text-sm sm:col-span-2">
        {bn ? "গাড়ি (শুধু প্রকাশিত)" : "Vehicle (published only)"}
        <select
          name="vehicle"
          required
          className="mt-1 w-full rounded-md border border-subtle bg-canvas px-3 py-2 text-primary"
        >
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.year} {v.make} {v.model}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        {bn ? "শুরুর দাম (BDT)" : "Starting price (BDT)"}
        <input
          name="starting"
          inputMode="numeric"
          pattern="[0-9]{1,9}"
          required
          placeholder="500000"
          className="mt-1 w-full rounded-md border border-subtle bg-canvas px-3 py-2 font-mono"
        />
      </label>
      <label className="text-sm">
        {bn ? "রিজার্ভ (BDT, ঐচ্ছিক — ব্যক্তিগত)" : "Reserve (BDT, optional — private)"}
        <input
          name="reserve"
          inputMode="numeric"
          pattern="[0-9]{1,9}"
          placeholder={bn ? "রিজার্ভ না থাকলে খালি রাখুন" : "Leave empty for no reserve"}
          className="mt-1 w-full rounded-md border border-subtle bg-canvas px-3 py-2 font-mono"
        />
      </label>
      <label className="text-sm">
        {bn ? "বিড বৃদ্ধি (BDT, ডিফল্ট ৫০০০)" : "Bid increment (BDT, default 5000)"}
        <input
          name="min_increment"
          inputMode="numeric"
          pattern="[0-9]{1,9}"
          placeholder="5000"
          className="mt-1 w-full rounded-md border border-subtle bg-canvas px-3 py-2 font-mono"
        />
      </label>
      <div />
      <label className="text-sm">
        {bn ? "শুরু (ঢাকা সময়)" : "Starts (Dhaka time)"}
        <input
          type="datetime-local"
          name="starts_at"
          required
          className="mt-1 w-full rounded-md border border-subtle bg-canvas px-3 py-2"
        />
      </label>
      <label className="text-sm">
        {bn ? "শেষ (ঢাকা সময়)" : "Ends (Dhaka time)"}
        <input
          type="datetime-local"
          name="ends_at"
          required
          className="mt-1 w-full rounded-md border border-subtle bg-canvas px-3 py-2"
        />
      </label>
      <div className="sm:col-span-2">
        <button
          disabled={busy}
          className="rounded-md bg-red-600 px-5 py-2.5 font-bold text-white disabled:opacity-50"
        >
          {busy ? (bn ? "নির্ধারণ হচ্ছে…" : "Scheduling…") : bn ? "নিলাম নির্ধারণ" : "Schedule auction"}
        </button>
        <p role="status" className="mt-2 text-sm text-secondary">
          {message}
        </p>
        <p className="mt-1 text-xs text-muted">
          {bn
            ? "নিলাম নির্ধারিত সময়ে স্বয়ংক্রিয়ভাবে লাইভ হয় এবং শেষ সময়ে স্বয়ংক্রিয়ভাবে বন্ধ হয় (অ্যান্টি-স্নাইপিং এটি বাড়াতে পারে)। রিজার্ভ কখনো পাবলিকভাবে দেখানো হয় না।"
            : "The auction goes live automatically at its start time and closes automatically at its end time (anti-sniping may extend it). Reserve is never shown publicly."}
        </p>
      </div>
    </form>
  );
}

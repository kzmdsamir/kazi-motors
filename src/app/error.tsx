"use client";

import { BrandedError } from "@/components/BrandedError";
import { WHATSAPP_LINK } from "@/lib/config/contact";
import { useLanguage } from "@/context/AppContext";

/** Branded route error page with a retry and a WhatsApp fallback. */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { lang } = useLanguage();
  const bn = lang === "bn";
  return (
    <BrandedError
      code={bn ? "কিছু একটা সমস্যা হয়েছে" : "Something went wrong"}
      title={bn ? "এই পাতাটি সমস্যায় পড়েছে" : "This page hit a bump"}
      copy={bn ? "পাতাটি লোড হয়নি। আপনার সংরক্ষিত গাড়ি ও অনুসন্ধান তালিকা এই ডিভাইসে আছে — আবার চেষ্টা করুন, অথবা WhatsApp-এ বার্তা দিন — আমরা সাহায্য করব।" : "The page could not load. Your saved cars and enquiry list are still on this device — try again, or message us on WhatsApp and we will help."}
      action={
        <>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg border border-subtle bg-surface px-5 py-3 text-sm font-bold text-primary transition hover:border-crimson"
          >
            {bn ? "আবার চেষ্টা" : "Try again"}
          </button>
          <a
            href={WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-live px-5 py-3 text-sm font-extrabold text-white transition hover:brightness-110"
          >
            {bn ? "WhatsApp-এ বার্তা" : "WhatsApp us"}
          </a>
          {error.digest ? (
            <span className="w-full font-mono text-xs text-muted">
              {bn ? "ত্রুটি রেফ:" : "Error ref:"} {error.digest}
            </span>
          ) : null}
        </>
      }
    />
  );
}

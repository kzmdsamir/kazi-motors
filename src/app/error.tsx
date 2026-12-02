"use client";

import { BrandedError } from "@/components/BrandedError";
import { WHATSAPP_LINK } from "@/lib/config/contact";

/** Branded route error page with a retry and a WhatsApp fallback. */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <BrandedError
      code="Something went wrong"
      title="This page hit a bump"
      copy="The page could not load. Your saved cars and enquiry list are still on this device — try again, or message us on WhatsApp and we will help."
      action={
        <>
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-lg border border-subtle bg-surface px-5 py-3 text-sm font-bold text-primary transition hover:border-crimson"
          >
            Try again
          </button>
          <a
            href={WHATSAPP_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-live px-5 py-3 text-sm font-extrabold text-white transition hover:brightness-110"
          >
            WhatsApp us
          </a>
          {error.digest ? (
            <span className="w-full font-mono text-xs text-muted">
              Error ref: {error.digest}
            </span>
          ) : null}
        </>
      }
    />
  );
}

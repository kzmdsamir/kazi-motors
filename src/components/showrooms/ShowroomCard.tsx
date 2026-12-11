import Link from "next/link";
import type { Showroom } from "@/lib/types";
import { formatRating } from "@/lib/format";
import { showroomInquiryLink } from "@/lib/whatsapp";
import { T } from "@/components/T";

const FILLER_WORDS =
  /^(car|cars|motor|motors|auto|automobile|automobiles|showroom|trading|traders|enterprise|bd|dhaka|the)$/i;

/** First letters of the two most distinctive words, e.g. "Uttara Motors" -> "UM". */
export function showroomInitials(name: string): string {
  const words = name
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const distinctive = words.filter((w) => !FILLER_WORDS.test(w));
  const use = distinctive.length > 0 ? distinctive : words;
  if (use.length >= 2) return (use[0][0] + use[1][0]).toUpperCase();
  if (use.length === 1) return use[0].slice(0, 2).toUpperCase();
  return "KZ";
}

/**
 * Showroom directory card (design skill §3G, adapted to the real data).
 * When a showroom has a photo (from the sheet's Image column) it is shown
 * as the card banner; otherwise the visual is a name-initial monogram —
 * never a fake image. No verified badge exists (no verification data),
 * and no showroom has any listed vehicle, so the inventory line is the
 * honest zero state.
 */
export function ShowroomCard({ showroom }: { showroom: Showroom }) {
  const initials = showroomInitials(showroom.name);
  const rating = formatRating(showroom.ratingValue, showroom.ratingCount);

  return (
    <article className="flex flex-col overflow-hidden rounded-lg border border-subtle bg-surface transition hover:border-crimson/60">
      {/* Banner: real photo when the sheet provides one, monogram header otherwise */}
      <div className="relative h-28 bg-canvas">
        {showroom.image ? (
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={showroom.image}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"
            />
          </div>
        ) : (
          <div className="bg-tech-grid flex h-full items-center px-5">
            <span
              aria-hidden="true"
              className="text-4xl font-extrabold tracking-tight text-primary/90"
            >
              {initials}
            </span>
          </div>
        )}
        <span
          aria-hidden="true"
          className="absolute -bottom-7 right-5 flex h-14 w-14 items-center justify-center rounded-full bg-elevated text-lg font-extrabold text-white ring-2 ring-crimson"
        >
          {initials}
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-10">
        <h3 className="text-base font-bold leading-snug text-primary">
          <Link
            href={`/showrooms/${showroom.slug}`}
            className="hover:text-crimson-hover hover:underline"
          >
            {showroom.name}
          </Link>
        </h3>

        <p className="mt-1 text-[13px] font-medium text-secondary">
          {showroom.sector}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded border border-subtle bg-elevated px-2 py-0.5 text-xs font-semibold text-secondary">
            {showroom.type}
          </span>
          <span className="text-xs font-medium text-secondary tabular-nums">
            {rating === "Not rated" ? (
              <T en="Not rated" bn="রেটিং নেই" />
            ) : (
              <>
                <span className="text-amber-400">★</span> {rating}
              </>
            )}
          </span>
        </div>

        {showroom.hours ? (
          <p className="mt-3 text-xs text-muted">{showroom.hours}</p>
        ) : null}

        {/* Count of public listings only; never includes tenant drafts. */}
        <p className="mt-3 border-t border-subtle pt-3 text-[13px] text-muted">
          {showroom.vehicleCount ? (
            <T en={`${showroom.vehicleCount} publicly listed cars`} bn={`${showroom.vehicleCount} টি প্রকাশিত গাড়ি`} />
          ) : (
            <T en="No cars listed yet" bn="এখনো কোনো গাড়ি তালিকাভুক্ত নেই" />
          )}
        </p>

        {/* Enquiries go through KZ MOTORS WhatsApp only — showroom phone
            numbers and street addresses are never published. */}
        <a
          href={showroomInquiryLink(showroom)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-live px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#059669]"
        >
          <T en="Enquire on WhatsApp" bn="WhatsApp-এ জিজ্ঞাসা করুন" />
        </a>

        <Link
          href={`/showrooms/${showroom.slug}`}
          className="mt-2.5 inline-flex items-center justify-center rounded-md bg-crimson px-4 py-2.5 text-sm font-bold text-white transition hover:bg-crimson-hover"
        >
          <T en="View showroom" bn="শোরুম দেখুন" />
        </Link>
      </div>
    </article>
  );
}

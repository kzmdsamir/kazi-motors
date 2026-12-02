import { WHATSAPP_NUMBER } from "./config/contact";
import { formatBDT } from "./format";
import type { Showroom, Vehicle } from "./types";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://kazi-motors-app.vercel.app";

function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** wa.me link for an arbitrary prefilled message. */
export function waLink(message: string): string {
  return `https://wa.me/${digitsOnly(WHATSAPP_NUMBER)}?text=${encodeURIComponent(
    message,
  )}`;
}

/** Prefilled buyer enquiry for a vehicle listing. */
export function vehicleInquiryLink(v: Vehicle): string {
  const canonical = `${SITE_URL}/cars/${v.slug}`;
  return waLink(
    `Hello KZ MOTORS, I am interested in the ${v.year} ${v.make} ${v.model} ` +
      `(Ref: ${v.id}, ${formatBDT(v.askingPrice)}) listed on your website: ${canonical}. ` +
      `Please share more details.`,
  );
}

/** Prefilled enquiry about a partner showroom. Sector only — never the
 *  showroom's street address or phone number. */
export function showroomInquiryLink(s: Showroom): string {
  const canonical = `${SITE_URL}/showrooms/${s.slug}`;
  return waLink(
    `Hello KZ MOTORS, I am interested in ${s.name} (${s.sector}, Uttara, Dhaka) ` +
      `listed on your website: ${canonical}. Please share more details.`,
  );
}

/**
 * Prefilled WhatsApp enquiry for a parts list: part names x quantities
 * plus any chassis-number requests. Built from the buyer's own list —
 * nothing invented.
 */
export function partsEnquiryLink(
  parts: { name: string; qty: number }[],
  requests: { chassis: string; model: string; part: string }[],
): string {
  const lines = ["Hello KZ MOTORS, I would like to enquire about these parts:"];
  for (const part of parts) {
    lines.push(`- ${part.name} x${part.qty}`);
  }
  for (const r of requests) {
    lines.push(`- Chassis request: ${r.part} for ${r.model} (chassis ${r.chassis})`);
  }
  lines.push("Please confirm price and fitment for each item. Thank you.");
  return waLink(lines.join("\n"));
}

/** Generic enquiry link (uses the standard general-inquiry message). */
export function generalInquiryLink(): string {
  return waLink(
    "Hello KZ MOTORS, I have a general enquiry about your cars and showrooms. Please share more details.",
  );
}

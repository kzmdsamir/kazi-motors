/**
 * KZ MOTORS public contact details.
 *
 * WHATSAPP_NUMBER is the KZ Motors business WhatsApp (01625222458).
 * The personal number 01884382430 must NEVER appear in public data or
 * generated JSON — see `scripts/sync-sheets.mjs` privacy scrub.
 */

export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "+8801625222458";

function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** Derived from WHATSAPP_NUMBER so an env override applies everywhere. */
export const WHATSAPP_LINK = `https://wa.me/${digitsOnly(WHATSAPP_NUMBER)}`;

export const SELL_YOUR_CAR_MESSAGE =
  "Hello KZ MOTORS, I would like to sell my car. Please guide me through the process.";

export const GENERAL_INQUIRY_MESSAGE =
  "Hello KZ MOTORS, I have a general enquiry about your cars and showrooms. Please share more details.";

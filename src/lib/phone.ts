/**
 * Bangladeshi phone-number sanitiser for `tel:` links.
 *
 * Source data (Google Maps directory import) contains annotated numbers
 * such as "01678693673 For d listing: 0258951882" or "01710111021 /
 * 01910111000 / 01910000111 site gives all three". The old code only
 * stripped spaces/parens/dashes, producing garbage hrefs like
 * `tel:01678693673Fordlisting:0258951882`.
 *
 * Rules:
 * - Extract the FIRST valid number only: a Bangladeshi mobile
 *   (`01` + 9 digits) or a Dhaka landline (`02` + 7–8 digits), with an
 *   optional `+880` country prefix.
 * - Return null when no valid number exists — callers must then render
 *   the raw string as plain text with NO tel: link.
 * - The display text is always the original string, unchanged.
 */

/** First valid Bangladeshi mobile/landline in `raw`, or null. */
export function firstDialableNumber(raw: string | null | undefined): string | null {
  if (!raw) return null;
  // +8801XXXXXXXXX / 01XXXXXXXXX (mobile, 11 digits starting 01)
  const mobile = raw.match(/\+?880?1[3-9]\d{8}/) ?? raw.match(/01[3-9]\d{8}/);
  if (mobile) {
    const digits = mobile[0].replace(/\D/g, "");
    // Normalise to the national form the dialler expects.
    if (digits.startsWith("880")) return `+${digits}`;
    return digits;
  }
  // Dhaka landline: 02 + 7-8 digits (may be written "02-XXXXXXX").
  const landline = raw.match(/02[\s-]?\d{7,8}/);
  if (landline) return landline[0].replace(/[\s-]/g, "");
  return null;
}

/** `tel:` href for the first valid number in `raw`, or null (no link). */
export function telHref(raw: string | null | undefined): string | null {
  const n = firstDialableNumber(raw);
  return n ? `tel:${n}` : null;
}

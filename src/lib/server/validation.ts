/** Dependency-free, fail-closed validation for public content. Never log input. */
const identifiers = /(?:\+?88)?01[3-9]\d{8}|\b[A-Z]{2,4}\d{2}-\d{6,8}\b|Dhaka\s*Metro[ -]|(?:chassis|engine number|registered owner|registration no|floor price)\s*[:=]/i;
export function publicText(value: unknown, max = 500): string {
  // Exact private names/identifiers are owner-side config, never source literals.
  let denylist: unknown;
  try { denylist = JSON.parse(process.env.PRIVACY_DENYLIST_JSON ?? 'null'); } catch { throw new Error('Privacy configuration unavailable'); }
  if (!Array.isArray(denylist) || denylist.length === 0 || denylist.some(v => typeof v !== 'string' || !v.trim())) throw new Error('Privacy configuration unavailable');
  if (typeof value === 'string' && denylist.some(v => value.toLowerCase().includes(v.toLowerCase()))) throw new Error('Invalid public text');
  if (typeof value !== "string" || !value.trim() || value.length > max || identifiers.test(value) || /[<>\x00-\x08]/.test(value)) {
    throw new Error("Invalid public text");
  }
  return value.trim();
}
export function uuid(value: unknown): string {
  if (typeof value !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) throw new Error("Invalid identifier");
  return value;
}
export function imageInput(file: File, alt: unknown, reviewed: unknown) {
  const text = publicText(alt, 180);
  if (reviewed !== true) throw new Error("Confirm image has no people, private paperwork, chassis/engine numbers or personal contact details (plates in photos are permitted)");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size < 12 || file.size > 5 * 1024 * 1024) throw new Error("Invalid image (maximum 5 MB)");
  return text;
}

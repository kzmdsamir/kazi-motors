/**
 * KZ MOTORS marketplace — shared data shapes.
 *
 * These interfaces are the contract other agents code against.
 * Do not rename fields. Data comes from Google Sheets via
 * `scripts/sync-sheets.mjs` and is stored in `src/data/*.json`.
 */

export interface Showroom {
  slug: string;
  name: string;
  sector: string;
  /**
   * Street address and phone number are NOT carried in the public JSON
   * (or in any public read of this type): they stay in the Google Sheet /
   * database only. Kept as optional fields so older rows and the DB
   * mapping still type-check; public code must never render them.
   */
  address?: string | null;
  type: string;
  phone?: string | null;
  ratingValue: number | null;
  ratingCount: number | null;
  hours: string | null;
  source: string;
  notes: string | null;
  /**
   * Direct image URL resolved from the sheet's Image column by
   * scripts/sync-sheets.mjs (a Maps link is resolved to its embedded lh3
   * photo URL there — never stored raw). "" = no photo in the sheet.
   */
  image: string;
  vehicleCount: number;
  auctionCount: number;
}

export interface VehiclePhoto {
  src: string;
  /** Verified contents of the photo (from the photo manifest), never the filename. */
  view: string;
  category: "exterior" | "interior";
  width: number;
  height: number;
}

export interface Vehicle {
  id: string;
  slug: string;
  make: string;
  model: string;
  year: number;
  regYear: number;
  regNo: string;
  colour: string;
  askingPrice: number;
  mileageKm: number | null;
  engineCc: number;
  fuel: string;
  fuelDetail: string;
  papers: string;
  taxTokenExpired: boolean;
  fitnessValidTo: string | null;
  condition: "Used";
  transmission: string | null;
  bodyType: string;
  location: string;
  seller: string;
  status: "Available";
  listedDate: string;
  highlights: string[];
  /** Verified photos (empty = honest "Photos coming soon" state). */
  photos: VehiclePhoto[];
}

export interface Auction {
  id: string;
  slug: string;
  vehicleId: string;
  status: "live" | "upcoming" | "ended" | "sold";
  endsAt: string | null;
  currentBid: number | null;
  startingPrice: number | null;
  noReserve: boolean;
  bidCount: number;
}

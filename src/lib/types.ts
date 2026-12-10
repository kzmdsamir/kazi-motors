/**
 * KZ MOTORS marketplace — shared data shapes.
 *
 * These interfaces are the contract other agents code against.
 * Public-only shapes: private fields must never be reintroduced. Data comes via
 * `scripts/sync-sheets.mjs` and is stored in `src/data/*.json`.
 */

export interface Showroom {
  slug: string;
  name: string;
  sector: string;
  type: string;
  ratingValue: number | null;
  ratingCount: number | null;
  hours: string | null;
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
  regYear: number | null;
  colour: string;
  askingPrice: number | null;
  mileageKm: number | null;
  engineCc: number | null;
  fuel: string;
  fuelDetail: string;
  papers: string;
  taxTokenExpired: boolean;
  taxTokenValidTo?: string | null;
  cngValidTo?: string | null;
  fitnessValidTo: string | null;
  condition: "Used" | "Reconditioned" | "Brand New";
  transmission: string | null;
  bodyType: string;
  location: string;
  seller: string;
  showroomSlug?: string | null;
  status: "Available";
  listedDate: string;
  highlights: string[];
  /** Verified photos (empty = honest "Photos coming soon" state). */
  photos: VehiclePhoto[];
}

export interface Auction {
  id: string;
  /** Public detail URL slug (the auction id). */
  slug: string;
  vehicleId: string;
  vehicleSlug: string;
  vehicleTitle: string;
  showroomSlug: string | null;
  showroomName: string | null;
  status: "scheduled" | "live" | "ending_soon" | "sold" | "ended";
  startsAt: string;
  endsAt: string;
  currentBid: number | null;
  startingPrice: number;
  minIncrement: number;
  bidCount: number;
}

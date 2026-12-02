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
  address: string;
  type: string;
  phone: string | null;
  ratingValue: number | null;
  ratingCount: number | null;
  hours: string | null;
  source: string;
  notes: string | null;
  vehicleCount: number;
  auctionCount: number;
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
  floorPriceLabel: string;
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
  clicks14d: number;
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

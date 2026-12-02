import showroomsData from "../data/showrooms.json";
import vehiclesData from "../data/vehicles.json";
import type { Auction, Showroom, Vehicle } from "./types";

export const showrooms: Showroom[] = showroomsData as Showroom[];
export const vehicles: Vehicle[] = vehiclesData as Vehicle[];

export function getShowrooms(): Showroom[] {
  return [...showrooms];
}

export function getShowroomBySlug(slug: string): Showroom | undefined {
  return showrooms.find((s) => s.slug === slug);
}

export function getVehicles(): Vehicle[] {
  return [...vehicles];
}

export function getVehicleBySlug(slug: string): Vehicle | undefined {
  return vehicles.find((v) => v.slug === slug);
}

/** Most-clicked vehicles first (clicks in the last 14 days). */
export function getTrendingVehicles(): Vehicle[] {
  return [...vehicles].sort((a, b) => b.clicks14d - a.clicks14d);
}

/** Newest listings first (by listedDate). */
export function getRecentlyListed(): Vehicle[] {
  return [...vehicles].sort((a, b) => b.listedDate.localeCompare(a.listedDate));
}

/** Unique makes across the vehicle inventory. */
export function getBrands(): string[] {
  return [...new Set(vehicles.map((v) => v.make))];
}

/** Unique body types across the vehicle inventory. */
export function getCategories(): string[] {
  return [...new Set(vehicles.map((v) => v.bodyType))];
}

export function getCounts(): {
  showrooms: number;
  vehicles: number;
  auctions: number;
  liveAuctions: number;
} {
  return {
    showrooms: showrooms.length,
    vehicles: vehicles.length,
    auctions: 0,
    liveAuctions: 0,
  };
}

/**
 * No auctions exist yet — the marketplace has no auction data source.
 * Returns an empty array until a real auction feed is wired up.
 * Never return mock or invented auctions.
 */
export function getLiveAuctions(): Auction[] {
  return [];
}

/**
 * First `n` showrooms in sheet order. There is no "featured" flag in the
 * source sheet, so "featured" here means the first rows of the directory —
 * it is NOT a curated or paid ranking.
 */
export function getFeaturedShowrooms(n: number): Showroom[] {
  return showrooms.slice(0, n);
}

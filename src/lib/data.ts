import showroomsData from "../data/showrooms.json";
import vehiclesData from "../data/vehicles.json";
import type { Auction, Showroom, Vehicle, VehiclePhoto } from "./types";
import { createClient as createSupabase } from "@supabase/supabase-js";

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

/**
 * "Trending" = most recently listed first. There is no analytics on the
 * site (by design — zero trackers), so no click counts exist to rank by;
 * the old clicks14d figures had no verifiable source and were removed.
 */
export function getTrendingVehicles(): Vehicle[] {
  return getRecentlyListed();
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

// ---------------------------------------------------------------------------
// Supabase-first reads with local-JSON fallback (Phase C).
//
// Server pages use the `*Async` functions below. They prefer Supabase
// when NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY are set,
// BUT they fall back to the verified local JSON whenever the Supabase
// query errors OR returns empty — the tables may not exist yet and the
// seed may not have been run when this deploys. The live site must never
// render zero cars/showrooms because the database is not populated yet.
// This fallback is mandatory, not a convenience.
// ---------------------------------------------------------------------------

type DbShowroomRow = {
  slug: string;
  name: string;
  sector: string;
  address: string;
  type: string;
  phone: string | null;
  rating_value: number | null;
  rating_count: number | null;
  hours: string | null;
  source: string | null;
  notes: string | null;
  // No `image` column exists in the showrooms table yet; images come
  // from the local JSON (sheet Image column) via the fallback path.
  image?: string | null;
};

type DbVehicleRow = {
  id: string;
  external_id: string | null;
  slug: string;
  make: string;
  model: string;
  year: number;
  reg_year: number | null;
  reg_no: string | null;
  colour: string | null;
  asking_price: number | null;
  mileage_km: number | null;
  engine_cc: number | null;
  fuel: string | null;
  fuel_detail: string | null;
  papers: string | null;
  tax_token_expired: boolean | null;
  fitness_valid_to: string | null;
  condition: string | null;
  transmission: string | null;
  body_type: string | null;
  location: string | null;
  highlights: string[] | null;
  listed_date: string | null;
};

type DbImageRow = {
  vehicle_id: string;
  storage_path: string;
  view: string;
  category: string;
  sort_order: number;
  width: number | null;
  height: number | null;
};

function supabasePublic() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createSupabase(url, anonKey);
}

function mapShowroomRow(r: DbShowroomRow): Showroom {
  return {
    slug: r.slug,
    name: r.name,
    sector: r.sector,
    // PRIVACY: the DB row's street address and phone number are NEVER
    // copied into the public Showroom — they stay in the database only,
    // exactly like the sheet columns never reach the public JSON.
    address: undefined,
    type: r.type,
    phone: null,
    ratingValue: r.rating_value,
    ratingCount: r.rating_count,
    hours: r.hours,
    source: r.source ?? "Google",
    notes: r.notes,
    image: r.image ?? "",
    vehicleCount: 0,
    auctionCount: 0,
  };
}

function mapVehicleRow(
  r: DbVehicleRow,
  images: DbImageRow[],
): Vehicle {
  const photos: VehiclePhoto[] = images
    .filter((img) => img.vehicle_id === r.id)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({
      src: img.storage_path,
      view: img.view,
      category:
        img.category === "interior" ? "interior" : ("exterior" as const),
      width: img.width ?? 960,
      height: img.height ?? 540,
    }));
  return {
    id: r.external_id ?? r.slug,
    slug: r.slug,
    make: r.make,
    model: r.model,
    year: r.year,
    regYear: r.reg_year ?? r.year,
    regNo: r.reg_no ?? "",
    colour: r.colour ?? "",
    askingPrice: r.asking_price ?? 0,
    mileageKm: r.mileage_km,
    engineCc: r.engine_cc ?? 0,
    fuel: r.fuel ?? "",
    fuelDetail: r.fuel_detail ?? "",
    papers: r.papers ?? "",
    taxTokenExpired: r.tax_token_expired ?? false,
    fitnessValidTo: r.fitness_valid_to,
    condition: "Used",
    transmission: r.transmission,
    bodyType: r.body_type ?? "",
    location: r.location ?? "",
    seller: "KZ Motors",
    status: "Available",
    listedDate: r.listed_date ?? "",
    highlights: r.highlights ?? [],
    photos,
  };
}

async function fetchVehiclesFromDb(): Promise<Vehicle[] | null> {
  const db = supabasePublic();
  if (!db) return null;
  const { data, error } = await db
    .from("vehicles")
    .select("*")
    .eq("status", "published")
    .order("listed_date", { ascending: false });
  if (error || !data || data.length === 0) {
    if (error) console.warn("[data] Supabase vehicles query failed, using local JSON:", error.message);
    return null;
  }
  const ids = (data as DbVehicleRow[]).map((v) => v.id);
  const { data: imgs } = await db
    .from("vehicle_images")
    .select("*")
    .in("vehicle_id", ids)
    .order("sort_order", { ascending: true });
  const rows = data as DbVehicleRow[];
  return rows.map((r) => mapVehicleRow(r, (imgs ?? []) as DbImageRow[]));
}

async function fetchShowroomsFromDb(): Promise<Showroom[] | null> {
  const db = supabasePublic();
  if (!db) return null;
  const { data, error } = await db
    .from("showrooms")
    .select("*")
    .in("status", ["listed", "verified"])
    .order("name", { ascending: true });
  if (error || !data || data.length === 0) {
    if (error) console.warn("[data] Supabase showrooms query failed, using local JSON:", error.message);
    return null;
  }
  return (data as DbShowroomRow[]).map(mapShowroomRow);
}

/** Supabase-first, local-JSON fallback. Never returns an empty list. */
export async function getVehiclesAsync(): Promise<Vehicle[]> {
  return (await fetchVehiclesFromDb()) ?? getVehicles();
}

/** Supabase-first, local-JSON fallback. Never returns an empty list. */
export async function getShowroomsAsync(): Promise<Showroom[]> {
  const rows = (await fetchShowroomsFromDb()) ?? getShowrooms();
  // Showroom photos come from the sheet-synced local JSON — the Supabase
  // showrooms table has no `image` column yet, so DB rows carry "".
  // Overlay the local image by slug so the detail hero can use it.
  const localImages = new Map(getShowrooms().map((s) => [s.slug, s.image]));
  return rows.map((s) => ({
    ...s,
    image: localImages.get(s.slug) ?? s.image ?? "",
  }));
}

export async function getVehicleBySlugAsync(
  slug: string,
): Promise<Vehicle | undefined> {
  const all = await getVehiclesAsync();
  return all.find((v) => v.slug === slug);
}

export async function getShowroomBySlugAsync(
  slug: string,
): Promise<Showroom | undefined> {
  const all = await getShowroomsAsync();
  return all.find((s) => s.slug === slug);
}

export async function getTrendingVehiclesAsync(): Promise<Vehicle[]> {
  const all = await getVehiclesAsync();
  return [...all].sort((a, b) => b.listedDate.localeCompare(a.listedDate));
}

export async function getRecentlyListedAsync(): Promise<Vehicle[]> {
  return getTrendingVehiclesAsync();
}

export async function getFeaturedShowroomsAsync(n: number): Promise<Showroom[]> {
  const all = await getShowroomsAsync();
  return all.slice(0, n);
}

export async function getCountsAsync(): Promise<{
  showrooms: number;
  vehicles: number;
  auctions: number;
  liveAuctions: number;
}> {
  const [s, v] = await Promise.all([getShowroomsAsync(), getVehiclesAsync()]);
  return { showrooms: s.length, vehicles: v.length, auctions: 0, liveAuctions: 0 };
}

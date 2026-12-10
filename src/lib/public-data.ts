import type { Vehicle, Showroom, VehiclePhoto } from './types';
/** Runtime allowlists, not type assertions: even an accidentally expanded JSON
 * row cannot carry private columns into an RSC payload or a client import. */
function pick<T>(row: object, keys: readonly string[]): T {
  const source = row as Record<string, unknown>;
  return Object.fromEntries(keys.map(key => [key, source[key]])) as T;
}
const vehicleKeys = ['id','slug','make','model','year','regYear','colour','askingPrice',
  'mileageKm','engineCc','fuel','fuelDetail','papers','taxTokenExpired','taxTokenValidTo','cngValidTo','fitnessValidTo',
  'condition','transmission','bodyType','location','showroomSlug','seller','status','listedDate','highlights'] as const;
const showroomKeys = ['slug','name','sector','type','ratingValue','ratingCount','hours',
  'image','vehicleCount','auctionCount'] as const;
export function publicVehicle(row: Vehicle): Vehicle {
  return { ...pick<Vehicle>(row, vehicleKeys), photos: row.photos.map(photo =>
    pick<VehiclePhoto>(photo, ['src','view','category','width','height'])) };
}
export function publicShowroom(row: Showroom): Showroom {
  return pick<Showroom>(row, showroomKeys);
}

/**
 * Distance, privacy-first (ADR-003).
 *
 * Users only ever see a coarse distance band, never an exact number of
 * kilometres. Exact numbers let an attacker triangulate where someone lives
 * by checking the distance from several points.
 */
import { getPlace, PLACES } from '../domain/places';

const EARTH_RADIUS_KM = 6371;

export type Point = { lat: number; lng: number };

/** Great-circle distance between two points on Earth (haversine formula). */
export function haversineKm(a: Point, b: Point): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Distance between two town centroids. */
export function distanceKm(fromTownId: string, toTownId: string): number {
  if (fromTownId === toTownId) return 0;
  return haversineKm(getPlace(fromTownId), getPlace(toTownId));
}

/** How far a GPS reading may be from a town's centre and still count as that town. */
export const NEAREST_TOWN_MAX_KM = 40;

/**
 * The town we cover that is closest to a GPS reading, or null when every
 * town is further than `maxKm` (the person is outside the areas we cover).
 * Used only to suggest a town: the reading itself is never stored (ADR-003).
 */
export function nearestTown(point: Point, maxKm = NEAREST_TOWN_MAX_KM): { townId: string; km: number } | null {
  let best: { townId: string; km: number } | null = null;
  for (const place of PLACES) {
    const km = haversineKm(point, place);
    if (km <= maxKm && (!best || km < best.km)) best = { townId: place.id, km };
  }
  return best;
}

export type DistanceBand = {
  id: 'same-town' | 'near' | 'region' | 'far';
  label: string;
  /** 0..1, how much this distance helps a match. */
  score: number;
};

export function distanceBand(km: number): DistanceBand {
  if (km === 0) return { id: 'same-town', label: 'Same town', score: 1 };
  if (km <= 25) return { id: 'near', label: 'Under 25 km', score: 0.8 };
  if (km <= 60) return { id: 'region', label: `About ${Math.round(km / 10) * 10} km`, score: 0.55 };
  return { id: 'far', label: `${Math.floor(km / 50) * 50}+ km`, score: 0.2 };
}

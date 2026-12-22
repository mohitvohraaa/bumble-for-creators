/**
 * Distance, privacy-first (ADR-003).
 *
 * Users only ever see a coarse distance band, never an exact number of
 * kilometres. Exact numbers let an attacker triangulate where someone lives
 * by checking the distance from several points.
 */
import { getPlace, type Place, PLACES } from '../domain/places';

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
 * The town a GPS reading is most likely "in", or null when every town is
 * further than `maxKm`. Used only to suggest a town: the reading itself is
 * never stored (ADR-003).
 *
 * The closest town centre is often a small village on the edge of a city
 * (Cyber City in Gurugram is closer to a Delhi village than to Gurugram's
 * centre), so bigger towns count as closer: distance is divided by
 * 1 + log10(population / 1000). A town of 1 lakh counts as 3× closer, 10 lakh 4×.
 */
export function nearestTown(point: Point, maxKm = NEAREST_TOWN_MAX_KM): { townId: string; km: number } | null {
  type Candidate = { place: Place; km: number; weighted: number };
  let best: Candidate | null = null;
  let bestBig: Candidate | null = null;
  let insideMetro = false;
  for (const place of PLACES) {
    const km = haversineKm(point, place);
    if (km > maxKm) continue;
    const weighted = km / (1 + Math.log10(Math.max(place.population, 1000) / 1000));
    if (!best || weighted < best.weighted) best = { place, km, weighted };
    if (place.population >= CITY_MIN_POPULATION && (!bestBig || weighted < bestBig.weighted)) bestBig = { place, km, weighted };
    if (place.population >= METRO_MIN_POPULATION && km <= metroRadiusKm(place.population)) insideMetro = true;
  }
  if (!best) return null;
  // Inside a big city, old villages and small neighbourhoods don't count as towns:
  // Saket is "Delhi" and Sector 18 is "Noida", not the village next door.
  const pick = insideMetro && bestBig && best.place.population < SMALL_TOWN_MAX_POPULATION ? bestBig : best;
  return { townId: pick.place.id, km: pick.km };
}

/** Within reach of a city this big, small places give way to real towns. */
const METRO_MIN_POPULATION = 1_000_000;
/** "Small" includes towns with unknown population (0). */
const SMALL_TOWN_MAX_POPULATION = 100_000;
/** Inside a big city's reach, a small place gives way to the best town at least this big. */
const CITY_MIN_POPULATION = 250_000;
/** How far a big city reaches: about 10 km for 10 lakh people, 20 km for 1 crore. */
const metroRadiusKm = (population: number) => 10 * Math.log10(population / 100_000);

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

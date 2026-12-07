/**
 * Distance, privacy-first (ADR-003).
 *
 * Users only ever see a coarse distance band, never an exact number of
 * kilometres. Exact numbers let an attacker triangulate where someone lives
 * by checking the distance from several points.
 */
import { getPlace } from '../domain/places';

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance between two town centroids (haversine formula). */
export function distanceKm(fromTownId: string, toTownId: string): number {
  if (fromTownId === toTownId) return 0;
  const a = getPlace(fromTownId);
  const b = getPlace(toTownId);
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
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

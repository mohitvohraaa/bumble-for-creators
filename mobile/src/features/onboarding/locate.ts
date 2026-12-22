/**
 * "Use my current location": turns one GPS reading into the nearest town we
 * cover, so people don't have to search for it.
 *
 * Privacy (ADR-003): the reading never leaves this function. Only the town id
 * comes out; coordinates are never saved, sent to the server or shown.
 */
import * as Location from 'expo-location';

import { nearestTown } from '@/matching/geo';

export type LocateResult =
  | { kind: 'found'; townId: string }
  /** Too far from every town we cover. */
  | { kind: 'outside' }
  /** The person said no to location access. */
  | { kind: 'denied' }
  /** Location is switched off on the phone. */
  | { kind: 'off' }
  /** No reading in time, or something else went wrong. */
  | { kind: 'failed' };

/** A town needs only a rough fix: a recent one is fine, and we give up after this long. */
const LAST_KNOWN_MAX_AGE_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 15 * 1000;

export async function locateTown(): Promise<LocateResult> {
  try {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return { kind: 'denied' };
    if (!(await Location.hasServicesEnabledAsync())) return { kind: 'off' };

    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS })) ??
      (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), TIMEOUT_MS));
    if (!position) return { kind: 'failed' };

    const near = nearestTown({ lat: position.coords.latitude, lng: position.coords.longitude });
    return near ? { kind: 'found', townId: near.townId } : { kind: 'outside' };
  } catch {
    return { kind: 'failed' };
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);
}

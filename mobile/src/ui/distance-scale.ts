/**
 * The maths behind the distance slider, kept apart from the UI so it can be
 * unit-tested in plain Node.
 *
 * The scale is not linear: the slider's position is squared, so the left
 * third covers 2–20 km (where most people choose, 1 km at a time) and the
 * right half 50–200 km (5 or 10 km at a time).
 */
export const DISTANCE_MIN_KM = 2;
export const DISTANCE_MAX_KM = 200;

/** Small marks on the track, with a light haptic tick when you pass one. */
export const DISTANCE_MILESTONES_KM = [10, 25, 50, 100, 150] as const;

/** What "increase" and "decrease" move through for screen readers. */
const STEPS_KM = [2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 175, 200];

const SPAN = DISTANCE_MAX_KM - DISTANCE_MIN_KM;

export function clampKm(km: number): number {
  return Math.min(DISTANCE_MAX_KM, Math.max(DISTANCE_MIN_KM, km));
}

/** Round to a number people would pick: 1 km under 20, 5 km under 100, then 10 km. */
function roundKm(km: number): number {
  const step = km < 20 ? 1 : km < 100 ? 5 : 10;
  return clampKm(Math.round(km / step) * step);
}

/** Slider position (0 = left end, 1 = right end) → kilometres. */
export function kmAt(fraction: number): number {
  const f = Math.min(1, Math.max(0, fraction));
  return roundKm(DISTANCE_MIN_KM + SPAN * f * f);
}

/** Kilometres → slider position (0..1). */
export function fractionOf(km: number): number {
  return Math.sqrt((clampKm(km) - DISTANCE_MIN_KM) / SPAN);
}

/** The next step up or down, for screen readers. */
export function stepKm(km: number, direction: 1 | -1): number {
  if (direction === 1) return STEPS_KM.find((s) => s > km) ?? DISTANCE_MAX_KM;
  return [...STEPS_KM].reverse().find((s) => s < km) ?? DISTANCE_MIN_KM;
}

/** True when moving from one value to another passes a milestone or reaches an end. */
export function crossesMark(from: number, to: number): boolean {
  if (from === to) return false;
  if (to === DISTANCE_MIN_KM || to === DISTANCE_MAX_KM) return true;
  const [lo, hi] = from < to ? [from, to] : [to, from];
  return DISTANCE_MILESTONES_KM.some((m) => m > lo && m <= hi);
}

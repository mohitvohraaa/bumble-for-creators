/**
 * Places: towns users can pick as their area.
 *
 * Privacy model (ADR-003): we never store a user's GPS position. A user
 * picks a town, and all distance math runs on the town's centroid. The real
 * app will load ~19k PIN codes and LGD district codes from government
 * datasets; this is a small SAMPLE region (around Indore, Madhya Pradesh)
 * for development only. The pilot district has not been chosen yet.
 */

export type Place = {
  id: string;
  name: string;
  nameLocal: string;
  district: string;
  lat: number;
  lng: number;
};

export const PLACES: Place[] = [
  { id: 'indore', name: 'Indore', nameLocal: 'इंदौर', district: 'Indore', lat: 22.7196, lng: 75.8577 },
  { id: 'mhow', name: 'Mhow', nameLocal: 'महू', district: 'Indore', lat: 22.5524, lng: 75.7565 },
  { id: 'sanwer', name: 'Sanwer', nameLocal: 'सांवेर', district: 'Indore', lat: 22.9746, lng: 75.8273 },
  { id: 'depalpur', name: 'Depalpur', nameLocal: 'देपालपुर', district: 'Indore', lat: 22.8509, lng: 75.5422 },
  { id: 'dewas', name: 'Dewas', nameLocal: 'देवास', district: 'Dewas', lat: 22.9676, lng: 76.0534 },
  { id: 'ujjain', name: 'Ujjain', nameLocal: 'उज्जैन', district: 'Ujjain', lat: 23.1765, lng: 75.7885 },
  { id: 'pithampur', name: 'Pithampur', nameLocal: 'पीथमपुर', district: 'Dhar', lat: 22.6067, lng: 75.6971 },
  { id: 'dhar', name: 'Dhar', nameLocal: 'धार', district: 'Dhar', lat: 22.6013, lng: 75.3025 },
  { id: 'bhopal', name: 'Bhopal', nameLocal: 'भोपाल', district: 'Bhopal', lat: 23.2599, lng: 77.4126 },
];

const BY_ID = new Map(PLACES.map((p) => [p.id, p]));

export function getPlace(id: string): Place {
  const place = BY_ID.get(id);
  if (!place) throw new Error(`Unknown place: ${id}`);
  return place;
}

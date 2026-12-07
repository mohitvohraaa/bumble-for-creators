/**
 * Hubs: public places where creators can meet safely (ADR-005).
 * Meetups are only ever proposed at a hub, never at someone's home.
 * SAMPLE list for the development region; the real list is curated per
 * pilot district by the ops team.
 */
export type Hub = {
  id: string;
  name: string;
  townId: string;
  kind: 'landmark' | 'market' | 'park' | 'campus' | 'cafe';
};

export const HUBS: Hub[] = [
  { id: 'rajwada', name: 'Rajwada Palace forecourt', townId: 'indore', kind: 'landmark' },
  { id: 'sarafa', name: 'Sarafa Bazaar', townId: 'indore', kind: 'market' },
  { id: 'regional-park', name: 'Regional Park', townId: 'indore', kind: 'park' },
  { id: 'davv', name: 'DAVV Takshashila campus', townId: 'indore', kind: 'campus' },
  { id: 'chappan', name: '56 Dukan', townId: 'indore', kind: 'market' },
  { id: 'ram-ghat', name: 'Ram Ghat', townId: 'ujjain', kind: 'landmark' },
  { id: 'tekri', name: 'Dewas Tekri steps', townId: 'dewas', kind: 'landmark' },
  { id: 'mandu', name: 'Mandu fort gate', townId: 'dhar', kind: 'landmark' },
];

export function getHub(id: string): Hub {
  const hub = HUBS.find((h) => h.id === id);
  if (!hub) throw new Error(`Unknown hub: ${id}`);
  return hub;
}

/** The first hub in a town, falling back to the region's main hub. */
export function defaultHubFor(townId: string): Hub {
  return HUBS.find((h) => h.townId === townId) ?? HUBS[0];
}

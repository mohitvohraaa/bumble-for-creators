/**
 * Places: every Indian town people can pick as their area (~7,200, from
 * GeoNames; see places-data.ts and scripts/build-places.mjs).
 *
 * Privacy model (ADR-003): we never store a user's GPS position. A user
 * picks a town (or lets GPS suggest one), and all distance math runs on the
 * town's centre point.
 */
import { PLACES_DATA, STATES } from './places-data';

export type Place = {
  id: string;
  name: string;
  /** The name in the local script, where we have it. */
  nameLocal?: string;
  /** Empty for a few towns GeoNames has no district for. */
  district: string;
  state: string;
  lat: number;
  lng: number;
  /** 0 when unknown (usually a small town). */
  population: number;
};

/** Local-script names, so people can also search "इंदौर". */
const LOCAL_NAMES: Record<string, string> = {
  indore: 'इंदौर',
  mhow: 'महू',
  sanwer: 'सांवेर',
  depalpur: 'देपालपुर',
  dewas: 'देवास',
  ujjain: 'उज्जैन',
  pithampur: 'पीथमपुर',
  dhar: 'धार',
  bhopal: 'भोपाल',
  delhi: 'दिल्ली',
  'new-delhi': 'नई दिल्ली',
  mumbai: 'मुंबई',
  jaipur: 'जयपुर',
  lucknow: 'लखनऊ',
  varanasi: 'वाराणसी',
  patna: 'पटना',
  gurugram: 'गुरुग्राम',
  noida: 'नोएडा',
};

/** Old or common names that people still type, pointing at today's town. */
const ALIASES: Record<string, string> = {
  gurgaon: 'gurugram',
  bangalore: 'bengaluru',
  mysore: 'mysuru',
  allahabad: 'prayagraj',
  bombay: 'mumbai',
  calcutta: 'kolkata',
  madras: 'chennai',
  banaras: 'varanasi',
  benares: 'varanasi',
  kashi: 'varanasi',
  poona: 'pune',
  baroda: 'vadodara',
  trivandrum: 'thiruvananthapuram',
  cochin: 'kochi',
  mangalore: 'mangaluru',
  belgaum: 'belagavi',
  gulbarga: 'kalaburagi',
  pondicherry: 'puducherry',
  pondy: 'puducherry',
  simla: 'shimla',
  calicut: 'kozhikode',
  vizag: 'visakhapatnam',
};

/** Shown before someone types: the biggest creator cities first. */
export const POPULAR_PLACE_IDS = [
  'delhi',
  'mumbai',
  'bengaluru',
  'hyderabad',
  'chennai',
  'kolkata',
  'pune',
  'ahmedabad',
  'jaipur',
  'lucknow',
  'chandigarh',
  'gurugram',
  'noida',
  'indore',
  'bhopal',
];

export const PLACES: Place[] = PLACES_DATA.trim()
  .split('\n')
  .map((line) => {
    const [id = '', name = '', district = '', state = '', lat = '', lng = '', population = ''] = line.split('|');
    return { id, name, nameLocal: LOCAL_NAMES[id], district, state: STATES[Number(state)] ?? '', lat: Number(lat), lng: Number(lng), population: Number(population) || 0 };
  });

const BY_ID = new Map(PLACES.map((p) => [p.id, p]));

export function getPlace(id: string): Place {
  const place = BY_ID.get(id);
  if (!place) throw new Error(`Unknown place: ${id}`);
  return place;
}

/** "Indore, Madhya Pradesh"; the district is added only when it differs from the town. */
export function placeArea(place: Place): string {
  return place.district && place.district !== place.name ? `${place.district}, ${place.state}` : place.state;
}

// ---------- Search ----------

/** "Ghāziābād  " → "ghaziabad": no accents, lower case, single spaces. */
export function normalize(text: string): string {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

type Indexed = { place: Place; name: string; area: string };
let index: Indexed[] | null = null;
function getIndex(): Indexed[] {
  index ??= PLACES.map((place) => ({ place, name: normalize(place.name), area: normalize(`${place.district} ${place.state}`) }));
  return index;
}

const POPULAR_RANK = new Map(POPULAR_PLACE_IDS.map((id, i) => [id, i]));

/**
 * Towns matching what someone typed, best first:
 * exact name, then name starting with it, then a word in the name starting
 * with it, then the district or state; bigger towns first within each.
 * Old names ("Gurgaon") find today's town.
 */
export function searchPlaces(query: string, limit = 30): Place[] {
  const q = normalize(query);
  if (!q) return [];
  const scored: { place: Place; score: number }[] = [];

  for (const [alias, id] of Object.entries(ALIASES)) {
    if (alias.startsWith(q)) scored.push({ place: getPlace(id), score: alias === q ? 0 : 1 });
  }
  for (const { place, name, area } of getIndex()) {
    let score: number;
    if (name === q) score = 0;
    else if (name.startsWith(q)) score = 1;
    else if (name.includes(` ${q}`)) score = 2;
    else if (place.nameLocal?.includes(query.trim())) score = 1;
    else if (q.length >= 3 && (area.startsWith(q) || area.includes(` ${q}`))) score = 3;
    else continue;
    scored.push({ place, score });
  }

  scored.sort(
    (a, b) =>
      a.score - b.score ||
      (POPULAR_RANK.get(a.place.id) ?? Infinity) - (POPULAR_RANK.get(b.place.id) ?? Infinity) ||
      b.place.population - a.place.population ||
      a.place.name.length - b.place.name.length ||
      a.place.name.localeCompare(b.place.name),
  );

  // An alias and the real name can both match: keep each town once.
  const results: Place[] = [];
  const seen = new Set<string>();
  for (const { place } of scored) {
    if (seen.has(place.id)) continue;
    seen.add(place.id);
    results.push(place);
    if (results.length === limit) break;
  }
  return results;
}

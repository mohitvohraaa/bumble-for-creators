/// <reference types="node" />
/**
 * Unit tests for the matching engine. Run with: npm test
 * These run in plain Node (no phone needed): the engine has no UI code.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SAMPLE_CREATORS } from '../data/sample-creators';
import type { Creator, Seeker } from '../domain/types';
import { complementStrength, suggestPartnerRoles } from './complements';
import { distanceBand, distanceKm, NEAREST_TOWN_MAX_KM, nearestTown } from './geo';
import { MIN_IN_REACH, NEWCOMER_FLOOR, rankCandidates, scoreCandidate } from './score';

const host: Seeker = {
  name: 'Test Host',
  roles: ['host'],
  lookingFor: ['videographer'],
  townId: 'indore',
  radiusKm: 50,
  languages: ['hi'],
  terms: ['barter'],
  openToOnline: false,
};

function creator(overrides: Partial<Creator>): Creator {
  return {
    id: 'x',
    name: 'X',
    roles: ['videographer'],
    lookingFor: [],
    townId: 'indore',
    languages: ['hi'],
    terms: ['barter'],
    openToOnline: false,
    intention: 'oneOff',
    availability: [],
    bio: '',
    prompts: [],
    skills: [],
    credits: [],
    platforms: [],
    completedCollabs: 5,
    responseRate: 0.8,
    verificationTier: 2,
    ...overrides,
  };
}

describe('roles', () => {
  it('a wanted role beats a complementary role, which beats the same role', () => {
    const opts = { includeRemote: false };
    const wanted = scoreCandidate(host, creator({ id: 'a', roles: ['videographer'] }), opts)!;
    const complement = scoreCandidate(host, creator({ id: 'b', roles: ['editor'] }), opts)!;
    const same = scoreCandidate(host, creator({ id: 'c', roles: ['host'] }), opts)!;
    assert.ok(wanted.score > complement.score);
    assert.ok(complement.score > same.score);
  });

  it('suggests partner roles from the matrix', () => {
    assert.deepEqual(suggestPartnerRoles(['musician']).slice(0, 2), ['dancer', 'videographer']);
    assert.ok(complementStrength('fashion', 'photographer') > complementStrength('fashion', 'educator'));
  });
});

describe('distance and privacy', () => {
  it('computes real distances between towns', () => {
    const km = distanceKm('indore', 'dewas');
    assert.ok(km > 30 && km < 40, `Indore-Dewas was ${km}`);
  });

  it('never shows an exact kilometre figure', () => {
    // Different real distances must collapse into the same coarse label.
    assert.equal(distanceBand(3.2).label, distanceBand(17.9).label);
    assert.equal(distanceBand(33.4).label, distanceBand(27.1).label);
    assert.equal(distanceBand(160).label, distanceBand(189.6).label);
    for (const km of [26, 33.4, 47.1, 58.8, 63, 189.6]) {
      const n = Number(distanceBand(km).label.match(/\d+/)![0]);
      assert.equal(n % 10, 0, `${km} km was shown as ${n}`);
    }
  });

  it('excludes people outside the radius', () => {
    const far = creator({ townId: 'bhopal' });
    assert.equal(scoreCandidate(host, far, { includeRemote: true }), null);
  });

  it('includes far people only when both sides are open to online work', () => {
    const me = { ...host, openToOnline: true };
    const far = creator({ townId: 'bhopal', openToOnline: true });
    const match = scoreCandidate(me, far, { includeRemote: true });
    assert.ok(match && match.remote);
    assert.equal(scoreCandidate(me, far, { includeRemote: false }), null);
    assert.equal(scoreCandidate(me, { ...far, openToOnline: false }, { includeRemote: true }), null);
  });

  it('ranks nearer people higher, all else equal', () => {
    const opts = { includeRemote: false };
    const sameTown = scoreCandidate(host, creator({ id: 'a', townId: 'indore' }), opts)!;
    const nextTown = scoreCandidate(host, creator({ id: 'b', townId: 'dewas' }), opts)!;
    assert.ok(sameTown.score > nextTown.score);
  });
});

describe('fairness and explanations', () => {
  it('gives newcomers a reliability floor so they are not buried', () => {
    const fresh = scoreCandidate(host, creator({ completedCollabs: 0, responseRate: 0, verificationTier: 1 }), {
      includeRemote: false,
    })!;
    assert.ok(fresh.breakdown.reliability >= NEWCOMER_FLOOR);
  });

  it('explains every match with at least two reasons, strongest first', () => {
    const ranked = rankCandidates(host, SAMPLE_CREATORS, { includeRemote: false });
    assert.ok(ranked.length > 0);
    for (const m of ranked) assert.ok(m.reasons.length >= 2, m.creator.name);
    assert.deepEqual(ranked[0].reasons[0], { signal: 'role', text: 'Shoots video, which you need' });
  });

  it('is deterministic', () => {
    const a = rankCandidates(host, SAMPLE_CREATORS, { includeRemote: true }).map((m) => m.creator.id);
    const b = rankCandidates(host, [...SAMPLE_CREATORS].reverse(), { includeRemote: true }).map((m) => m.creator.id);
    assert.deepEqual(a, b);
  });
});

describe('nearest town from a GPS reading', () => {
  it('picks the town the reading is in', () => {
    // Rajwada, central Indore.
    assert.equal(nearestTown({ lat: 22.7186, lng: 75.8547 })?.townId, 'indore');
  });

  it('picks the closer of two nearby towns', () => {
    // Just outside Mhow: Indore is about 25 km away, Mhow about 1 km.
    assert.equal(nearestTown({ lat: 22.56, lng: 75.76 })?.townId, 'mhow');
  });

  it('works anywhere in India', () => {
    // Cyber City, Gurugram: a small Delhi village is closer, but you're in Gurugram.
    assert.equal(nearestTown({ lat: 28.495, lng: 77.089 })?.townId, 'gurugram');
    // Sector 62, Noida: Delhi is bigger, but Noida is much closer.
    assert.equal(nearestTown({ lat: 28.62, lng: 77.36 })?.townId, 'noida');
    // Saket: an old urban village is closest, but you're in Delhi.
    assert.equal(nearestTown({ lat: 28.5245, lng: 77.2066 })?.townId, 'delhi');
    // Sector 18, Noida: inside Delhi's reach, but Noida is the town.
    assert.equal(nearestTown({ lat: 28.5706, lng: 77.3218 })?.townId, 'noida');
  });

  it('returns nothing far from every town', () => {
    // Out in the Arabian Sea.
    assert.equal(nearestTown({ lat: 15, lng: 65 }), null);
  });

  it('never picks a town further than the limit', () => {
    const near = nearestTown({ lat: 22.9, lng: 75.6 });
    assert.ok(near === null || near.km <= NEAREST_TOWN_MAX_KM);
  });
});

describe('showing people further away when nobody is near', () => {
  // Someone in Gurugram: every sample creator is around Indore, ~600 km away.
  const farAway: Seeker = { ...host, townId: 'gurugram', radiusKm: 25 };

  it('keeps to your distance when you turn it off', () => {
    assert.deepEqual(rankCandidates(farAway, SAMPLE_CREATORS, { includeRemote: false, expandWhenEmpty: false }), []);
  });

  it('shows people further away, marked as further', () => {
    const deck = rankCandidates(farAway, SAMPLE_CREATORS, { includeRemote: false, expandWhenEmpty: true });
    assert.ok(deck.length > 0);
    assert.ok(deck.every((m) => m.further === true));
  });

  it('puts the nearest towns first', () => {
    const inBhopal: Seeker = { ...host, townId: 'bhopal', radiusKm: 10 };
    const deck = rankCandidates(inBhopal, SAMPLE_CREATORS, { includeRemote: false, expandWhenEmpty: true });
    const firstFurther = deck.findIndex((m) => m.further);
    // Bhopal's own creators are in reach; Indore-area ones (~170 km) come after, before nobody nearer.
    assert.ok(deck.slice(0, firstFurther).every((m) => m.creator.townId === 'bhopal'));
    assert.ok(firstFurther >= 0);
  });

  it('leaves the deck alone when enough people are in reach', () => {
    const inIndore: Seeker = { ...host, radiusKm: 100 };
    const near = rankCandidates(inIndore, SAMPLE_CREATORS, { includeRemote: false });
    const deck = rankCandidates(inIndore, SAMPLE_CREATORS, { includeRemote: false, expandWhenEmpty: true });
    if (near.length >= MIN_IN_REACH) assert.deepEqual(deck, near);
    assert.ok(deck.slice(0, near.length).every((m) => !m.further));
  });
});

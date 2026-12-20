/// <reference types="node" />
/**
 * Unit tests for the town list and town search. Run with: npm test
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getPlace, PLACES, placeArea, POPULAR_PLACE_IDS, searchPlaces } from './places';

describe('town list', () => {
  it('covers all of India', () => {
    assert.ok(PLACES.length > 7000);
    assert.equal(new Set(PLACES.map((p) => p.id)).size, PLACES.length, 'ids are unique');
    for (const p of PLACES) {
      assert.ok(p.lat > 6 && p.lat < 38 && p.lng > 68 && p.lng < 98, `${p.id} is inside India`);
      assert.ok(p.state, `${p.id} has a state`);
    }
  });

  it('keeps the town ids that profiles already use', () => {
    for (const id of ['indore', 'mhow', 'sanwer', 'depalpur', 'dewas', 'ujjain', 'pithampur', 'dhar', 'bhopal']) {
      assert.equal(getPlace(id).id, id);
    }
  });

  it('lists only real towns as popular', () => {
    for (const id of POPULAR_PLACE_IDS) assert.ok(getPlace(id));
  });

  it('describes where a town is', () => {
    assert.equal(placeArea(getPlace('sanwer')), 'Indore, Madhya Pradesh');
    assert.equal(placeArea(getPlace('indore')), 'Madhya Pradesh');
  });
});

describe('town search', () => {
  const ids = (q: string) => searchPlaces(q).map((p) => p.id);

  it('puts the exact town first', () => {
    assert.equal(ids('indore')[0], 'indore');
    assert.equal(ids('Gurugram')[0], 'gurugram');
  });

  it('finds towns while typing', () => {
    assert.ok(ids('guru').includes('gurugram'));
    assert.equal(ids('mum')[0], 'mumbai');
  });

  it('ignores accents', () => {
    assert.equal(ids('ghaziabad')[0], 'ghaziabad');
  });

  it('finds today’s town from an old name', () => {
    assert.equal(ids('Gurgaon')[0], 'gurugram');
    assert.equal(ids('bangalore')[0], 'bengaluru');
    assert.equal(ids('Bombay')[0], 'mumbai');
  });

  it('finds towns by their local name', () => {
    assert.equal(ids('इंदौर')[0], 'indore');
  });

  it('finds small towns by district', () => {
    assert.ok(ids('indore').includes('sanwer'));
  });

  it('returns nothing for an empty search, and never too many', () => {
    assert.deepEqual(searchPlaces('  '), []);
    assert.ok(searchPlaces('a').length <= 30);
  });
});

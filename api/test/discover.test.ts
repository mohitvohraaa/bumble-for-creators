/** Discover: who shows up, what stays private, and how likes become matches. */
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';

import { seedSamplePeople, samplePeople } from '../src/db/sample-people.ts';
import { closeDb, resetDb, setup } from './helpers.ts';

const profile = {
  name: 'Asha Patel', roles: ['dancer'], lookingFor: ['videographer'], townId: 'indore', radiusKm: 25, languages: ['hi'], terms: ['barter'],
  openToOnline: false, intention: 'series', availability: ['weekends'], skills: [], credits: [], prompts: [],
  // Most tests check the distance limit itself, so "show people further away" starts off here.
  preferences: { verifiedOnly: false, includeOnline: true, expandWhenEmpty: false } as { verifiedOnly: boolean; includeOnline: boolean; expandWhenEmpty?: boolean },
  hiddenWords: ['secretword'], adultConfirmed: true,
};

const t = setup();

/** A signed-in person with a profile. */
async function person(phone: string, fields: Partial<typeof profile> = {}) {
  const { accessToken, userId } = await t.signIn(phone);
  const res = await t.call('PUT', '/v1/me/profile', { ...profile, ...fields }, accessToken);
  assert.equal(res.status, 200);
  return {
    id: userId,
    call: (method: string, path: string, body?: unknown) => t.call(method, path, body, accessToken),
    deckIds: async () => (await t.call('GET', '/v1/discover', undefined, accessToken)).body.deck.map((m: any) => m.creator.id) as string[],
  };
}

beforeEach(resetDb);
after(closeDb);

describe('deck', () => {
  it('puts the role you look for first, and leaves you out', async () => {
    const me = await person('9876500001');
    const editor = await person('9876500002', { roles: ['editor'] });
    const shooter = await person('9876500003', { roles: ['videographer'] });
    assert.deepEqual(await me.deckIds(), [shooter.id, editor.id]);
  });

  it('never sends private fields', async () => {
    const me = await person('9876500001');
    await person('9876500002');
    const { body } = await me.call('GET', '/v1/discover');
    const creator = body.deck[0].creator;
    for (const key of ['radiusKm', 'preferences', 'hiddenWords', 'phoneE164', 'email', 'updatedAt']) assert.equal(key in creator, false, key);
    assert.doesNotMatch(JSON.stringify(body), /secretword|9876500002/);
  });

  it('keeps to your radius, unless both of you work online', async () => {
    const far = await person('9876500002', { townId: 'bhopal', openToOnline: true });
    const offline = await person('9876500001');
    assert.deepEqual(await offline.deckIds(), []);
    const online = await person('9876500003', { openToOnline: true });
    assert.ok((await online.deckIds()).includes(far.id));
    await online.call('PATCH', '/v1/me/profile', { preferences: { verifiedOnly: false, includeOnline: false, expandWhenEmpty: false } });
    assert.ok(!(await online.deckIds()).includes(far.id));
  });

  it('shows people further away when nobody is in reach, unless turned off', async () => {
    const far = await person('9876500002', { townId: 'bhopal' });
    // No setting saved (older profiles) means on.
    const me = await person('9876500001', { preferences: { verifiedOnly: false, includeOnline: true } });
    const { deck } = (await me.call('GET', '/v1/discover')).body;
    assert.deepEqual(deck.map((m: any) => [m.creator.id, m.further]), [[far.id, true]]);
    await me.call('PATCH', '/v1/me/profile', { preferences: { verifiedOnly: false, includeOnline: true, expandWhenEmpty: false } });
    assert.deepEqual(await me.deckIds(), []);
  });

  it('verified only hides people below tier 2', async () => {
    const me = await person('9876500001', { preferences: { verifiedOnly: true, includeOnline: true } });
    await person('9876500002');
    assert.deepEqual(await me.deckIds(), []);
  });

  it('needs sign-in and a profile', async () => {
    assert.equal((await t.call('GET', '/v1/discover')).status, 401);
    const { accessToken } = await t.signIn('9876500009');
    assert.equal((await t.call('GET', '/v1/discover', undefined, accessToken)).body.error.code, 'profile_missing');
  });
});

describe('swipes', () => {
  it('two likes make a match for both, with the note', async () => {
    const a = await person('9876500001');
    const b = await person('9876500002');
    const first = await a.call('PUT', `/v1/swipes/${b.id}`, { action: 'like', section: 'prompt', note: 'Shoot Sunday?' });
    assert.deepEqual(first.body, { matched: false });

    const inbox = (await b.call('GET', '/v1/discover')).body;
    assert.deepEqual(inbox.requests.map((c: any) => [c.id, c.likesYou]), [[a.id, { section: 'prompt', note: 'Shoot Sunday?' }]]);
    assert.deepEqual(inbox.matches, []);

    assert.deepEqual((await b.call('PUT', `/v1/swipes/${a.id}`, { action: 'like' })).body, { matched: true });
    for (const [me, other] of [[a, b], [b, a]] as const) {
      const { deck, requests, matches } = (await me.call('GET', '/v1/discover')).body;
      assert.deepEqual([deck.length, requests.length, matches.map((m: any) => m.creator.id)], [0, 0, [other.id]]);
    }
  });

  it('a skip hides them until you undo it or bring everyone back', async () => {
    const me = await person('9876500001');
    const b = await person('9876500002');
    const c = await person('9876500003');
    for (const x of [b, c]) await me.call('PUT', `/v1/swipes/${x.id}`, { action: 'pass' });
    assert.deepEqual(await me.deckIds(), []);
    assert.equal((await me.call('DELETE', `/v1/swipes/${b.id}`)).status, 204);
    assert.deepEqual(await me.deckIds(), [b.id]);
    assert.equal((await me.call('DELETE', '/v1/swipes')).status, 204);
    assert.equal((await me.deckIds()).length, 2);
  });

  it('a like is final: later skips and undos change nothing', async () => {
    const me = await person('9876500001');
    const b = await person('9876500002');
    await me.call('PUT', `/v1/swipes/${b.id}`, { action: 'like' });
    await me.call('PUT', `/v1/swipes/${b.id}`, { action: 'pass' });
    await me.call('DELETE', `/v1/swipes/${b.id}`);
    await me.call('DELETE', '/v1/swipes');
    assert.equal((await b.call('GET', '/v1/discover')).body.requests.length, 1);
  });

  it('refuses yourself, unknown people and bad input', async () => {
    const me = await person('9876500001');
    assert.equal((await me.call('PUT', `/v1/swipes/${me.id}`, { action: 'like' })).status, 400);
    assert.equal((await me.call('PUT', '/v1/swipes/00000000-0000-7000-8000-000000009999', { action: 'like' })).status, 404);
    assert.equal((await me.call('PUT', '/v1/swipes/not-an-id', { action: 'like' })).status, 400);
    assert.equal((await me.call('PUT', `/v1/swipes/${me.id}`, { action: 'superlike' })).status, 400);
  });

  it('a deleted account disappears from everyone', async () => {
    const me = await person('9876500001');
    const b = await person('9876500002');
    await b.call('PUT', `/v1/swipes/${me.id}`, { action: 'like' });
    await b.call('DELETE', '/v1/me');
    const { deck, requests } = (await me.call('GET', '/v1/discover')).body;
    assert.deepEqual([deck, requests], [[], []]);
  });
});

describe('sample people', () => {
  it('seeds 60 different people, twice without duplicates, and some like each real account', async () => {
    const people = samplePeople();
    assert.equal(people.length, 60);
    assert.equal(new Set(people.map((p) => p.id)).size, 60);
    assert.equal(new Set(people.map((p) => p.fields.name)).size, 60);
    const photos = people.flatMap((p) => p.shown.photos);
    assert.equal(new Set(photos).size, photos.length, 'a photo is used twice');

    const me = await person('9876500001', { radiusKm: 100 });
    await seedSamplePeople(t.db);
    assert.deepEqual(await seedSamplePeople(t.db), { people: 60, realAccounts: 1 });
    const { deck, requests } = (await me.call('GET', '/v1/discover')).body;
    assert.ok(deck.length >= 40, `deck has ${deck.length}`);
    assert.equal(requests.length, people.filter((p) => p.likesYou).length);
  });
});

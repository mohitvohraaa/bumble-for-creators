import assert from 'node:assert/strict';
import { after, beforeEach, describe, test } from 'node:test';

import { closeDb, resetDb, setup, supabaseToken } from './helpers.ts';

after(closeDb);

const PROFILE = {
  name: 'Aarav Mehta',
  roles: ['videographer'],
  lookingFor: ['host', 'editor'],
  townId: 'indore',
  radiusKm: 25,
  languages: ['hi', 'en'],
  terms: ['barter'],
  openToOnline: true,
  intention: 'one_off',
  availability: ['weekends'],
  skills: [],
  credits: [{ title: 'Sarafa food walk', detail: 'Shot 12 reels' }],
  prompts: [{ promptId: 'dream_collab', answer: 'A monsoon street-food series' }],
  preferences: { verifiedOnly: false, includeOnline: true },
  hiddenWords: [],
};

describe('my profile', () => {
  let t: ReturnType<typeof setup>;
  let token: string;
  let valid: typeof PROFILE;

  beforeEach(async () => {
    await resetDb();
    t = setup();
    token = (await t.signIn()).accessToken;
    valid = await fixVocab(PROFILE);
  });

  test('PUT creates it, GET returns it, and sign-in now reports hasProfile', async () => {
    const put = await t.call('PUT', '/v1/me/profile', { ...valid, adultConfirmed: true }, token);
    assert.equal(put.status, 200, JSON.stringify(put.body));
    assert.equal(put.body.profile.name, 'Aarav Mehta');

    const me = await t.call('GET', '/v1/me', undefined, token);
    assert.deepEqual(me.body.profile.roles, valid.roles);
    assert.ok(me.body.user.adultConfirmedAt);

    t.clock.t += 31_000;
    assert.equal((await t.signIn()).hasProfile, true);
  });

  test('PUT requires the 18+ confirmation', async () => {
    const res = await t.call('PUT', '/v1/me/profile', valid, token);
    assert.equal(res.status, 400);
  });

  test('unknown role, town or language IDs are rejected', async () => {
    for (const bad of [{ roles: ['astronaut'] }, { townId: 'atlantis' }, { languages: ['klingon'] }]) {
      const res = await t.call('PUT', '/v1/me/profile', { ...valid, ...bad, adultConfirmed: true }, token);
      assert.equal(res.status, 400, JSON.stringify(bad));
    }
  });

  test('limits: too-long text and duplicate items are rejected', async () => {
    const long = await t.call('PUT', '/v1/me/profile', { ...valid, name: 'x'.repeat(41), adultConfirmed: true }, token);
    assert.equal(long.status, 400);
    const dup = await t.call('PUT', '/v1/me/profile', { ...valid, roles: [valid.roles[0], valid.roles[0]], adultConfirmed: true }, token);
    assert.equal(dup.status, 400);
  });

  test('PATCH changes only the given fields', async () => {
    await t.call('PUT', '/v1/me/profile', { ...valid, adultConfirmed: true }, token);
    const res = await t.call('PATCH', '/v1/me/profile', { radiusKm: 50, hiddenWords: ['scam'] }, token);
    assert.equal(res.status, 200);
    assert.equal(res.body.profile.radiusKm, 50);
    assert.deepEqual(res.body.profile.hiddenWords, ['scam']);
    assert.equal(res.body.profile.name, 'Aarav Mehta');
  });

  test('PATCH before a profile exists says profile_missing', async () => {
    const res = await t.call('PATCH', '/v1/me/profile', { radiusKm: 50 }, token);
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'profile_missing');
  });

  test('DELETE removes the account and ends every session', async () => {
    const s = await (async () => {
      t.clock.t += 31_000;
      return t.signIn();
    })();
    await t.call('PUT', '/v1/me/profile', { ...valid, adultConfirmed: true }, s.accessToken);
    assert.equal((await t.call('DELETE', '/v1/me', undefined, s.accessToken)).status, 204);
    assert.equal((await t.call('GET', '/v1/me', undefined, s.accessToken)).status, 404);
    assert.equal((await t.call('POST', '/v1/auth/refresh', { refreshToken: s.refreshToken })).status, 401);
  });

  test('only a phone sign-in counts as phone verified', async () => {
    const put = (as: string) => t.call('PUT', '/v1/me/profile', { ...valid, adultConfirmed: true }, as);
    assert.equal((await put(token)).body.profile.verificationTier, 1);
    const google = await t.call('POST', '/v1/auth/google', { supabaseAccessToken: await supabaseToken(t.clock.t) });
    assert.equal((await put(google.body.accessToken)).body.profile.verificationTier, 0);
  });

  test('a failed query never logs profile data', async (ctx) => {
    const log = ctx.mock.method(console, 'error', () => {});
    await t.call('DELETE', '/v1/me', undefined, token);
    // The access token outlives the account, so this insert hits the foreign key.
    assert.equal((await t.call('PUT', '/v1/me/profile', { ...valid, adultConfirmed: true }, token)).status, 500);
    const line = String(log.mock.calls[0]?.arguments[0]);
    assert.match(line, /foreign key/);
    assert.ok(!line.includes(valid.name));
  });
});

/** Use real IDs from the shared vocabulary so the test doesn't break when lists change. */
async function fixVocab(p: typeof PROFILE): Promise<typeof PROFILE> {
  const v = await import('../src/vocab.ts');
  return {
    ...p,
    roles: [v.ROLE_IDS[0]!],
    lookingFor: [v.ROLE_IDS[1]!, v.ROLE_IDS[2]!],
    townId: v.PLACES[0]!.id,
    languages: [v.LANGUAGE_IDS[0]!],
    terms: [v.TERM_IDS[0]!],
    intention: v.INTENTION_IDS[0]!,
    availability: [v.AVAILABILITY_IDS[0]!],
    prompts: [{ promptId: v.PROMPT_IDS[0]!, answer: 'A monsoon street-food series' }],
  };
}

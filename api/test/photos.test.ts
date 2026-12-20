/** Profile photos: upload, show, and only ever your own. */
import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

import { closeDb, resetDb, setup } from './helpers.ts';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]).toString('base64');
const profile = {
  name: 'Asha', roles: ['dancer'], lookingFor: ['videographer'], townId: 'indore', radiusKm: 25, languages: ['hi'], terms: ['barter'],
  openToOnline: false, intention: 'series', availability: ['weekends'], skills: [], credits: [], prompts: [],
  preferences: { verifiedOnly: false, includeOnline: true }, hiddenWords: [], adultConfirmed: true,
};

const t = setup();
beforeEach(resetDb);
after(closeDb);

const upload = async (token: string) => (await t.call('POST', '/v1/me/photos', { jpeg: JPEG }, token)).body.photo as string;
const statusOf = async (path: string) => (await t.app.request(path)).status;

test('upload before the profile exists, then everyone sees it', async () => {
  const { accessToken: me } = await t.signIn('9876500001');
  const photo = await upload(me);
  const put = await t.call('PUT', '/v1/me/profile', { ...profile, photos: [photo] }, me);
  assert.deepEqual(put.body.profile.photos, [photo]);

  const { accessToken: other } = await t.signIn('9876500002');
  await t.call('PUT', '/v1/me/profile', profile, other);
  const { body } = await t.call('GET', '/v1/discover', undefined, other);
  assert.deepEqual(body.deck[0].creator.photos, [photo]);

  const res = await t.app.request(photo);
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
  assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin', 'or browsers show a blank photo');
  assert.equal(Buffer.from(await res.arrayBuffer()).toString('base64'), JPEG);
});

test('a photo taken off the profile is deleted, and so are all of them with the account', async () => {
  const { accessToken: me } = await t.signIn('9876500001');
  const [a, b] = [await upload(me), await upload(me)];
  await t.call('PUT', '/v1/me/profile', { ...profile, photos: [a, b] }, me);
  await t.call('PATCH', '/v1/me/profile', { photos: [b] }, me);
  assert.deepEqual([await statusOf(a), await statusOf(b)], [404, 200]);
  await t.call('PATCH', '/v1/me/profile', { name: 'Asha P' }, me);
  assert.equal(await statusOf(b), 200, 'other edits leave photos alone');
  await t.call('DELETE', '/v1/me', undefined, me);
  assert.equal(await statusOf(b), 404);
});

test('refuses other people\u2019s photos, web addresses, non-JPEGs, big files and strangers', async () => {
  const { accessToken: me } = await t.signIn('9876500001');
  const { accessToken: other } = await t.signIn('9876500002');
  const theirs = await upload(other);
  for (const photo of [theirs, 'https://example.com/a.jpg', '/v1/photos/../me']) {
    assert.equal((await t.call('PUT', '/v1/me/profile', { ...profile, photos: [photo] }, me)).status, 400, photo);
  }
  assert.equal(await statusOf(theirs), 200);
  const send = async (bytes: Buffer, token?: string) => (await t.call('POST', '/v1/me/photos', { jpeg: bytes.toString('base64') }, token)).status;
  assert.equal(await send(Buffer.from('<svg onload=alert(1)>'), me), 400);
  assert.equal(await send(Buffer.concat([Buffer.from(JPEG, 'base64'), Buffer.alloc(5_000_000)]), me), 413);
  assert.equal(await send(Buffer.from(JPEG, 'base64')), 401);
  assert.equal(await statusOf('/v1/photos/nope'), 400);
});

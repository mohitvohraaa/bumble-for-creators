/**
 * Profile photos. Upload first, then put the returned path in the profile's
 * `photos` list: saving that list deletes the uploads left out of it.
 */
import { and, desc, eq, inArray, notInArray } from 'drizzle-orm';

import type { Db } from '../../db/client.ts';
import { photos } from '../../db/schema.ts';
import { ApiError, notFound } from '../../http/errors.ts';

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
/** Uploads kept per person: the 6 on the profile, plus ones swapped out before the profile is saved. */
const MAX_UPLOADS = 30;

const PATH = '/v1/photos/';
const idOf = (path: string) => path.slice(PATH.length);

export async function addPhoto(db: Db, userId: string, bytes: Buffer): Promise<string> {
  // The app always sends JPEG. Checking the first bytes keeps anything else from being served to others.
  if (bytes.length > MAX_PHOTO_BYTES || bytes.readUIntBE(0, 3) !== 0xffd8ff) throw new ApiError(400, 'invalid_photo', 'Send a JPEG of at most 3 MB');
  const [row] = await db.insert(photos).values({ userId, bytes }).returning({ id: photos.id });
  const newest = db.select({ id: photos.id }).from(photos).where(eq(photos.userId, userId)).orderBy(desc(photos.id)).limit(MAX_UPLOADS);
  await db.delete(photos).where(and(eq(photos.userId, userId), notInArray(photos.id, newest)));
  return PATH + row!.id;
}

/** Public: anyone with the address can see the picture, as with any photo link. Ids can't be guessed. */
export async function getPhoto(db: Db, id: string): Promise<Buffer> {
  const [row] = await db.select({ bytes: photos.bytes }).from(photos).where(eq(photos.id, id)).limit(1);
  if (!row) throw notFound('Photo');
  return row.bytes;
}

/** A profile may only list its owner's uploads. Run in the same transaction as the profile change. */
export async function keepOnly(db: Pick<Db, 'select' | 'delete'>, userId: string, paths: string[]) {
  const ids = paths.map(idOf);
  const mine = ids.length ? await db.select({ id: photos.id }).from(photos).where(and(eq(photos.userId, userId), inArray(photos.id, ids))) : [];
  if (mine.length !== ids.length) throw new ApiError(400, 'invalid_request', 'Unknown photo');
  await db.delete(photos).where(and(eq(photos.userId, userId), ids.length ? notInArray(photos.id, ids) : undefined));
}

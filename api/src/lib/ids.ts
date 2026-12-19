/**
 * UUIDv7: a UUID whose first 48 bits are a millisecond timestamp.
 * New rows sort after old ones, so primary-key indexes stay compact and
 * inserts stay fast as tables grow (random v4 UUIDs scatter across the index).
 * Generated here rather than in Postgres so it works on Postgres 17 and 18.
 */
import { randomBytes } from 'node:crypto';

export function uuidv7(now = Date.now()): string {
  const b = randomBytes(16);
  b.writeUIntBE(now, 0, 6);
  b[6] = (b[6]! & 0x0f) | 0x70; // version 7
  b[8] = (b[8]! & 0x3f) | 0x80; // RFC 4122 variant
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

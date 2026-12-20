/** Adds the sample people to the development database. Run again after a new sign-up so they like that account too. */
import { createDb } from './client.ts';
import { seedSamplePeople } from './sample-people.ts';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
if (process.env.NODE_ENV === 'production') throw new Error('Sample people are for development only');

const { db, pool } = createDb(url, 1);
const result = await seedSamplePeople(db);
await pool.end();
console.log(JSON.stringify({ level: 'info', msg: 'sample people saved', ...result }));

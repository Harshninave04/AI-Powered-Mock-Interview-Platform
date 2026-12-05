import 'server-only';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

let instance;

/**
 * Lazily creates the Drizzle client so the connection string is only read on
 * the server, at request time (never bundled into client JavaScript).
 */
export function getDb() {
  if (instance) return instance;
  // NEXT_PUBLIC_DRIZZLE_DB_URL is accepted for backwards compatibility only —
  // rename it to DATABASE_URL.
  const url = process.env.DATABASE_URL ?? process.env.NEXT_PUBLIC_DRIZZLE_DB_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  instance = drizzle(neon(url), { schema });
  return instance;
}

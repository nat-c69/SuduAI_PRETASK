import pg from 'pg';
import { env } from './env.js';

// Return PostgreSQL DATE columns as plain 'YYYY-MM-DD' strings instead of
// JS Date objects, avoiding timezone shifts for calendar dates like due_date.
const DATE_OID = 1082;
pg.types.setTypeParser(DATE_OID, (value) => value);

/** Shared connection pool, reused across requests. */
export const pool = new pg.Pool({
  ...env.db,
  max: 10,
  idleTimeoutMillis: 30_000,
});

pool.on('error', (err) => {
  console.error('[db] Unexpected idle client error:', err.message);
});

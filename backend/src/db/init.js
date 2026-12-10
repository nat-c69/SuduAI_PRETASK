/**
 * Database bootstrap script (no psql required).
 *
 *   npm run db:schema  -> create database (if missing) + apply schema
 *   npm run db:init    -> same as above + insert sample data
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';
import { env } from '../config/env.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const withSeed = process.argv.includes('--seed');
const INVALID_CATALOG_NAME = '3D000';

async function ensureDatabaseExists() {
  if (env.databaseUrl) return;
  const probe = new pg.Client(env.db);
  try {
    await probe.connect();
    return;
  } catch (err) {
    if (err.code !== INVALID_CATALOG_NAME) throw err;
  } finally {
    await probe.end().catch(() => {});
  }

  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(env.db.database)) {
    throw new Error(`Refusing to create database with unsafe name "${env.db.database}".`);
  }

  console.log(`[db:init] Database "${env.db.database}" not found. Creating it...`);
  const admin = new pg.Client({ ...env.db, database: 'postgres' });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE "${env.db.database}"`);
  } finally {
    await admin.end();
  }
}

async function runSqlFile(client, fileName) {
  const sql = await readFile(path.join(here, fileName), 'utf8');
  await client.query(sql);
  console.log(`[db:init] Applied ${fileName}`);
}

async function main() {
  await ensureDatabaseExists();

  const client = new pg.Client(env.db);
  await client.connect();
  try {
    await runSqlFile(client, 'schema.sql');
    if (withSeed) await runSqlFile(client, 'seed.sql');
    console.log('[db:init] Done.');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error('[db:init] Failed:', err.message);
  process.exitCode = 1;
});

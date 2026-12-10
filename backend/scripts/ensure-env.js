import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const envPath = fileURLToPath(new URL('../.env', import.meta.url));

if (!existsSync(envPath)) {
  const jwtSecret = randomBytes(32).toString('hex');
  const template = [
    '#API server',
    'PORT=3000',
    'CORS_ORIGIN=http://localhost:5173',
    `JWT_SECRET=${jwtSecret}`,
    '',
    '#Local PostgreSQL connection',
    'PGHOST=localhost',
    'PGPORT=5432',
    'PGUSER=postgres',
    'PGPASSWORD=',
    'PGDATABASE=suduai',
    '',
  ].join('\n');

  writeFileSync(envPath, template, { encoding: 'utf8', flag: 'wx' });
  console.log('[postinstall] Created backend/.env — set PGPASSWORD for your local PostgreSQL instance.');
}

import 'dotenv/config';

function toPort(value, fallback) {
  const port = Number.parseInt(value ?? '', 10);
  return Number.isInteger(port) && port > 0 ? port : fallback;
}

function normalizeOrigin(origin) {
  return (origin || 'http://localhost:5173').trim().replace(/\/+$/, '');
}

function buildDbConfig(rawUrl) {
  if (!rawUrl) {
    return {
      host: process.env.PGHOST || 'localhost',
      port: toPort(process.env.PGPORT, 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || '',
      database: process.env.PGDATABASE || 'production_orders',
    };
  }

  const parsed = new URL(rawUrl);
  const sslMode = process.env.PGSSLMODE || parsed.searchParams.get('sslmode') || '';
  const isPublicHost = parsed.hostname.includes('.') && parsed.hostname !== '127.0.0.1';
  const useSsl = sslMode === 'disable' ? false : Boolean(sslMode) || isPublicHost;

  // Remove sslmode query param so pg-connection-string does not override our ssl object
  parsed.searchParams.delete('sslmode');

  return {
    connectionString: parsed.toString(),
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

const databaseUrl = process.env.DATABASE_URL?.trim() || '';

export const env = Object.freeze({
  port: toPort(process.env.PORT, 3000),
  corsOrigin: normalizeOrigin(process.env.CORS_ORIGIN),
  jwtSecret: process.env.JWT_SECRET || 'dev-production-order-dashboard-secret-key',
  jwtExpiresInSeconds: toPort(process.env.JWT_EXPIRES_IN_SECONDS, 8 * 60 * 60),
  databaseUrl,
  db: Object.freeze(buildDbConfig(databaseUrl)),
});
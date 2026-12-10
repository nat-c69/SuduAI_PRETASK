import 'dotenv/config';

/**
 * Centralized, validated application configuration.
 * All environment access should go through this module.
 */
function toPort(value, fallback) {
  const port = Number.parseInt(value ?? '', 10);
  return Number.isInteger(port) && port > 0 ? port : fallback;
}

export const env = Object.freeze({
  port: toPort(process.env.PORT, 3000),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'dev-production-order-dashboard-secret-key',
  jwtExpiresInSeconds: toPort(process.env.JWT_EXPIRES_IN_SECONDS, 8 * 60 * 60),
  db: Object.freeze({
    host: process.env.PGHOST || 'localhost',
    port: toPort(process.env.PGPORT, 5432),
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || '',
    database: process.env.PGDATABASE || 'production_orders',
  }),
});

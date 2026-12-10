import { env } from './config/env.js';
import { pool } from './config/db.js';
import { createApp } from './app.js';
import { createUserRepository } from './modules/auth/auth.repository.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createOrderRepository } from './modules/orders/order.repository.js';
import { createOrderService } from './modules/orders/order.service.js';

// Composition root: wire concrete dependencies together.
const authService = createAuthService({
  userRepository: createUserRepository(pool),
  jwtSecret: env.jwtSecret,
  jwtExpiresInSeconds: env.jwtExpiresInSeconds,
});
const orderService = createOrderService(createOrderRepository(pool));

const app = createApp({
  orderService,
  authService,
  jwtSecret: env.jwtSecret,
  corsOrigin: env.corsOrigin,
});

const server = app.listen(env.port, () => {
  console.log(`[api] Listening on http://localhost:${env.port}`);
});

async function shutdown(signal) {
  console.log(`[api] ${signal} received, shutting down...`);
  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

import express from 'express';
import cors from 'cors';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createOrderRouter } from './modules/orders/order.routes.js';
import { createRequireAuth } from './middleware/requireAuth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Builds the Express app. Dependencies are injected so the app can be
 * tested without a real database.
 * @param {{
 *   orderService: ReturnType<import('./modules/orders/order.service.js').createOrderService>,
 *   authService?: ReturnType<import('./modules/auth/auth.service.js').createAuthService>,
 *   jwtSecret: string,
 *   corsOrigin?: string
 * }} deps
 */
export function createApp({ orderService, authService, jwtSecret, corsOrigin }) {
  const app = express();

  app.disable('x-powered-by');
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json({ limit: '100kb' }));

  if (authService) {
    app.use('/api/auth', createAuthRouter(authService));
  }

  app.use('/api/orders', createRequireAuth(jwtSecret), createOrderRouter(orderService));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

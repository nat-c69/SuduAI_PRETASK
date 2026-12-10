import express from 'express';
import cors from 'cors';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createOrderRouter } from './modules/orders/order.routes.js';
import { createRequireAuth } from './middleware/requireAuth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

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

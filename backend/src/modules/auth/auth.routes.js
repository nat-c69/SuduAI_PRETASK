import { Router } from 'express';
import { createAuthController } from './auth.controller.js';

/**
 * Mounts /api/auth endpoints.
 * @param {ReturnType<import('./auth.service.js').createAuthService>} authService
 */
export function createAuthRouter(authService) {
  const controller = createAuthController(authService);
  const router = Router();

  router.post('/register', controller.register);
  router.post('/login', controller.login);

  return router;
}

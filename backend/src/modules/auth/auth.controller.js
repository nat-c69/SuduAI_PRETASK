import { validateAuthCredentials } from './auth.validator.js';

/**
 * HTTP handlers for authentication endpoints.
 * @param {ReturnType<import('./auth.service.js').createAuthService>} authService
 */
export function createAuthController(authService) {
  return {
    async register(req, res, next) {
      try {
        const credentials = validateAuthCredentials(req.body);
        const session = await authService.register(credentials);
        res.status(201).json({ data: session });
      } catch (err) {
        next(err);
      }
    },

    async login(req, res, next) {
      try {
        const credentials = validateAuthCredentials(req.body);
        const session = await authService.login(credentials);
        res.json({ data: session });
      } catch (err) {
        next(err);
      }
    },
  };
}

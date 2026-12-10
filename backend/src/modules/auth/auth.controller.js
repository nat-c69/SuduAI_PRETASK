import { validateAuthCredentials } from './auth.validator.js';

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

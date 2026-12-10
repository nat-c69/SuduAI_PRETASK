import { AppError } from '../utils/AppError.js';
import { verifyJwt } from '../utils/jwt.js';

const BEARER_PREFIX = /^Bearer\s+(.+)$/i;

/**
 * Express middleware that requires a valid HS256 Bearer JWT.
 * @param {string} jwtSecret
 */
export function createRequireAuth(jwtSecret) {
  return function requireAuth(req, _res, next) {
    const header = req.headers?.authorization;
    const match = typeof header === 'string' ? BEARER_PREFIX.exec(header.trim()) : null;
    if (!match) {
      return next(AppError.unauthorized('Missing or malformed Authorization Bearer header.'));
    }

    const payload = verifyJwt(match[1], jwtSecret);
    if (!payload) {
      return next(AppError.unauthorized('Invalid or expired authentication token.'));
    }

    req.user = { id: payload.sub, username: payload.username };
    return next();
  };
}

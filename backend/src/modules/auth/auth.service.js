import { AppError } from '../../utils/AppError.js';
import { signJwt } from '../../utils/jwt.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';

const PG_UNIQUE_VIOLATION = '23505';

/**
 * Authentication domain service backed by the `users` repository.
 * @param {{
 *   userRepository: ReturnType<import('./auth.repository.js').createUserRepository>,
 *   jwtSecret: string,
 *   jwtExpiresInSeconds?: number
 * }} deps
 */
export function createAuthService({ userRepository, jwtSecret, jwtExpiresInSeconds = 8 * 60 * 60 }) {
  function buildSession(user) {
    const token = signJwt(
      { sub: user.id, username: user.username },
      jwtSecret,
      jwtExpiresInSeconds,
    );
    return {
      token,
      user: { id: user.id, username: user.username },
    };
  }

  return {
    async register({ username, password }) {
      const existing = await userRepository.findByUsername(username);
      if (existing) {
        throw AppError.conflict('Username is already taken.', {
          username: 'Username is already taken.',
        });
      }

      const passwordHash = await hashPassword(password);
      try {
        const created = await userRepository.create({ username, passwordHash });
        return buildSession(created);
      } catch (err) {
        if (err?.code === PG_UNIQUE_VIOLATION) {
          throw AppError.conflict('Username is already taken.', {
            username: 'Username is already taken.',
          });
        }
        throw err;
      }
    },

    async login({ username, password }) {
      const user = await userRepository.findByUsername(username);
      if (!user) {
        throw AppError.unauthorized('Invalid username or password.');
      }

      const valid = await verifyPassword(password, user.passwordHash);
      if (!valid) {
        throw AppError.unauthorized('Invalid username or password.');
      }

      return buildSession(user);
    },
  };
}

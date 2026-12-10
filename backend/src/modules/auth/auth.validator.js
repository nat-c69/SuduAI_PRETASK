import { AppError } from '../../utils/AppError.js';

const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,64}$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

/**
 * Validates login or registration credentials.
 * @param {Record<string, unknown>} body
 * @returns {{ username: string, password: string }}
 */
export function validateAuthCredentials(body) {
  const { username, password } = body ?? {};
  const details = {};

  const trimmedUsername = typeof username === 'string' ? username.trim() : '';
  if (!trimmedUsername) {
    details.username = 'Username is required.';
  } else if (!USERNAME_PATTERN.test(trimmedUsername)) {
    details.username = 'Username must be 3–64 characters (letters, numbers, _, ., -).';
  }

  if (typeof password !== 'string' || password.length === 0) {
    details.password = 'Password is required.';
  } else if (password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    details.password = `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters.`;
  }

  if (Object.keys(details).length > 0) {
    throw AppError.validation('Invalid credentials.', details);
  }

  return { username: trimmedUsername, password };
}

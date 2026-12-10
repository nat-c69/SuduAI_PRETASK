import bcrypt from 'bcrypt';
const SALT_ROUNDS = 10;

/**
 * @param {string} password
 * @returns {Promise<string>}
 */
export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}
/**
 * @param {string} password
 * @param {string} storedHash
 * @returns {Promise<boolean>}
 */
export async function verifyPassword(password, storedHash) {
  if (
    typeof password !== 'string' ||
    typeof storedHash !== 'string' ||
    !storedHash.startsWith('$2')
  ) {
    return false;
  }
  return bcrypt.compare(password, storedHash);
}

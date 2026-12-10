import bcrypt from 'bcrypt';
const SALT_ROUNDS = 10;

export async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}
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

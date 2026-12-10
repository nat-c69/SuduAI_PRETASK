import crypto from 'node:crypto';

const HEADER = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');

function signSegment(unsignedToken, secret) {
  return crypto.createHmac('sha256', secret).update(unsignedToken).digest('base64url');
}

/**
 * Signs an HS256 JWT token (RFC 7519).
 * @param {Record<string, unknown>} payload
 * @param {string} secret
 * @param {number} [expiresInSeconds]
 * @returns {string}
 */
export function signJwt(payload, secret, expiresInSeconds = 8 * 60 * 60) {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: nowSeconds,
    exp: nowSeconds + expiresInSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const unsignedToken = `${HEADER}.${encodedPayload}`;
  const signature = signSegment(unsignedToken, secret);
  return `${unsignedToken}.${signature}`;
}

/**
 * Verifies an HS256 JWT token and returns its decoded payload, or null if invalid/expired.
 * @param {string} token
 * @param {string} secret
 * @returns {Record<string, unknown> | null}
 */
export function verifyJwt(token, secret) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [encodedHeader, encodedPayload, signature] = parts;
  let header;
  try {
    header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (header?.alg !== 'HS256' || header?.typ !== 'JWT') return null;

  const expectedSignature = signSegment(`${encodedHeader}.${encodedPayload}`, secret);
  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (typeof payload?.exp !== 'number' || payload.exp <= nowSeconds) {
    return null;
  }

  return payload;
}

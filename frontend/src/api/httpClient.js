/**
 * Shared HTTP fetch wrapper handling JSON parsing, Bearer JWT headers,
 * and automatic session cleanup on 401 responses.
 */

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

let authToken = '';
let onUnauthorized = null;

export function setAuthToken(token) {
  authToken = token || '';
}

export function setOnUnauthorized(handler) {
  onUnauthorized = handler;
}

/** Error carrying the API's error code and optional field-level details. */
export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function request(url, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError('Unable to reach the server. Please check that the API is running.');
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const isAuthAttempt = url.startsWith('/api/auth/');
    if (response.status === 401 && !isAuthAttempt && onUnauthorized) {
      onUnauthorized();
    }

    const error = payload?.error ?? {};
    throw new ApiError(error.message || `Request failed with status ${response.status}.`, {
      status: response.status,
      code: error.code,
      details: error.details,
    });
  }

  return payload;
}
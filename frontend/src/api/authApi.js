import { request } from './httpClient.js';

const BASE_URL = '/api/auth';

export const authApi = {
  async login(credentials) {
    const payload = await request(`${BASE_URL}/login`, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return payload?.data;
  },

  async register(credentials) {
    const payload = await request(`${BASE_URL}/register`, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return payload?.data;
  },
};

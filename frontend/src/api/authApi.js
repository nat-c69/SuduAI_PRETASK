import { request } from './httpClient.js';

const BASE_URL = '/api/auth';

export const authApi = {
  /**
   * @param {{ username: string, password: string }} credentials
   * @returns {Promise<{ token: string, user: { id: number, username: string } }>}
   */
  async login(credentials) {
    const payload = await request(`${BASE_URL}/login`, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return payload?.data;
  },

  /**
   * @param {{ username: string, password: string }} credentials
   * @returns {Promise<{ token: string, user: { id: number, username: string } }>}
   */
  async register(credentials) {
    const payload = await request(`${BASE_URL}/register`, {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return payload?.data;
  },
};
